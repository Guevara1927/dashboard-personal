import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { loadEnv } from '../config/env';
import type { AuthUser } from '../common/types';
import type {
  ChangePasswordDto,
  LoginDto,
  RefreshDto,
  RegisterDto,
} from './auth.dto';

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

@Injectable()
export class AuthService {
  private readonly env = loadEnv();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new BadRequestException('El correo ya está registrado');

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const defaultRole = await this.prisma.role.findUnique({ where: { key: 'ESTUDIANTE' } });

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash,
        timezone: this.env.APP_TIMEZONE,
        roles: defaultRole ? { create: { roleId: defaultRole.id } } : undefined,
      },
    });
    await this.audit(user.id, 'register', 'User', user.id);
    return this.issueTokens(user.id);
  }

  async login(dto: LoginDto, ctx: { ip?: string; userAgent?: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    // Comparación en tiempo ~constante: si no hay usuario, igual hasheamos.
    const ok = user
      ? await argon2.verify(user.passwordHash, dto.password).catch(() => false)
      : await argon2.hash(dto.password).then(() => false);

    if (!user || !ok) throw new UnauthorizedException('Credenciales inválidas');
    if (!user.isActive) throw new UnauthorizedException('Usuario inactivo');

    await this.audit(user.id, 'login', 'User', user.id, ctx.ip);
    return this.issueTokens(user.id, ctx);
  }

  async refresh(dto: RefreshDto, ctx: { ip?: string; userAgent?: string }) {
    let payload: { sub: string; jti: string; type: string };
    try {
      payload = await this.jwt.verifyAsync(dto.refreshToken, {
        secret: this.env.JWT_REFRESH_SECRET,
      });
    } catch {
      throw new UnauthorizedException('Refresh token inválido o expirado');
    }
    if (payload.type !== 'refresh') throw new UnauthorizedException('Tipo de token incorrecto');

    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(dto.refreshToken) },
    });
    if (!record || record.revokedAt || record.expiresAt < new Date()) {
      throw new UnauthorizedException('Sesión no válida, inicia sesión de nuevo');
    }

    // Rotación: revoca el token usado y emite uno nuevo.
    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });
    return this.issueTokens(record.userId, ctx);
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const ok = await argon2.verify(user.passwordHash, dto.currentPassword).catch(() => false);
    if (!ok) throw new BadRequestException('La contraseña actual no coincide');

    const passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    // Cierra todas las sesiones al cambiar contraseña.
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.audit(userId, 'change_password', 'User', userId);
    return { ok: true };
  }

  async me(user: AuthUser) {
    const full = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { id: true, email: true, name: true, timezone: true, createdAt: true },
    });
    return { ...full, roles: user.roles, permissions: user.permissions, isAdmin: user.isAdmin };
  }

  // ---------------------------------------------------------------------------

  private async issueTokens(userId: string, ctx: { ip?: string; userAgent?: string } = {}) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { roles: { include: { role: true } } },
    });

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, name: user.name, type: 'access' },
      { secret: this.env.JWT_ACCESS_SECRET, expiresIn: this.env.JWT_ACCESS_TTL },
    );

    const jti = randomUUID();
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti, type: 'refresh' },
      { secret: this.env.JWT_REFRESH_SECRET, expiresIn: this.env.JWT_REFRESH_TTL },
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        userAgent: ctx.userAgent?.slice(0, 255),
        ip: ctx.ip,
        expiresAt: new Date(Date.now() + this.env.JWT_REFRESH_TTL * 1000),
      },
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.env.JWT_ACCESS_TTL,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roles: user.roles.map((r) => r.role.key),
      },
    };
  }

  private async audit(actorId: string | null, action: string, entity: string, entityId?: string, ip?: string) {
    await this.prisma.auditLog.create({
      data: { actorId: actorId ?? undefined, action, entity, entityId, ip },
    }).catch(() => undefined);
  }
}

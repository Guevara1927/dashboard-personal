import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateUserDto, UpdateUserDto } from './users.dto';

const PUBLIC_SELECT = {
  id: true,
  email: true,
  name: true,
  isActive: true,
  timezone: true,
  createdAt: true,
  updatedAt: true,
  roles: { select: { role: { select: { id: true, key: true, name: true } } } },
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.user.findMany({ select: PUBLIC_SELECT, orderBy: { createdAt: 'asc' } });
  }

  async get(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: PUBLIC_SELECT });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new BadRequestException('El correo ya está registrado');

    const roleIds = await this.resolveRoles(dto.roleKeys);
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });

    return this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        timezone: dto.timezone,
        isActive: dto.isActive,
        passwordHash,
        roles: { create: roleIds.map((roleId) => ({ roleId })) },
      },
      select: PUBLIC_SELECT,
    });
  }

  async update(actingUserId: string, id: string, dto: UpdateUserDto) {
    const target = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: { include: { role: true } } },
    });
    if (!target) throw new NotFoundException('Usuario no encontrado');

    const targetIsAdmin = target.roles.some((r) => r.role.key === 'ADMIN');

    // Protección: no dejar el sistema sin ningún ADMIN activo.
    if (targetIsAdmin) {
      const removingAdminRole = dto.roleKeys && !dto.roleKeys.includes('ADMIN');
      const deactivating = dto.isActive === false;
      if (removingAdminRole || deactivating) {
        const otherActiveAdmins = await this.prisma.user.count({
          where: {
            id: { not: id },
            isActive: true,
            roles: { some: { role: { key: 'ADMIN' } } },
          },
        });
        if (otherActiveAdmins === 0) {
          throw new ForbiddenException('No puedes quitar el último administrador activo del sistema');
        }
      }
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.roleKeys) {
        const roleIds = await this.resolveRoles(dto.roleKeys, tx);
        await tx.userRole.deleteMany({ where: { userId: id } });
        await tx.userRole.createMany({ data: roleIds.map((roleId) => ({ userId: id, roleId })) });
      }
      return tx.user.update({
        where: { id },
        data: {
          name: dto.name,
          timezone: dto.timezone,
          isActive: dto.isActive,
          ...(dto.password
            ? { passwordHash: await argon2.hash(dto.password, { type: argon2.argon2id }) }
            : {}),
        },
        select: PUBLIC_SELECT,
      });
    });
  }

  async remove(actingUserId: string, id: string) {
    if (actingUserId === id) throw new ForbiddenException('No puedes eliminar tu propia cuenta');
    const target = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: { include: { role: true } } },
    });
    if (!target) throw new NotFoundException('Usuario no encontrado');

    if (target.roles.some((r) => r.role.key === 'ADMIN')) {
      const otherAdmins = await this.prisma.user.count({
        where: { id: { not: id }, roles: { some: { role: { key: 'ADMIN' } } } },
      });
      if (otherAdmins === 0) throw new ForbiddenException('No puedes eliminar el último administrador');
    }

    await this.prisma.user.delete({ where: { id } });
    return { ok: true };
  }

  private async resolveRoles(keys: string[], tx: { role: PrismaService['role'] } = this.prisma) {
    const roles = await tx.role.findMany({ where: { key: { in: keys } }, select: { id: true, key: true } });
    const found = new Set(roles.map((r) => r.key));
    const missing = keys.filter((k) => !found.has(k));
    if (missing.length) throw new BadRequestException(`Rol(es) inexistente(s): ${missing.join(', ')}`);
    return roles.map((r) => r.id);
  }
}

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateRoleDto, UpdateRoleDto } from './roles.dto';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const roles = await this.prisma.role.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
    });
    return roles.map((r) => ({
      id: r.id,
      key: r.key,
      name: r.name,
      description: r.description,
      isSystem: r.isSystem,
      users: r._count.users,
      permissions: r.permissions.map((p) => p.permission.key),
    }));
  }

  listPermissions() {
    return this.prisma.permission.findMany({ orderBy: [{ group: 'asc' }, { key: 'asc' }] });
  }

  async create(dto: CreateRoleDto) {
    const exists = await this.prisma.role.findUnique({ where: { key: dto.key } });
    if (exists) throw new BadRequestException('Ya existe un rol con esa clave');
    const permIds = await this.resolvePermissions(dto.permissionKeys);

    return this.prisma.role.create({
      data: {
        key: dto.key,
        name: dto.name,
        description: dto.description,
        isSystem: false,
        permissions: { create: permIds.map((permissionId) => ({ permissionId })) },
      },
    });
  }

  async update(id: string, dto: UpdateRoleDto) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Rol no encontrado');
    if (role.key === 'ADMIN' && dto.permissionKeys) {
      throw new ForbiddenException('El rol ADMIN siempre tiene todos los permisos y no se edita');
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.permissionKeys) {
        const permIds = await this.resolvePermissions(dto.permissionKeys, tx);
        await tx.rolePermission.deleteMany({ where: { roleId: id } });
        await tx.rolePermission.createMany({
          data: permIds.map((permissionId) => ({ roleId: id, permissionId })),
        });
      }
      return tx.role.update({
        where: { id },
        data: { name: dto.name, description: dto.description === undefined ? undefined : dto.description },
      });
    });
  }

  async remove(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });
    if (!role) throw new NotFoundException('Rol no encontrado');
    if (role.isSystem) throw new ForbiddenException('Los roles del sistema no se pueden eliminar');
    if (role._count.users > 0) {
      throw new BadRequestException('Hay usuarios con este rol; reasígnalos antes de eliminarlo');
    }
    await this.prisma.role.delete({ where: { id } });
    return { ok: true };
  }

  private async resolvePermissions(
    keys: string[],
    tx: { permission: PrismaService['permission'] } = this.prisma,
  ) {
    if (!keys.length) return [];
    const perms = await tx.permission.findMany({ where: { key: { in: keys } }, select: { id: true, key: true } });
    const found = new Set(perms.map((p) => p.key));
    const missing = keys.filter((k) => !found.has(k));
    if (missing.length) throw new BadRequestException(`Permiso(s) inexistente(s): ${missing.join(', ')}`);
    return perms.map((p) => p.id);
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/util';
import type { CreateAreaDto, UpdateAreaDto } from './areas.dto';

@Injectable()
export class AreasService {
  constructor(private readonly prisma: PrismaService) {}

  list(ownerId: string, includeArchived = false) {
    return this.prisma.area.findMany({
      where: { ownerId, ...(includeArchived ? {} : { isArchived: false }) },
      orderBy: { name: 'asc' },
      include: { _count: { select: { tasks: true, agendaEvents: true, resources: true } } },
    });
  }

  async get(ownerId: string, id: string) {
    const area = await this.prisma.area.findFirst({ where: { id, ownerId } });
    if (!area) throw new NotFoundException('Área no encontrada');
    return area;
  }

  async create(ownerId: string, dto: CreateAreaDto) {
    return this.prisma.area.create({
      data: { ...dto, ownerId, slug: await this.uniqueSlug(ownerId, dto.name) },
    });
  }

  async update(ownerId: string, id: string, dto: UpdateAreaDto) {
    await this.get(ownerId, id);
    return this.prisma.area.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.name ? { slug: await this.uniqueSlug(ownerId, dto.name, id) } : {}),
      },
    });
  }

  async remove(ownerId: string, id: string) {
    await this.get(ownerId, id);
    // Las tareas/recursos quedan con areaId = null (onDelete: SetNull).
    await this.prisma.area.delete({ where: { id } });
    return { ok: true };
  }

  private async uniqueSlug(ownerId: string, name: string, ignoreId?: string) {
    const base = slugify(name) || 'area';
    let candidate = base;
    let n = 1;
    while (
      await this.prisma.area.findFirst({
        where: { ownerId, slug: candidate, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
        select: { id: true },
      })
    ) {
      candidate = `${base}-${++n}`;
    }
    return candidate;
  }
}

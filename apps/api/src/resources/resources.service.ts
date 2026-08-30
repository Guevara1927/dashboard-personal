import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateResourceDto,
  ResourceQueryDto,
  UpdateResourceDto,
} from './resources.dto';

const INCLUDE = {
  area: true,
  attachment: true,
  tags: { include: { tag: true } },
} satisfies Prisma.ResourceInclude;

@Injectable()
export class ResourcesService {
  constructor(private readonly prisma: PrismaService) {}

  list(ownerId: string, q: ResourceQueryDto) {
    return this.prisma.resource.findMany({
      where: {
        ownerId,
        ...(q.kind ? { kind: q.kind } : {}),
        ...(q.areaId ? { areaId: q.areaId } : {}),
        ...(q.tag ? { tags: { some: { tag: { name: q.tag } } } } : {}),
        ...(q.search
          ? {
              OR: [
                { title: { contains: q.search, mode: 'insensitive' } },
                { description: { contains: q.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(ownerId: string, id: string) {
    const r = await this.prisma.resource.findFirst({ where: { id, ownerId }, include: INCLUDE });
    if (!r) throw new NotFoundException('Recurso no encontrado');
    return r;
  }

  async create(ownerId: string, dto: CreateResourceDto) {
    if (dto.areaId) await this.assertArea(ownerId, dto.areaId);
    if (dto.kind === 'ARCHIVO') {
      const att = await this.prisma.attachment.findFirst({
        where: { id: dto.attachmentId, uploaderId: ownerId },
        select: { id: true },
      });
      if (!att) throw new BadRequestException('Adjunto inválido');
      const taken = await this.prisma.resource.findUnique({ where: { attachmentId: dto.attachmentId } });
      if (taken) throw new BadRequestException('Ese archivo ya está asociado a otro recurso');
    }

    const tagConnect = await this.resolveTags(ownerId, dto.tags);

    return this.prisma.resource.create({
      data: {
        ownerId,
        kind: dto.kind,
        title: dto.title,
        description: dto.description,
        url: dto.kind === 'LINK' ? dto.url : null,
        attachmentId: dto.kind === 'ARCHIVO' ? dto.attachmentId : null,
        areaId: dto.areaId ?? null,
        tags: tagConnect.length ? { create: tagConnect.map((tagId) => ({ tagId })) } : undefined,
      },
      include: INCLUDE,
    });
  }

  async update(ownerId: string, id: string, dto: UpdateResourceDto) {
    const current = await this.get(ownerId, id);
    if (dto.areaId) await this.assertArea(ownerId, dto.areaId);
    if (dto.url && current.kind !== 'LINK') throw new BadRequestException('Solo los recursos LINK tienen url');

    return this.prisma.$transaction(async (tx) => {
      if (dto.tags) {
        const tagIds = await this.resolveTags(ownerId, dto.tags, tx);
        await tx.resourceTag.deleteMany({ where: { resourceId: id } });
        if (tagIds.length) {
          await tx.resourceTag.createMany({ data: tagIds.map((tagId) => ({ resourceId: id, tagId })) });
        }
      }
      return tx.resource.update({
        where: { id },
        data: {
          title: dto.title,
          description: dto.description === undefined ? undefined : dto.description,
          url: dto.url,
          areaId: dto.areaId === undefined ? undefined : dto.areaId,
        },
        include: INCLUDE,
      });
    });
  }

  async remove(ownerId: string, id: string) {
    await this.get(ownerId, id);
    await this.prisma.resource.delete({ where: { id } });
    return { ok: true };
  }

  listTags(ownerId: string) {
    return this.prisma.tag.findMany({
      where: { ownerId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { resources: true } } },
    });
  }

  // ---------------------------------------------------------------------------

  private async assertArea(ownerId: string, areaId: string) {
    const a = await this.prisma.area.findFirst({ where: { id: areaId, ownerId }, select: { id: true } });
    if (!a) throw new BadRequestException('Área inválida');
  }

  private async resolveTags(
    ownerId: string,
    names: string[] | undefined,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<string[]> {
    if (!names?.length) return [];
    const unique = [...new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean))];
    const ids: string[] = [];
    for (const name of unique) {
      const tag = await tx.tag.upsert({
        where: { ownerId_name: { ownerId, name } },
        update: {},
        create: { ownerId, name },
      });
      ids.push(tag.id);
    }
    return ids;
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type {
  ChangeStatusDto,
  CreateTaskDto,
  TaskQueryDto,
  UpdateTaskDto,
} from './tasks.dto';

const INCLUDE = {
  area: true,
  links: true,
  attachments: { include: { attachment: true } },
} satisfies Prisma.TaskInclude;

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(ownerId: string, q: TaskQueryDto) {
    const where: Prisma.TaskWhereInput = {
      ownerId,
      ...(q.status ? { status: q.status } : {}),
      ...(q.areaId ? { areaId: q.areaId } : {}),
      ...(q.priority ? { priority: q.priority } : {}),
      ...(q.search
        ? {
            OR: [
              { title: { contains: q.search, mode: 'insensitive' } },
              { description: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(q.from || q.to
        ? { dueDate: { ...(q.from ? { gte: q.from } : {}), ...(q.to ? { lte: q.to } : {}) } }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.task.findMany({
        where,
        include: INCLUDE,
        orderBy: [{ status: 'asc' }, { priority: 'desc' }, { dueDate: 'asc' }, { position: 'asc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
      this.prisma.task.count({ where }),
    ]);

    return { items, total, page: q.page, pageSize: q.pageSize, pages: Math.ceil(total / q.pageSize) };
  }

  async get(ownerId: string, id: string) {
    const task = await this.prisma.task.findFirst({ where: { id, ownerId }, include: INCLUDE });
    if (!task) throw new NotFoundException('Tarea no encontrada');
    return task;
  }

  async create(ownerId: string, dto: CreateTaskDto) {
    await this.assertArea(ownerId, dto.areaId);
    await this.assertAttachments(ownerId, dto.attachmentIds);

    return this.prisma.task.create({
      data: {
        ownerId,
        title: dto.title,
        description: dto.description,
        areaId: dto.areaId ?? null,
        status: dto.status,
        priority: dto.priority,
        dueDate: dto.dueDate ?? null,
        estimatedMinutes: dto.estimatedMinutes ?? null,
        ...this.statusTimestamps(dto.status),
        links: dto.links?.length ? { create: dto.links } : undefined,
        attachments: dto.attachmentIds?.length
          ? { create: dto.attachmentIds.map((attachmentId) => ({ attachmentId })) }
          : undefined,
      },
      include: INCLUDE,
    });
  }

  async update(ownerId: string, id: string, dto: UpdateTaskDto) {
    await this.get(ownerId, id);
    await this.assertArea(ownerId, dto.areaId);
    await this.assertAttachments(ownerId, dto.attachmentIds);

    return this.prisma.$transaction(async (tx) => {
      if (dto.links) {
        await tx.taskLink.deleteMany({ where: { taskId: id } });
        if (dto.links.length) await tx.taskLink.createMany({ data: dto.links.map((l) => ({ ...l, taskId: id })) });
      }
      if (dto.attachmentIds) {
        await tx.taskAttachment.deleteMany({ where: { taskId: id } });
        if (dto.attachmentIds.length) {
          await tx.taskAttachment.createMany({
            data: dto.attachmentIds.map((attachmentId) => ({ taskId: id, attachmentId })),
          });
        }
      }
      return tx.task.update({
        where: { id },
        data: {
          title: dto.title,
          description: dto.description,
          areaId: dto.areaId === undefined ? undefined : dto.areaId,
          priority: dto.priority,
          dueDate: dto.dueDate === undefined ? undefined : dto.dueDate,
          estimatedMinutes: dto.estimatedMinutes === undefined ? undefined : dto.estimatedMinutes,
          ...(dto.status ? { status: dto.status, ...this.statusTimestamps(dto.status) } : {}),
        },
        include: INCLUDE,
      });
    });
  }

  async changeStatus(ownerId: string, id: string, dto: ChangeStatusDto) {
    await this.get(ownerId, id);
    return this.prisma.task.update({
      where: { id },
      data: {
        status: dto.status,
        ...this.statusTimestamps(dto.status),
        ...(dto.addMinutes ? { actualMinutes: { increment: dto.addMinutes } } : {}),
      },
      include: INCLUDE,
    });
  }

  async remove(ownerId: string, id: string) {
    await this.get(ownerId, id);
    await this.prisma.task.delete({ where: { id } });
    return { ok: true };
  }

  // ---------------------------------------------------------------------------

  private statusTimestamps(status: TaskStatus): {
    startedAt?: Date | null;
    pausedAt?: Date | null;
    completedAt?: Date | null;
  } {
    const now = new Date();
    switch (status) {
      case 'EN_PROGRESO':
        return { startedAt: now, pausedAt: null, completedAt: null };
      case 'EN_PAUSA':
        return { pausedAt: now };
      case 'COMPLETADA':
        return { completedAt: now, pausedAt: null };
      default:
        return {};
    }
  }

  private async assertArea(ownerId: string, areaId?: string | null) {
    if (!areaId) return;
    const area = await this.prisma.area.findFirst({ where: { id: areaId, ownerId }, select: { id: true } });
    if (!area) throw new BadRequestException('El área indicada no existe o no te pertenece');
  }

  private async assertAttachments(ownerId: string, ids?: string[]) {
    if (!ids?.length) return;
    const count = await this.prisma.attachment.count({ where: { id: { in: ids }, uploaderId: ownerId } });
    if (count !== ids.length) throw new BadRequestException('Algún adjunto no existe o no te pertenece');
  }
}

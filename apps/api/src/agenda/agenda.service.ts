import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AgendaQueryDto,
  CreateAgendaEventDto,
  UpdateAgendaEventDto,
} from './agenda.dto';

const INCLUDE = {
  area: true,
  task: { select: { id: true, title: true, status: true } },
  links: true,
  attachments: { include: { attachment: true } },
} satisfies Prisma.AgendaEventInclude;

@Injectable()
export class AgendaService {
  constructor(private readonly prisma: PrismaService) {}

  list(ownerId: string, q: AgendaQueryDto) {
    return this.prisma.agendaEvent.findMany({
      where: {
        ownerId,
        ...(q.areaId ? { areaId: q.areaId } : {}),
        ...(q.from || q.to
          ? { date: { ...(q.from ? { gte: q.from } : {}), ...(q.to ? { lte: q.to } : {}) } }
          : {}),
      },
      include: INCLUDE,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async get(ownerId: string, id: string) {
    const ev = await this.prisma.agendaEvent.findFirst({ where: { id, ownerId }, include: INCLUDE });
    if (!ev) throw new NotFoundException('Evento de agenda no encontrado');
    return ev;
  }

  async create(ownerId: string, dto: CreateAgendaEventDto) {
    await this.assertRefs(ownerId, dto);
    return this.prisma.agendaEvent.create({
      data: {
        ownerId,
        title: dto.title,
        occupation: dto.occupation,
        description: dto.description,
        date: dto.date,
        startTime: dto.startTime ?? null,
        endTime: dto.endTime ?? null,
        areaId: dto.areaId ?? null,
        taskId: dto.taskId ?? null,
        links: dto.links?.length ? { create: dto.links } : undefined,
        attachments: dto.attachmentIds?.length
          ? { create: dto.attachmentIds.map((attachmentId) => ({ attachmentId })) }
          : undefined,
      },
      include: INCLUDE,
    });
  }

  async update(ownerId: string, id: string, dto: UpdateAgendaEventDto) {
    await this.get(ownerId, id);
    await this.assertRefs(ownerId, dto);

    return this.prisma.$transaction(async (tx) => {
      if (dto.links) {
        await tx.agendaLink.deleteMany({ where: { eventId: id } });
        if (dto.links.length) await tx.agendaLink.createMany({ data: dto.links.map((l) => ({ ...l, eventId: id })) });
      }
      if (dto.attachmentIds) {
        await tx.agendaAttachment.deleteMany({ where: { eventId: id } });
        if (dto.attachmentIds.length) {
          await tx.agendaAttachment.createMany({
            data: dto.attachmentIds.map((attachmentId) => ({ eventId: id, attachmentId })),
          });
        }
      }
      return tx.agendaEvent.update({
        where: { id },
        data: {
          title: dto.title,
          occupation: dto.occupation,
          description: dto.description,
          date: dto.date,
          startTime: dto.startTime,
          endTime: dto.endTime,
          areaId: dto.areaId === undefined ? undefined : dto.areaId,
          taskId: dto.taskId === undefined ? undefined : dto.taskId,
        },
        include: INCLUDE,
      });
    });
  }

  async remove(ownerId: string, id: string) {
    await this.get(ownerId, id);
    await this.prisma.agendaEvent.delete({ where: { id } });
    return { ok: true };
  }

  private async assertRefs(
    ownerId: string,
    dto: Partial<Pick<CreateAgendaEventDto, 'areaId' | 'taskId' | 'attachmentIds'>>,
  ) {
    if (dto.areaId) {
      const a = await this.prisma.area.findFirst({ where: { id: dto.areaId, ownerId }, select: { id: true } });
      if (!a) throw new BadRequestException('Área inválida');
    }
    if (dto.taskId) {
      const t = await this.prisma.task.findFirst({ where: { id: dto.taskId, ownerId }, select: { id: true } });
      if (!t) throw new BadRequestException('Tarea relacionada inválida');
    }
    if (dto.attachmentIds?.length) {
      const c = await this.prisma.attachment.count({
        where: { id: { in: dto.attachmentIds }, uploaderId: ownerId },
      });
      if (c !== dto.attachmentIds.length) throw new BadRequestException('Adjunto inválido');
    }
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreatePresetDto,
  StartSessionDto,
  UpdatePresetDto,
  UpdateSessionDto,
} from './pomodoro.dto';

@Injectable()
export class PomodoroService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Presets ----------

  listPresets(ownerId: string) {
    return this.prisma.pomodoroPreset.findMany({ where: { ownerId }, orderBy: { name: 'asc' } });
  }

  async createPreset(ownerId: string, dto: CreatePresetDto) {
    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) await tx.pomodoroPreset.updateMany({ where: { ownerId }, data: { isDefault: false } });
      return tx.pomodoroPreset.create({ data: { ...dto, ownerId } });
    });
  }

  async updatePreset(ownerId: string, id: string, dto: UpdatePresetDto) {
    await this.ownPreset(ownerId, id);
    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) await tx.pomodoroPreset.updateMany({ where: { ownerId }, data: { isDefault: false } });
      return tx.pomodoroPreset.update({ where: { id }, data: dto });
    });
  }

  async removePreset(ownerId: string, id: string) {
    await this.ownPreset(ownerId, id);
    await this.prisma.pomodoroPreset.delete({ where: { id } });
    return { ok: true };
  }

  // ---------- Sesiones ----------

  listSessions(ownerId: string, limit = 50) {
    return this.prisma.pomodoroSession.findMany({
      where: { ownerId },
      orderBy: { startedAt: 'desc' },
      take: Math.min(limit, 200),
      include: { preset: true, task: { select: { id: true, title: true } } },
    });
  }

  async startSession(ownerId: string, dto: StartSessionDto) {
    if (dto.presetId) await this.ownPreset(ownerId, dto.presetId);
    if (dto.taskId) {
      const t = await this.prisma.task.findFirst({ where: { id: dto.taskId, ownerId }, select: { id: true } });
      if (!t) throw new BadRequestException('Tarea inválida');
    }
    return this.prisma.pomodoroSession.create({
      data: { ownerId, presetId: dto.presetId, taskId: dto.taskId, note: dto.note, status: 'EN_CURSO' },
    });
  }

  async updateSession(ownerId: string, id: string, dto: UpdateSessionDto) {
    const s = await this.prisma.pomodoroSession.findFirst({ where: { id, ownerId } });
    if (!s) throw new NotFoundException('Sesión no encontrada');
    const finishing = dto.status === 'COMPLETADA' || dto.status === 'CANCELADA';
    return this.prisma.pomodoroSession.update({
      where: { id },
      data: { ...dto, ...(finishing ? { endedAt: new Date() } : {}) },
    });
  }

  async removeSession(ownerId: string, id: string) {
    const s = await this.prisma.pomodoroSession.findFirst({ where: { id, ownerId }, select: { id: true } });
    if (!s) throw new NotFoundException('Sesión no encontrada');
    await this.prisma.pomodoroSession.delete({ where: { id } });
    return { ok: true };
  }

  private async ownPreset(ownerId: string, id: string) {
    const p = await this.prisma.pomodoroPreset.findFirst({ where: { id, ownerId }, select: { id: true } });
    if (!p) throw new NotFoundException('Preset no encontrado');
  }
}

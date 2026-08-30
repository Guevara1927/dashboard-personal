import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { loadEnv } from '../config/env';
import { weekRange, zonedNow } from '../common/time';

@Injectable()
export class StatsService {
  private readonly env = loadEnv();

  constructor(private readonly prisma: PrismaService) {}

  /** Hora actual de Cali (America/Bogota) para el encabezado del dashboard. */
  clock(timezone?: string) {
    return zonedNow(timezone ?? this.env.APP_TIMEZONE);
  }

  async dashboard(ownerId: string, timezone?: string) {
    const tz = timezone ?? this.env.APP_TIMEZONE;
    const { start, end, weekday } = weekRange(tz);
    const now = new Date();

    const [byStatus, overdue, dueThisWeek, completedThisWeek, plannedThisWeek, areas, focusThisWeek] =
      await this.prisma.$transaction([
        this.prisma.task.groupBy({ by: ['status'], where: { ownerId }, _count: { _all: true } }),
        this.prisma.task.count({
          where: { ownerId, dueDate: { lt: now }, status: { notIn: ['COMPLETADA', 'CANCELADA'] } },
        }),
        this.prisma.task.count({ where: { ownerId, dueDate: { gte: start, lt: end } } }),
        this.prisma.task.count({
          where: { ownerId, status: 'COMPLETADA', completedAt: { gte: start, lt: end } },
        }),
        this.prisma.task.count({
          where: {
            ownerId,
            OR: [
              { dueDate: { gte: start, lt: end } },
              { completedAt: { gte: start, lt: end } },
              { createdAt: { gte: start, lt: end }, status: { notIn: ['CANCELADA'] } },
            ],
          },
        }),
        this.prisma.area.findMany({
          where: { ownerId, isArchived: false },
          select: {
            id: true,
            name: true,
            color: true,
            icon: true,
            _count: { select: { tasks: true } },
          },
        }),
        this.prisma.pomodoroSession.aggregate({
          where: { ownerId, startedAt: { gte: start, lt: end } },
          _sum: { focusSeconds: true },
        }),
      ]);

    const counts: Record<string, number> = {};
    for (const s of byStatus) counts[s.status] = s._count._all;
    const totalTasks = Object.values(counts).reduce((a, b) => a + b, 0);
    const planned = Math.max(plannedThisWeek, completedThisWeek, 1);
    const weekProgress = Math.round((completedThisWeek / planned) * 100);

    return {
      generatedAt: zonedNow(tz),
      week: {
        start: start.toISOString(),
        end: end.toISOString(),
        currentWeekday: weekday, // 1..7
        dayProgress: Math.round(((weekday - 1) / 7) * 100),
        completed: completedThisWeek,
        planned,
        progressPercent: Math.min(weekProgress, 100),
        dueThisWeek,
        focusMinutes: Math.round((focusThisWeek._sum.focusSeconds ?? 0) / 60),
      },
      tasks: {
        total: totalTasks,
        pendientes: counts['PENDIENTE'] ?? 0,
        enProgreso: counts['EN_PROGRESO'] ?? 0,
        enPausa: counts['EN_PAUSA'] ?? 0,
        completadas: counts['COMPLETADA'] ?? 0,
        canceladas: counts['CANCELADA'] ?? 0,
        vencidas: overdue,
      },
      areas: areas.map((a) => ({
        id: a.id,
        name: a.name,
        color: a.color,
        icon: a.icon,
        taskCount: a._count.tasks,
      })),
    };
  }
}

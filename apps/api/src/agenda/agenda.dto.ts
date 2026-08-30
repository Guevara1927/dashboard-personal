import { z } from 'zod';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato HH:mm');
const LinkInput = z.object({ url: z.string().url(), label: z.string().max(120).optional() });

const base = z.object({
  title: z.string().min(1).max(200),
  occupation: z.string().min(1).max(80),
  description: z.string().max(2000).optional(),
  date: z.coerce.date(),
  startTime: time.optional(),
  endTime: time.optional(),
  areaId: z.string().cuid().nullish(),
  taskId: z.string().cuid().nullish(),
  links: z.array(LinkInput).max(20).optional(),
  attachmentIds: z.array(z.string().cuid()).max(10).optional(),
});

const timeOrder = (v: { startTime?: string; endTime?: string }) =>
  !v.startTime || !v.endTime || v.startTime <= v.endTime;

export const CreateAgendaEventSchema = base.refine(timeOrder, {
  message: 'endTime debe ser posterior a startTime',
  path: ['endTime'],
});
export type CreateAgendaEventDto = z.infer<typeof CreateAgendaEventSchema>;

export const UpdateAgendaEventSchema = base.partial().refine(timeOrder, {
  message: 'endTime debe ser posterior a startTime',
  path: ['endTime'],
});
export type UpdateAgendaEventDto = z.infer<typeof UpdateAgendaEventSchema>;

export const AgendaQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  areaId: z.string().cuid().optional(),
});
export type AgendaQueryDto = z.infer<typeof AgendaQuerySchema>;

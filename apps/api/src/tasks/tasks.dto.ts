import { z } from 'zod';

export const TaskStatusEnum = z.enum([
  'PENDIENTE',
  'EN_PROGRESO',
  'EN_PAUSA',
  'COMPLETADA',
  'CANCELADA',
]);
export const PriorityEnum = z.enum(['BAJA', 'MEDIA', 'ALTA', 'URGENTE']);

const LinkInput = z.object({
  url: z.string().url(),
  label: z.string().max(120).optional(),
});

export const CreateTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  areaId: z.string().cuid().nullish(),
  status: TaskStatusEnum.default('PENDIENTE'),
  priority: PriorityEnum.default('MEDIA'),
  dueDate: z.coerce.date().nullish(),
  estimatedMinutes: z.number().int().positive().max(100_000).nullish(),
  links: z.array(LinkInput).max(20).optional(),
  attachmentIds: z.array(z.string().cuid()).max(10).optional(),
});
export type CreateTaskDto = z.infer<typeof CreateTaskSchema>;

export const UpdateTaskSchema = CreateTaskSchema.partial();
export type UpdateTaskDto = z.infer<typeof UpdateTaskSchema>;

export const ChangeStatusSchema = z.object({
  status: TaskStatusEnum,
  addMinutes: z.number().int().min(0).max(100_000).optional(),
});
export type ChangeStatusDto = z.infer<typeof ChangeStatusSchema>;

export const TaskQuerySchema = z.object({
  status: TaskStatusEnum.optional(),
  areaId: z.string().cuid().optional(),
  priority: PriorityEnum.optional(),
  search: z.string().max(120).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});
export type TaskQueryDto = z.infer<typeof TaskQuerySchema>;

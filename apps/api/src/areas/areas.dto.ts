import { z } from 'zod';

const hexColor = z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Color hex inválido');

export const CreateAreaSchema = z.object({
  name: z.string().min(2).max(60),
  color: hexColor.default('#2563eb'),
  icon: z.string().min(1).max(40).default('folder'),
  description: z.string().max(500).optional(),
});
export type CreateAreaDto = z.infer<typeof CreateAreaSchema>;

export const UpdateAreaSchema = CreateAreaSchema.partial().extend({
  isArchived: z.boolean().optional(),
});
export type UpdateAreaDto = z.infer<typeof UpdateAreaSchema>;

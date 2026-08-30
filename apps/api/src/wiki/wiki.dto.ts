import { z } from 'zod';

export const CreateCategorySchema = z.object({
  name: z.string().min(2).max(60),
  position: z.number().int().min(0).max(999).default(0),
});
export type CreateCategoryDto = z.infer<typeof CreateCategorySchema>;

export const UpdateCategorySchema = CreateCategorySchema.partial();
export type UpdateCategoryDto = z.infer<typeof UpdateCategorySchema>;

export const CreatePageSchema = z.object({
  title: z.string().min(1).max(200),
  summary: z.string().max(400).optional(),
  contentMarkdown: z.string().min(1).max(200_000),
  categoryId: z.string().cuid().nullish(),
  isPublished: z.boolean().default(true),
  position: z.number().int().min(0).max(9999).default(0),
  attachmentIds: z.array(z.string().cuid()).max(20).optional(),
});
export type CreatePageDto = z.infer<typeof CreatePageSchema>;

export const UpdatePageSchema = CreatePageSchema.partial();
export type UpdatePageDto = z.infer<typeof UpdatePageSchema>;

export const WikiQuerySchema = z.object({
  categoryId: z.string().cuid().optional(),
  search: z.string().max(120).optional(),
  includeDrafts: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});
export type WikiQueryDto = z.infer<typeof WikiQuerySchema>;

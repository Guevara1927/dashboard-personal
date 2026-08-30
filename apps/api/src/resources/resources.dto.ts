import { z } from 'zod';

export const ResourceKindEnum = z.enum(['LINK', 'ARCHIVO']);

export const CreateResourceSchema = z
  .object({
    kind: ResourceKindEnum,
    title: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
    url: z.string().url().optional(),
    attachmentId: z.string().cuid().optional(),
    areaId: z.string().cuid().nullish(),
    tags: z.array(z.string().min(1).max(40)).max(15).optional(),
  })
  .refine((v) => (v.kind === 'LINK' ? !!v.url : true), {
    message: 'Un recurso de tipo LINK requiere url',
    path: ['url'],
  })
  .refine((v) => (v.kind === 'ARCHIVO' ? !!v.attachmentId : true), {
    message: 'Un recurso de tipo ARCHIVO requiere attachmentId',
    path: ['attachmentId'],
  });
export type CreateResourceDto = z.infer<typeof CreateResourceSchema>;

export const UpdateResourceSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullish(),
  url: z.string().url().optional(),
  areaId: z.string().cuid().nullish(),
  tags: z.array(z.string().min(1).max(40)).max(15).optional(),
});
export type UpdateResourceDto = z.infer<typeof UpdateResourceSchema>;

export const ResourceQuerySchema = z.object({
  kind: ResourceKindEnum.optional(),
  areaId: z.string().cuid().optional(),
  tag: z.string().max(40).optional(),
  search: z.string().max(120).optional(),
});
export type ResourceQueryDto = z.infer<typeof ResourceQuerySchema>;

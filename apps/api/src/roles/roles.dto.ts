import { z } from 'zod';

export const CreateRoleSchema = z.object({
  key: z
    .string()
    .min(2)
    .max(30)
    .regex(/^[A-Z][A-Z0-9_]*$/, 'Usa MAYÚSCULAS, dígitos y guion bajo'),
  name: z.string().min(2).max(60),
  description: z.string().max(300).optional(),
  permissionKeys: z.array(z.string()).default([]),
});
export type CreateRoleDto = z.infer<typeof CreateRoleSchema>;

export const UpdateRoleSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(300).nullish(),
  permissionKeys: z.array(z.string()).optional(),
});
export type UpdateRoleDto = z.infer<typeof UpdateRoleSchema>;

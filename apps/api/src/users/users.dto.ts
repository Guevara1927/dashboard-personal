import { z } from 'zod';

export const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(120),
  password: z.string().min(10).max(128),
  timezone: z.string().default('America/Bogota'),
  roleKeys: z.array(z.string()).min(1, 'Asigna al menos un rol'),
  isActive: z.boolean().default(true),
});
export type CreateUserDto = z.infer<typeof CreateUserSchema>;

export const UpdateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  timezone: z.string().optional(),
  isActive: z.boolean().optional(),
  roleKeys: z.array(z.string()).min(1).optional(),
  password: z.string().min(10).max(128).optional(),
});
export type UpdateUserDto = z.infer<typeof UpdateUserSchema>;

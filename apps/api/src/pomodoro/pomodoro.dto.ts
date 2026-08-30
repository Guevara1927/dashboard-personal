import { z } from 'zod';

export const CreatePresetSchema = z.object({
  name: z.string().min(2).max(60),
  focusMinutes: z.number().int().min(1).max(180),
  shortBreakMinutes: z.number().int().min(1).max(60),
  longBreakMinutes: z.number().int().min(1).max(120),
  roundsBeforeLongBreak: z.number().int().min(1).max(12).default(4),
  isDefault: z.boolean().default(false),
});
export type CreatePresetDto = z.infer<typeof CreatePresetSchema>;

export const UpdatePresetSchema = CreatePresetSchema.partial();
export type UpdatePresetDto = z.infer<typeof UpdatePresetSchema>;

export const StartSessionSchema = z.object({
  presetId: z.string().cuid().optional(),
  taskId: z.string().cuid().optional(),
  note: z.string().max(500).optional(),
});
export type StartSessionDto = z.infer<typeof StartSessionSchema>;

export const UpdateSessionSchema = z.object({
  status: z.enum(['EN_CURSO', 'COMPLETADA', 'CANCELADA']).optional(),
  focusSeconds: z.number().int().min(0).max(86_400).optional(),
  completedRounds: z.number().int().min(0).max(100).optional(),
  note: z.string().max(500).optional(),
});
export type UpdateSessionDto = z.infer<typeof UpdateSessionSchema>;

// --- Links de música de YouTube (1..5) ---
export const MusicLinkSchema = z.object({
  title: z.string().min(1).max(120),
  url: z.string().min(5).max(300), // URL o ID de YouTube; se valida en el servicio
  position: z.number().int().min(1).max(5).optional(),
});
export type MusicLinkDto = z.infer<typeof MusicLinkSchema>;

export const UpdateMusicLinkSchema = MusicLinkSchema.partial();
export type UpdateMusicLinkDto = z.infer<typeof UpdateMusicLinkSchema>;

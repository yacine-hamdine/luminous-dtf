import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().max(254).email(),
  // bcrypt silently truncates beyond 72 bytes; reject rather than accept a
  // password that is only partially verified.
  password: z.string().min(1).max(72),
});

export type LoginInput = z.infer<typeof loginSchema>;
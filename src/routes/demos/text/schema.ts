import z from 'zod';

export const textInputSchema = z.object({
  name: z.string().trim().min(1, 'Required.')
});

import z from 'zod';

export const kitchenSinkSchema = z.object({
  name: z.object({
    first:  z.string().trim().min(1, { error: 'Required.' }),
    last:  z.string().trim().min(1, { error: 'Required.' }),
  }),
  email: z
    .string()
    .trim()
    .min(1, { message: 'Required.' })
    .pipe(z.email({ message: 'Invalid email.' }))
});

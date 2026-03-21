import z from 'zod';

export const kitchenSinkSchema = z.object({
  firstName: z.string().trim().min(1, { error: 'Required.' }),
  lastName: z.string().trim().min(1, { error: 'Required.' }),
  email: z
    .string()
    .trim()
    .min(1, { message: 'Required.' })
    .pipe(z.email({ message: 'Invalid email.' }))
});

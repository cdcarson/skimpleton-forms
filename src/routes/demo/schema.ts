import { US_STATES } from '$demo/data/states.js';
import z from 'zod';

export const ROYGBIV = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'] as const;

export const kitchenSinkSchema = z.object({
  name: z.object({
    first: z.string().trim().min(1, { error: 'Required.' }),
    last: z.string().trim().min(1, { error: 'Required.' })
  }),
  email: z
    .string()
    .trim()
    .min(1, { error: 'Required.' })
    .pipe(z.email({ error: 'Invalid email.' })),
  state: z.enum(US_STATES, {error: 'Required.'}),
  favoriteColor: z.enum(ROYGBIV, { error: 'Required.' })
});

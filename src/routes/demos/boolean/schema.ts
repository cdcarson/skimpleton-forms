import z from 'zod';

export const booleanInputSchema = z.object({
  agreeToTerms: z.boolean().refine((v) => v === true, 'You must agree to the terms.'),
  subscribeToNewsletter: z.boolean()
});

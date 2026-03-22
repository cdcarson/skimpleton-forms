import z from 'zod';

export const filesSchema = z.object({
  oneFile: z.array(z.file()).min(1, 'Required.'),
});

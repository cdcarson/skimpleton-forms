import z from 'zod';

export const filesSchema = z.object({
  oneFile: z.array(z.file()).min(1, 'Required.').max(1, 'Choose only one file.'),
  manyFiles: z.array(z.file())
});

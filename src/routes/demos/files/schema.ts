import z from 'zod';

export const filesSchema = z.object({
  oneFile: z.file({ error: 'Required.' }),
  // manyFiles: z.array(z.file())
});

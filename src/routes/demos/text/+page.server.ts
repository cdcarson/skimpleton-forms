import { ServerFormHandler } from 'skimpleton-forms';
import type { Actions, RequestEvent } from './$types.js';
import { textInputSchema } from './schema.ts';
import { resolve } from '$app/paths';
import type z from 'zod';

export const load = async (event: RequestEvent) => {
  let savedData: z.infer<typeof textInputSchema> | undefined = undefined;
  try {
    savedData = textInputSchema.parse(
      JSON.parse(event.cookies.get('text-data') || '')
    );
  } catch {
    //ignore
  }
  return {
    savedData
  };
};

export const actions: Actions = {
  default: async (event: RequestEvent) => {
    const handler = new ServerFormHandler(
      textInputSchema,
      await event.request.formData(),
      event
    );
    if (!handler.valid) {
      return handler.fail();
    }
    if (handler.data.name.match(/bob/i)) {
      return handler.fail({
        name: `Sorry. There are already too many  Bobs in the database.`
      });
    }
    event.cookies.set('text-data', JSON.stringify(handler.data), {
      path: resolve('/demos/text'),
      httpOnly: true,
      secure: true
    });
    return handler.succeed({ message: 'Saved!' });
  }
};

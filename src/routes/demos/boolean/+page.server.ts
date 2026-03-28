import { ServerFormHandler } from 'skimpleton-forms';
import type { Actions, RequestEvent } from './$types.js';
import { booleanInputSchema } from './schema.ts';
import { resolve } from '$app/paths';
import type z from 'zod';

export const load = async (event: RequestEvent) => {
  let savedData: z.infer<typeof booleanInputSchema> | undefined = undefined;
  try {
    savedData = booleanInputSchema.parse(
      JSON.parse(event.cookies.get('boolean-data') || '')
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
      booleanInputSchema,
      await event.request.formData(),
      event
    );
    if (!handler.valid) {
      return handler.fail();
    }
    event.cookies.set('boolean-data', JSON.stringify(handler.data), {
      path: resolve('/demos/boolean'),
      httpOnly: true,
      secure: true
    });
    return handler.succeed({ message: 'Saved!' });
  }
};

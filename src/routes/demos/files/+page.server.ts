import { ServerFormHandler } from 'skimpleton-forms';
import type { Actions, RequestEvent } from './$types.js';
import { filesSchema } from './schema.js';



export const actions: Actions = {
  default: async (event: RequestEvent) => {
    const handler = new ServerFormHandler(
      filesSchema,
      await event.request.formData(),
      event
    );
    if (!handler.valid) {
      return handler.fail();
    }

    return handler.succeed({
      message: 'You submitted the form.',
      fileName: handler.data.oneFile[0].name
    });
  }
};

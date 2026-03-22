import { ServerFormHandler } from 'skimpleton-forms';
import type { Actions, RequestEvent } from './$types.js';
import { kitchenSinkSchema } from './schema.js';



export const actions: Actions = {
  default: async (event: RequestEvent) => {
    const handler = new ServerFormHandler(
      kitchenSinkSchema,
      await event.request.formData(),
      event
    );
    if (!handler.valid) {
      return handler.fail();
    }

    return handler.succeed({
      message: 'You submitted the form.',
      heresARandomNumber: Math.random()
    });
  }
};

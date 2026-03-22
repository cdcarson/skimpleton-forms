import { FlashMessage } from './flash-message.js';
import type {
  FormErrors,
  FormInput,
  FormSuccess,
  FormState,
  FormSchema
} from './types.js';
import {
  isFetchRequest,
  parseFormData,
  cloneFormData,
  removeFiles,
  getFormErrors
} from './utils.js';
import {
  fail,
  redirect,
  type ActionFailure,
  type RequestEvent
} from '@sveltejs/kit';
import z from 'zod';

export class ServerFormHandler<Schema extends FormSchema> {
  public readonly event: RequestEvent;
  public readonly data: z.infer<Schema>;
  public readonly errors: FormErrors<Schema>;
  public readonly valid: boolean;
  constructor(schema: Schema, formData: FormData, event: RequestEvent) {
    this.event = event;
    const rawData = parseFormData(schema, cloneFormData(formData));
    const validationResult = schema.safeParse(rawData);
    this.errors = getFormErrors(schema, rawData);
    if (validationResult.success) {
      // Use transformed data from Zod
      this.data = validationResult.data as z.infer<Schema>;
      this.valid = true;
    } else {
      // Use raw data
      this.data = rawData as z.infer<Schema>;
      this.valid = false;
    }
  }
  public fail(
    newErrors?: FormErrors<Schema>,
    status: number = 400 // BAD_REQUEST
  ): ActionFailure<FormState<Schema>> {
    return fail(status, {
      data: removeFiles(this.data) as unknown as FormInput<Schema>,
      errors: newErrors || this.errors
    });
  }
  public succeed<T extends Record<string, unknown>>(
    successData: { message: string } & T
  ): FormState<Schema, T> {
    return {
      data: removeFiles(this.data) as unknown as FormInput<Schema>,
      errors: {},
      success: {
        ...successData,
        isRedirect: false
      } as FormSuccess<T>
    };
  }
  public redirect(
    location: string,
    message: string,
    status: number = 303 // SEE_OTHER
  ): FormState<Schema> {
    // For non-fetch requests, set flash message and throw redirect
    if (!isFetchRequest(this.event.request)) {
      FlashMessage.set(this.event, {
        type: 'success',
        message
      });
      throw redirect(status, location);
    }

    // For fetch requests, return success state with redirect info
    return {
      data: removeFiles(this.data) as unknown as FormInput<Schema>,
      errors: {},
      success: {
        isRedirect: true,
        message,
        location
      } as FormSuccess
    };
  }
}

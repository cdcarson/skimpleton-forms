import type { z } from 'zod';
import type {
  FormSchema,
  FormState,
  FormSuccess,
  FormErrors,
  FormInput,
  FormPaths
} from './types.js';
import { getFormErrors, getSchemaPaths, buildDefaultData } from './utils.js';
import type { SubmitFunction } from '@sveltejs/kit';
import { MessageService } from './message.svelte.js';
import { goto, invalidateAll } from '$app/navigation';

export class ClientFormHandler<
  Schema extends FormSchema,
  Success extends Record<string, unknown> | undefined = undefined
> {
  public data: FormInput<Schema>;
  public errors: FormErrors<Schema>;
  public valid: boolean;
  public submitting: boolean;
  public success: FormSuccess<Success> | undefined;
  private externalErrors: FormErrors<Schema>;
  private calculatedErrors: FormErrors<Schema>;
  public shownErrors: FormErrors<Schema>;
  public readonly formId: string;
  private touchedKeys: FormPaths<z.infer<Schema>>[];
  constructor(
    public readonly schema: Schema,
    defaultData: Partial<FormInput<Schema>>,
    initialState?: FormState<Schema, Success>
  ) {
    this.formId = `skf-${Math.random().toString(36).substring(2, 15)}`;
    this.touchedKeys = $state([]);
    this.data = $state(initialState?.data ?? { ...buildDefaultData(schema), ...defaultData });
    this.externalErrors = $state(initialState?.errors ?? {});
    this.success = $state(initialState?.success ?? undefined);
    this.calculatedErrors = $derived(getFormErrors(this.schema, this.data as Partial<z.infer<Schema>>));
    this.errors = $derived({
      ...this.calculatedErrors,
      ...this.externalErrors
    });

    this.valid = $derived(Object.keys(this.errors).length === 0);
    this.submitting = $state(false);
    this.shownErrors = $derived.by(() => {
      const result: FormErrors<Schema> = {};
      for (const key in this.errors) {
        if (this.touchedKeys.includes(key as FormPaths<z.infer<Schema>>)) {
          result[key as keyof FormErrors<Schema>] =
            this.errors[key as keyof FormErrors<Schema>];
        }
      }
      return result;
    });
  }
  setExternalErrors(errors: FormErrors<Schema>) {
    this.externalErrors = errors;
  }
  touchAll(): void {
    this.touchedKeys = getSchemaPaths(this.schema) as FormPaths<
      z.infer<Schema>
    >[];
  }
  untouchAll(): void {
    this.touchedKeys = [];
  }

  touch(key: FormPaths<z.infer<Schema>>): void {
    if (!this.touchedKeys.includes(key)) {
      this.touchedKeys.push(key);
    }
    if (key in this.externalErrors) {
      delete this.externalErrors[key as keyof FormErrors<Schema>];
    }
  }
  controlId(key: FormPaths<z.infer<Schema>>): string {
    return [this.formId, ...key.split('.')].join('-');
  }
  controlName(key: FormPaths<z.infer<Schema>>): string {
    return key;
  }

  showInvalid(key: FormPaths<z.infer<Schema>>): boolean {
    return 'string' === typeof this.shownErrors[key];
  }

  enhance(options: {
    errorMessage?: string | ((errors: FormErrors<Schema>) => string);
    waitMessage?: string;
    onSuccess?: (data: FormState<Schema, Success>) => Promise<void>;
    invalidateAll?: boolean;
  }): SubmitFunction<FormState<Schema, Success>, FormState<Schema, Success>> {
    const msg = MessageService.get();
    const fn: SubmitFunction<
      FormState<Schema, Success>,
      FormState<Schema, Success>
    > = async (input) => {
      if (!this.valid) {
        this.touchAll();
        msg.error(getErrorToastMessage(this.errors, options.errorMessage));
        input.cancel();
        scrollToFirstError(input.formElement);
        return;
      }
      this.submitting = true;
      msg.wait(options.waitMessage || 'Please wait...');
      return async (r) => {
        if (
          'error' === r.result.type ||
          'redirect' === r.result.type ||
          !r.result.data
        ) {
          msg.clear();
          this.submitting = false;
          await r.update();
          return;
        }
        const data = r.result.data;
        if (r.result.type === 'failure') {
          this.data = data.data;
          this.setExternalErrors(data.errors);
          msg.error(getErrorToastMessage(this.errors, options.errorMessage));
          scrollToFirstError(input.formElement);
          this.submitting = false;
          return;
        }

        if (r.result.type === 'success' && data.success) {
          this.data = data.data;
          this.success = data.success;

          if (options.invalidateAll) {
            await invalidateAll();
          }
          if (data.success.isRedirect === true) {
            // eslint-disable-next-line svelte/no-navigation-without-resolve
            await goto(data.success.location);
          }
          if (options.onSuccess) {
            await options.onSuccess(data);
          }
          msg.success(data.success.message);
          this.submitting = false;
          return;
        }
        msg.clear();
        this.submitting = false;
        await r.update();
      };
    };
    return fn;
  }
}
const getErrorToastMessage = (
  errors: FormErrors<FormSchema>,
  option?: string | ((errors: FormErrors<FormSchema>) => string)
): string => {
  if (typeof option === 'function') {
    return option(errors);
  }
  if (typeof option === 'string' && option.length > 0) {
    return option;
  }
  return `Please correct the error${Object.keys(errors).length > 1 ? 's' : ''}.`;
};
const scrollToFirstError = (formElement: HTMLFormElement) => {
  const errorElement = formElement.querySelector('[data-error]');
  if (errorElement) {
    errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
};

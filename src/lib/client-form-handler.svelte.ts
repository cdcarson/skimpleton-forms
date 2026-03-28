import { enhance } from '$app/forms';
import { goto, invalidateAll } from '$app/navigation';
import {
  createAttachmentKey,
  fromAction,
  type Attachment
} from 'svelte/attachments';

import type { HTMLFormAttributes } from 'svelte/elements';

import {
  getSchemaFieldDefinitions,
  getFormErrors,
  getValueFromPojoAndPath,
  parseFormData
} from './utils.ts';
import type { FormFieldDef } from './utils.ts';
import type {
  FormSchema,
  FormErrors,
  FormState,
  FormPaths,
  FormSuccess,
  FormTouched
} from './types.ts';
import { MessageService } from './message.svelte.ts';
import type { Action } from 'svelte/action';
import type { SubmitFunction } from '@sveltejs/kit';
import type { z } from 'zod';

class FormField<
  Schema extends FormSchema,
  Success extends Record<string, unknown> | undefined = undefined
> {
  #def: FormFieldDef<Schema>;
  #handler: ClientFormHandler<Schema, Success>;
  #attachmentKey: symbol;
  #attachmentFn: Attachment;

  constructor(def: FormFieldDef, handler: ClientFormHandler<Schema, Success>) {
    this.#def = def;
    this.#handler = handler;
    this.#attachmentKey = createAttachmentKey();
    this.#attachmentFn = (element: Element) => {
      // TODO: toggle aria-invalid
      console.log(element);
    };
  }

  get error(): string | undefined {
    return this.#handler.shownErrors[
      this.#def.path as FormPaths<z.infer<Schema>>
    ];
  }

  attributes(opts: { touchOn: 'blur' | 'input' | 'change' }) {
    const path = this.#def.path;
    const rawValue = getValueFromPojoAndPath(
      this.#handler.schema,
      this.#def.path,
      this.#handler.data
    );

    const valueAttrs =
      this.#def.castType === 'boolean'
        ? { checked: rawValue === 'true' }
        : this.#def.castType === 'file' || this.#def.castType === 'file[]' || this.#def.castType === 'string[]'
          ? {}
          : { value: rawValue ?? '' };

    const touchHandler = () => this.#handler.touch(path);

    return {
      name: path,
      id: [this.#handler.formId, ...path.split('.')].join('-'),
      ...valueAttrs,
      [`on${opts.touchOn}`]: touchHandler,
      [this.#attachmentKey]: this.#attachmentFn
    };
  }
}

export class ClientFormHandler<
  Schema extends FormSchema,
  Success extends Record<string, unknown> | undefined = undefined
> {
  #formId: string;
  #enhanceAttachmentKey: symbol;
  #enhancedSubmit: Attachment<HTMLFormElement>;
  #fieldDefs: FormFieldDef<Schema>[];
  #fields: Record<FormPaths<z.infer<Schema>>, FormField<Schema, Success>>;
  #touched: FormTouched<Schema>;
  #externalErrors: FormErrors<Schema>;
  #computedErrors: FormErrors<Schema>;
  #errors: FormErrors<Schema>;
  #shownErrors: FormErrors<Schema>;
  #valid: boolean;
  #submitting: boolean;
  #success: FormSuccess<Success> | undefined;

  data: z.infer<Schema>;

  constructor(
    public readonly schema: Schema,
    initialState: FormState<Schema, Success>
  ) {
    this.#formId = `skf-${Math.random().toString(36).substring(2, 15)}`;
    this.#enhanceAttachmentKey = createAttachmentKey();
    this.#fieldDefs = getSchemaFieldDefinitions(schema);

    this.data = $state(initialState.data);
    // initialize #touched...
    this.#touched = $state(
      Object.keys(initialState.errors).reduce((acc, key) => {
        return { ...acc, [key]: true };
      }, {} as FormTouched<Schema>)
    );

    this.#externalErrors = $state(initialState.errors);
    this.#computedErrors = $derived(getFormErrors(this.schema, this.data));
    this.#errors = $derived({
      ...this.#computedErrors,
      ...this.#externalErrors
    });
    this.#shownErrors = $derived.by(() => {
      const shown: FormErrors<Schema> = {};
      Object.keys(this.#errors).forEach((key) => {
        if (this.#touched[key as FormPaths<z.infer<Schema>>]) {
          shown[key as FormPaths<z.infer<Schema>>] =
            this.#errors[key as FormPaths<z.infer<Schema>>];
        }
      });
      return shown;
    });

    this.#valid = $derived(Object.keys(this.errors).length === 0);
    this.#submitting = $state(false);
    this.#success = $state(initialState?.success ?? undefined);

    // initialize #fields...
    this.#fields = this.#fieldDefs.reduce(
      (acc, val) => {
        return { ...acc, [val.path]: new FormField(val, this) };
      },
      {} as Record<FormPaths<z.infer<Schema>>, FormField<Schema, Success>>
    );

    this.#enhancedSubmit = fromAction(
      enhance as Action<
        HTMLFormElement,
        SubmitFunction<FormState<Schema, Success>, FormState<Schema, Success>>
      >,
      () => {
        return async (input) => {
          const msg = MessageService.get();
          this.touchAll();
          if (!this.valid) {
            // todo make configurable
            msg.error(getErrorToastMessage(this.errors, undefined));
            input.cancel();
            return;
          }

          this.#submitting = true;
          msg.wait('Please wait...');
          return async (r) => {
            if (
              'error' === r.result.type ||
              'redirect' === r.result.type ||
              !r.result.data
            ) {
              msg.clear();
              this.#submitting = false;
              await r.update();
              return;
            }
            const data = r.result.data;
            if (r.result.type === 'failure') {
              this.data = data.data;
              this.#externalErrors = data.errors;
              msg.error(getErrorToastMessage(this.errors, undefined));
              this.#submitting = false;
              return;
            }

            if (r.result.type === 'success' && data.success) {
              this.data = data.data;
              this.#success = data.success;

              await invalidateAll();
              if (data.success.isRedirect === true) {
                // eslint-disable-next-line svelte/no-navigation-without-resolve
                await goto(data.success.location);
              }

              msg.success(data.success.message);
              this.#submitting = false;
              return;
            }
            msg.clear();
            this.#submitting = false;
            await r.update();
          };
        };
      }
    );
  }

  get formId(): string {
    return this.#formId;
  }

  get touched(): FormTouched<Schema> {
    return this.#touched;
  }

  get errors(): FormErrors<Schema> {
    return this.#errors;
  }

  get shownErrors(): FormErrors<Schema> {
    return this.#shownErrors;
  }

  get valid(): boolean {
    return this.#valid;
  }

  get submitting(): boolean {
    return this.#submitting;
  }

  get success(): FormSuccess<Success> | undefined {
    return this.#success;
  }

  get attributes(): HTMLFormAttributes {
    return {
      id: this.#formId,
      method: 'post',
      oninput: (event: Event) => {
        const form = event.currentTarget as HTMLFormElement;
        const parsed = parseFormData(this.schema, new FormData(form));
        Object.assign(this.data as object, parsed);
        const name = (event.target as HTMLInputElement).name as FormPaths<z.infer<Schema>>;
        if (name && name in this.#externalErrors) {
          const updated = { ...this.#externalErrors };
          delete updated[name];
          this.#externalErrors = updated;
        }
      },
      [this.#enhanceAttachmentKey]: this.#enhancedSubmit
    };
  }

  field(path: FormPaths<z.infer<Schema>>): FormField<Schema, Success> {
    const field = this.#fields[path];
    if (!field) {
      throw new Error(`ExtendedFormHandler: no schema field at path "${path}"`);
    }
    return field;
  }

  touchAll() {
    this.#touched = this.#fieldDefs.reduce((acc, def) => {
      return { ...acc, [def.path]: true };
    }, {} as FormTouched<Schema>);
  }
  untouchAll() {
    this.#touched = {};
  }
  touch(path: FormPaths<z.infer<Schema>>) {
    this.#touched[path] = true;
  }

  untouch(path: FormPaths<z.infer<Schema>>) {
    const touched = { ...this.#touched };
    delete touched[path];
    this.#touched = touched;
  }
}

const getErrorToastMessage = (
  errors: FormErrors<FormSchema>,
  option?: string | ((errors: FormErrors<FormSchema>) => string)
): string => {
  if (typeof option === 'function') return option(errors);
  if (typeof option === 'string' && option.length > 0) return option;
  return `Please correct the error${Object.keys(errors).length > 1 ? 's' : ''}.`;
};

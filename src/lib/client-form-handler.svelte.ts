import { enhance } from '$app/forms';
import { goto, invalidateAll } from '$app/navigation';
import {
  createAttachmentKey,
  fromAction,
  type Attachment
} from 'svelte/attachments';

import type { HTMLFormAttributes, HTMLInputAttributes } from 'svelte/elements';

import {
  getSchemaFieldDefinitions,
  getFormErrors,
  getValueFromPojoAndPath,
  parseFormData
} from './utils.ts';
import type {
  FormSchema,
  FormErrors,
  FormState,
  FormPaths,
  FormSuccess,
  FormTouched,
  FormFieldDef,
  FormFieldCastType,
  InferCastType,
  RadioValue,
  CheckboxGroupValue
} from './types.ts';
import { MessageService } from './message.svelte.ts';
import type { Action } from 'svelte/action';
import type { SubmitFunction } from '@sveltejs/kit';
import type { z } from 'zod';

type TouchOn = 'blur' | 'input' | 'change';

class FormField<
  Schema extends FormSchema,
  Path extends FormPaths<z.infer<Schema>>,
  CastType extends FormFieldCastType,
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

  #base() {
    return {
      name: this.#def.path as string,
      id: [this.#handler.formId, ...this.#def.path.split('.')].join('-'),
      [this.#attachmentKey]: this.#attachmentFn
    };
  }

  #rawValue() {
    return getValueFromPojoAndPath(this.#def.path, this.#handler.data);
  }

  #touchHandler(touchOn: TouchOn) {
    return { [`on${touchOn}`]: () => this.#handler.touch(this.#def.path) };
  }

  text(opts: CastType extends 'string' ? { touchOn: TouchOn } : never) {
    const o = opts as { touchOn: TouchOn };
    return {
      ...this.#base(),
      value: (this.#rawValue() ?? '') as string,
      ...this.#touchHandler(o.touchOn)
    };
  }

  textarea(opts: CastType extends 'string' ? { touchOn: TouchOn } : never) {
    const o = opts as { touchOn: TouchOn };
    return {
      ...this.#base(),
      value: (this.#rawValue() ?? '') as string,
      ...this.#touchHandler(o.touchOn)
    };
  }

  radio(
    value: CastType extends 'string' ? RadioValue<Schema, Path> : never,
    opts: { touchOn: 'change' }
  ) {
    const v = value as string;
    const path = this.#def.path as string;
    return {
      name: path,
      id: [this.#handler.formId, ...path.split('.'), v].join('-'),
      value: v,
      checked: this.#rawValue() === v,
      ...this.#touchHandler(opts.touchOn),
      [this.#attachmentKey]: this.#attachmentFn
    };
  }

  number(
    opts: CastType extends 'number' | 'bigint' ? { touchOn: TouchOn } : never
  ) {
    const o = opts as { touchOn: TouchOn };
    return {
      ...this.#base(),
      value: (this.#rawValue() ?? '') as string,
      ...this.#touchHandler(o.touchOn)
    };
  }

  date(opts: CastType extends 'date' ? { touchOn: TouchOn } : never) {
    const o = opts as { touchOn: TouchOn };
    return {
      ...this.#base(),
      value: (this.#rawValue() ?? '') as string,
      ...this.#touchHandler(o.touchOn)
    };
  }

  checkbox(opts: CastType extends 'boolean' ? { touchOn: 'change' } : never) {
    const o = opts as { touchOn: 'change' };
    return {
      ...this.#base(),
      checked: this.#rawValue() === 'true',
      ...this.#touchHandler(o.touchOn)
    };
  }

  file() {
    return this.#base();
  }

  select(opts: CastType extends 'string[]' ? { touchOn: 'change' } : never) {
    const o = opts as { touchOn: 'change' };
    return { ...this.#base(), ...this.#touchHandler(o.touchOn) };
  }

  checkboxGroup(
    value: CastType extends 'string[]'
      ? CheckboxGroupValue<Schema, Path>
      : never,
    opts: { touchOn: 'change' }
  ) {
    const v = value as string;
    const path = this.#def.path as string;
    const raw = this.#rawValue();
    const checked = Array.isArray(raw) ? (raw as string[]).includes(v) : false;
    return {
      name: path,
      id: [this.#handler.formId, ...path.split('.'), v].join('-'),
      value: v,
      checked,
      ...this.#touchHandler(opts.touchOn),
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
  #formData: FormData;
  #data: z.infer<Schema>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  #fields: Record<
    FormPaths<z.infer<Schema>>,
    FormField<Schema, any, any, Success>
  >;
  #touched: FormTouched<Schema>;
  #externalErrors: FormErrors<Schema>;
  #computedErrors: FormErrors<Schema>;
  #errors: FormErrors<Schema>;
  #shownErrors: FormErrors<Schema>;
  #valid: boolean;
  #submitting: boolean;
  #success: FormSuccess<Success> | undefined;

  constructor(
    public readonly schema: Schema,
    initialState: FormState<Schema, Success>
  ) {
    this.#formId = `skf-${Math.random().toString(36).substring(2, 15)}`;
    this.#enhanceAttachmentKey = createAttachmentKey();
    this.#fieldDefs = getSchemaFieldDefinitions(schema);

    // initial FormData...
    const initialFormData = new FormData();
    for (const def of this.#fieldDefs) {
      const value = getValueFromPojoAndPath(def.path, initialState.data);
      if (value) {
        if (def.castType === 'bigint') {
          initialFormData.set(def.path, value.toString());
        } else if (def.castType === 'boolean') {
          initialFormData.set(def.path, 'on');
        } else if (def.castType === 'number') {
          initialFormData.set(def.path, value.toString());
        } else if (def.castType === 'string') {
          initialFormData.set(def.path, value.toString());
        } else if (def.castType === 'file' && value instanceof Blob) {
          initialFormData.set(def.path, value);
        } else if (def.castType === 'string[]' && Array.isArray(value)) {
          for (const element of value) {
            if (typeof element === 'string') {
              initialFormData.append(def.path, element);
            }
          }
        } else if (def.castType === 'file[]' && Array.isArray(value)) {
          for (const element of value) {
            if (element instanceof Blob) {
              initialFormData.append(def.path, element);
            }
          }
        }
      }
    }
    this.#formData = $state(initialFormData);
    this.#data = $derived(
      parseFormData(this.schema, this.#formData)
    ) as z.infer<Schema>;

    // initialize #touched...
    this.#touched = $state(
      Object.keys(initialState.errors).reduce((acc, key) => {
        return { ...acc, [key]: true };
      }, {} as FormTouched<Schema>)
    );

    this.#externalErrors = $state(initialState.errors);
    this.#computedErrors = $derived(getFormErrors(this.schema, this.#data));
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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      {} as Record<
        FormPaths<z.infer<Schema>>,
        FormField<Schema, any, any, Success>
      >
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

  get formData(): FormData {
    return this.#formData;
  }
  get data(): z.infer<Schema> {
    return this.#data;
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
        this.#formData = new FormData(form);
        const name = (event.target as HTMLInputElement).name as FormPaths<
          z.infer<Schema>
        >;
        if (name && name in this.#externalErrors) {
          const updated = { ...this.#externalErrors };
          delete updated[name];
          this.#externalErrors = updated;
        }
      },
      [this.#enhanceAttachmentKey]: this.#enhancedSubmit
    };
  }

  field<P extends FormPaths<z.infer<Schema>>>(
    path: P
  ): FormField<Schema, P, InferCastType<Schema, P>, Success> {
    const field = this.#fields[path];
    if (!field) {
      throw new Error(`ExtendedFormHandler: no schema field at path "${path}"`);
    }
    return field as FormField<Schema, P, InferCastType<Schema, P>, Success>;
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

abstract class Field<
  Schema extends FormSchema,
  Type extends FormFieldCastType
> {
  #def: FormFieldDef<Schema, Type>;
  #handler: ClientFormHandler<Schema>;
  #attachmentKey: symbol;
  #attachmentFn: Attachment;
  #touchOn: TouchOn;

  constructor(
    def: FormFieldDef<Schema, Type>,
    handler: ClientFormHandler<Schema>
  ) {
    this.#def = def;
    this.#handler = handler;
    this.#touchOn = $state('change');
    this.#attachmentKey = createAttachmentKey();
    this.#attachmentFn = (element: Element) => {
      const touchFn = () => this.#handler.touch(this.#def.path);
      element.addEventListener(this.#touchOn, touchFn);
      if (this.shownError) {
        element.setAttribute('aria-invalid', 'true');
      } else {
        element.removeAttribute('aria-invalid');
      }
      return () => {
        element.removeEventListener(this.#touchOn, touchFn);
      };
    };
  }

  get castType(): Type {
    return this.#def.castType;
  }

  get name(): string {
    return this.#def.path;
  }

  get id(): string {
    return [this.#handler.formId, this.#def.path.split('.')].join('-');
  }

  get shownError(): string | undefined {
    return this.#handler.shownErrors[this.#def.path];
  }

  protected get handler():  ClientFormHandler<Schema> {
    return this.#handler;
  }

  protected get baseAttributes() {
    return {
      id: this.id,
      name: this.name,
      [this.#attachmentKey]: this.#attachmentFn
    };
  }
  protected get def(): FormFieldDef<Schema, Type> {
    return this.#def;
  }

  protected set touchOn(t: TouchOn){
    this.#touchOn = t;
  }
}

class StringField<Schema extends FormSchema> extends Field<Schema, 'string'> {
   constructor(
    def: FormFieldDef<Schema, 'string'>,
    handler: ClientFormHandler<Schema>
  ) {
    super(def, handler);
    this.touchOn = 'blur';
  }

  
}


class BooleanField<Schema extends FormSchema> extends Field<Schema, 'boolean'> {
 
  constructor(
    def: FormFieldDef<Schema, 'boolean'>,
    handler: ClientFormHandler<Schema>
  ) {
    super(def, handler);
    this.touchOn = 'change';
  }

  attributes<As extends 'checkbox' | 'hidden' = 'checkbox'>(opts?: {
    as?: As;
    touchOn?: TouchOn;
  }) {
    this.touchOn = opts?.touchOn || 'change';
    const checked = this.handler.formData.get(this.def.path) === 'on';
    const attrs: HTMLInputAttributes = this.baseAttributes;
    if (attrs.type === 'checkbox') {
      attrs.checked = checked;
    }
    if (attrs.type === 'hidden') {
      attrs.value = checked ? 'on' : '';
    }
    return attrs;
  }
}

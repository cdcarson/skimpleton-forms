import { z } from 'zod';

export type Primitive = string | number | boolean | bigint | File;

export type FlatObject = { [key: string]: Primitive };

export type FormShape = {
  [key: string]: Primitive | Primitive[] | FlatObject | undefined | null;
};

type Defined<T> = Exclude<T, undefined | null>;

export type FormPaths<T extends FormShape> = {
  [K in keyof T & string]: Defined<T[K]> extends Primitive[]
    ? K
    : Defined<T[K]> extends FlatObject
      ? `${K}.${keyof Defined<T[K]> & string}`
      : K;
}[keyof T & string];

type FormValue = Primitive | Primitive[] | FlatObject;

export type FormSchema = z.ZodObject<{
  [key: string]: z.ZodType<FormValue>;
}>;

export type FormErrors<S extends FormSchema> = {
  [K in FormPaths<z.infer<S>>]?: string;
};

export type FormTouched<S extends FormSchema> = {
  [K in FormPaths<z.infer<S>>]?: true;
};

export type FormState<
  Schema extends FormSchema,
  Success extends Record<string, unknown> | undefined = undefined
> = {
  data: z.infer<Schema>;
  errors: FormErrors<Schema>;
  success?: FormSuccess<Success>;
};

export type FormSuccess<
  Success extends Record<string, unknown> | undefined = undefined
> =
  | { isRedirect: true; message: string; location: string }
  | (Success extends undefined
      ? { isRedirect: false; message: string }
      : { isRedirect: false; message: string } & Success);

export type FormFieldCastType =
  | 'string'
  | 'number'
  | 'bigint'
  | 'file'
  | 'boolean'
  | 'string[]'
  | 'file[]';

export type FormFieldDef<Schema extends FormSchema = FormSchema, Type extends FormFieldCastType = FormFieldCastType> = {
  path: FormPaths<z.infer<Schema>>;
  castType: Type;
};

// Traverse a dot-notation path on a type
export type ValueAtPath<T, P extends string> = P extends `${infer K}.${infer Rest}`
  ? K extends keyof T
    ? ValueAtPath<T[K], Rest>
    : never
  : P extends keyof T
    ? T[P]
    : never;

// Map a schema path's inferred type → FormFieldCastType
// Order matters: boolean before string, File[] before string[] before File
export type InferCastType<Schema extends FormSchema, Path extends string> =
  Defined<ValueAtPath<z.infer<Schema>, Path>> extends boolean
    ? 'boolean'
    : Defined<ValueAtPath<z.infer<Schema>, Path>> extends number
      ? 'number'
      : Defined<ValueAtPath<z.infer<Schema>, Path>> extends bigint
        ? 'bigint'
        : Defined<ValueAtPath<z.infer<Schema>, Path>> extends Date
          ? 'date'
          : Defined<ValueAtPath<z.infer<Schema>, Path>> extends File[]
            ? 'file[]'
            : Defined<ValueAtPath<z.infer<Schema>, Path>> extends string[]
              ? 'string[]'
              : Defined<ValueAtPath<z.infer<Schema>, Path>> extends File
                ? 'file'
                : Defined<ValueAtPath<z.infer<Schema>, Path>> extends string
                  ? 'string'
                  : never;

// Value type for radio — enum literal union or plain string
export type RadioValue<Schema extends FormSchema, Path extends string> =
  Defined<ValueAtPath<z.infer<Schema>, Path>> extends string
    ? Defined<ValueAtPath<z.infer<Schema>, Path>>
    : string;

// Element type for checkboxGroup — enum[] literal union or plain string
export type CheckboxGroupValue<Schema extends FormSchema, Path extends string> =
  Defined<ValueAtPath<z.infer<Schema>, Path>> extends (infer E)[]
    ? E extends string
      ? E
      : string
    : string;

export type TouchEvent = 'change' | 'blur' | 'input';


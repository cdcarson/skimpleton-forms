import { z } from 'zod';

export type Primitive = string | number | boolean | bigint | Date | File;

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

export type FormFieldDef<Schema extends FormSchema = FormSchema> = {
  path: FormPaths<z.infer<Schema>>;
  castType: 'string' | 'number' | 'bigint' | 'file' | 'boolean' | 'date' | 'string[]' | 'file[]';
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

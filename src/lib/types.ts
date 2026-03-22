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
  [key: string]: z.ZodType<FormValue | undefined | null>;
}>;

export type FormErrors<S extends FormSchema> = {
  [K in FormPaths<z.infer<S>>]?: string;
};

type LoosenValues<T extends FlatObject> = {
  [K in keyof T]: T[K] | undefined;
};

export type FormInput<Schema extends FormSchema> = {
  [K in keyof z.infer<Schema>]: z.infer<Schema>[K] extends File[]
    ? FileList | undefined
    : z.infer<Schema>[K] extends FlatObject
      ? LoosenValues<z.infer<Schema>[K]>
      : z.infer<Schema>[K] | undefined;
};

export type FormState<
  Schema extends FormSchema,
  Success extends Record<string, unknown> | undefined = undefined
> = {
  data: FormInput<Schema>;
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

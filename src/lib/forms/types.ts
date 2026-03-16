import { z } from 'zod';

type Primitive = string | number | boolean | bigint | Date | File;

type ZodScalar = z.ZodType<Primitive>;

type FlatShape = {
  [key: string]: ZodScalar;
};

type DepthLimitedShape = {
  [key: string]: ZodScalar | z.ZodArray<ZodScalar> | z.ZodObject<FlatShape>;
};

export type FormSchema = z.ZodObject<DepthLimitedShape>;

type ShapeOf<T extends FormSchema> =
  T extends z.ZodObject<infer Shape> ? Shape : never;

type PathForValue<K extends string, V> =
  V extends z.ZodArray<ZodScalar>
    ? [K]
    : V extends z.ZodObject<infer NestedShape extends FlatShape>
      ? [K, keyof NestedShape & string]
      : V extends ZodScalar
        ? [K]
        : never;

export type FormPaths<T extends FormSchema> = {
  [K in keyof ShapeOf<T> & string]: PathForValue<K, ShapeOf<T>[K]>;
}[keyof ShapeOf<T> & string];

const s = z.object({
  address: z.object({
    line1: z.string(),
    line2: z.string(),
    city: z.string(),
    state: z.enum(['NY', 'TX']),
    zip: z.string()
  }),
  tags: z.array(z.string())
}) satisfies FormSchema;
const p: FormPaths<typeof s> = ['tags'];

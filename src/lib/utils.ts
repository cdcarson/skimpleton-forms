import { z, type Schema } from 'zod';
import type { FormSchema, FormErrors, FormInput, FormPaths } from './types.js';

const castScalar = (
  raw: FormDataEntryValue,
  schema: z.core.SomeType
): unknown => {
  if (raw instanceof File) return raw;
  const unwrapped = unwrapZodType(schema);
  if (unwrapped instanceof z.ZodBoolean) return raw.toLowerCase() === 'on';
  if (unwrapped instanceof z.ZodNumber) return Number(raw);
  if (unwrapped instanceof z.ZodBigInt) return BigInt(raw);
  if (unwrapped instanceof z.ZodDate) return new Date(raw);
  return raw;
};

const parseField = (
  fieldSchema: z.core.SomeType,
  formData: FormData,
  name: string
): unknown => {
  const unwrapped = unwrapZodType(fieldSchema);
  if (unwrapped instanceof z.ZodArray) {
    return formData.getAll(name).map((v) => castScalar(v, unwrapped.element));
  }
  if (unwrapped instanceof z.ZodObject) {
    const nested: Record<string, unknown> = {};
    for (const [childKey, childSchema] of Object.entries(unwrapped.shape)) {
      nested[childKey] = parseField(
        childSchema as z.core.SomeType,
        formData,
        `${name}.${childKey}`
      );
    }
    return nested;
  }
  const raw = formData.get(name);
  if (raw !== null) return castScalar(raw, fieldSchema);
  if (unwrapped instanceof z.ZodBoolean) return false;
  return undefined;
};

export const parseFormData = <S extends FormSchema>(
  schema: S,
  formData: FormData
): Partial<z.infer<S>> => {
  const result: Record<string, unknown> = {};
  for (const [key, fieldSchema] of Object.entries(schema.shape)) {
    const value = parseField(fieldSchema, formData, key);
    if (value !== undefined) result[key] = value;
  }
  return result as Partial<z.infer<S>>;
};

export const unwrapZodType = (s: z.core.SomeType): z.core.SomeType => {
  if (s instanceof z.ZodOptional) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodExactOptional) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodNullable) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodDefault) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodPrefault) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodCatch) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodReadonly) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodNonOptional) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodSuccess) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodLazy) return unwrapZodType(s.unwrap());
  if (s instanceof z.ZodPipe) return unwrapZodType(s.out);
  return s;
};

const coerceFileInputs = <S extends FormSchema>(
  schema: S,
  data: Partial<z.infer<S>>
): Partial<z.infer<S>> => {
  if (typeof FileList === 'undefined') return data;
  const result = { ...data } as Record<string, unknown>;
  for (const key of Object.keys(schema.shape)) {
    const value = result[key];
    if (value instanceof FileList) result[key] = Array.from(value);
  }
  return result as Partial<z.infer<S>>;
};

export const getFormErrors = <S extends FormSchema>(
  schema: S,
  data: Partial<z.infer<S>>
): FormErrors<S> => {
  const result = schema.safeParse(coerceFileInputs(schema, data));
  if (result.success) return {} as FormErrors<S>;
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const formPath = issue.path
      .filter((s): s is string => typeof s === 'string')
      .join('.');
    if (formPath && !errors[formPath]) {
      errors[formPath] = issue.message;
    }
  }
  return errors as FormErrors<S>;
};

export const buildDefaultData = <S extends FormSchema>(
  schema: S
): FormInput<S> => {
  const result: Record<string, unknown> = {};
  for (const [key, fieldSchema] of Object.entries(schema.shape)) {
    const unwrapped = unwrapZodType(fieldSchema);
    result[key] = unwrapped instanceof z.ZodObject ? {} : undefined;
  }
  return result as FormInput<S>;
};

export const getSchemaPaths = (s: FormSchema): string[] => {
  const paths: string[] = [];
  for (const [key, fieldSchema] of Object.entries(s.shape)) {
    const unwrapped = unwrapZodType(fieldSchema);
    if (unwrapped instanceof z.ZodObject) {
      for (const childKey of Object.keys(unwrapped.shape)) {
        paths.push(`${key}.${childKey}`);
      }
    } else {
      paths.push(key);
    }
  }
  return paths;
};

export const isFetchRequest = (request: Request): boolean => {
  return (
    request.headers.has('Accept') &&
    (request.headers.get('Accept') || '').startsWith('application/json')
  );
};

/**
 * Clones a FormData object by creating a new instance and copying all entries
 *
 * @param formData - The FormData object to clone
 * @returns A new FormData object with all entries copied from the original
 *
 * @example
 * ```ts
 * const original = new FormData();
 * original.append('name', 'John');
 * original.append('age', '25');
 *
 * const cloned = cloneFormData(original);
 * // cloned contains all the same entries as original
 * ```
 */
export const cloneFormData = (formData: FormData): FormData => {
  const cloned = new FormData();
  formData.forEach((value, key) => {
    cloned.append(key, value);
  });
  return cloned;
};

/**
 * Removes File objects from data, replacing them with undefined
 * This is necessary because File objects cannot be serialized by devalue
 *
 * @param data - The data object to process
 * @returns A new object with File instances replaced by undefined
 *
 * @example
 * ```ts
 * const data = {
 *   name: 'John',
 *   avatar: new File(['content'], 'avatar.jpg'),
 *   age: 25n, // BigInt preserved
 *   created: new Date() // Date preserved
 * };
 *
 * const sanitized = removeFiles(data);
 * // { name: 'John', avatar: undefined, age: 25n, created: Date }
 * ```
 */
export const removeFiles = <T>(data: T): T => {
  // Handle primitives and null/undefined
  if (data === null || data === undefined) {
    return data;
  }

  // Check if it's a File instance
  if (data instanceof File) {
    return undefined as T;
  }

  // Handle Date, BigInt, and other serializable objects
  if (
    data instanceof Date ||
    typeof data === 'bigint' ||
    data instanceof RegExp ||
    data instanceof Map ||
    data instanceof Set
  ) {
    return data;
  }

  // Handle arrays
  if (Array.isArray(data)) {
    return data.map((item) => removeFiles(item)) as T;
  }

  // Handle plain objects
  if (typeof data === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      result[key] = removeFiles(value);
    }
    return result as T;
  }

  // Return primitives (string, number, boolean) as-is
  return data;
};

export type FormFieldDef<Schema extends FormSchema = FormSchema> = {
  path: FormPaths<z.infer<Schema>>;
  castType: 'string' | 'number' | 'bigint' | 'file' | 'boolean' | 'date';
  isArray: boolean;
};

export const getSchemaFieldDefinitions = <Schema extends FormSchema>(
  formSchema: Schema
): FormFieldDef<Schema>[] => {
  const getCastType = (
    unwrapped: z.core.SomeType
  ): FormFieldDef['castType'] => {
    if (unwrapped instanceof z.ZodBoolean) return 'boolean';
    if (unwrapped instanceof z.ZodNumber) return 'number';
    if (unwrapped instanceof z.ZodBigInt) return 'bigint';
    if (unwrapped instanceof z.ZodDate) return 'date';
    if (unwrapped instanceof z.ZodFile) return 'file';
    // string, enum, literals — all serialize as strings
    if (
      unwrapped instanceof z.core.$ZodString ||
      unwrapped instanceof z.ZodEnum ||
      unwrapped instanceof z.ZodLiteral
    )
      return 'string';
    throw new Error(
      `getSchemaFieldDefinitions: unsupported field type ${unwrapped.constructor.name}`
    );
  };

  const parseObject = (
    s: z.ZodObject,
    currentDefs: FormFieldDef[] = [],
    currentPath = ''
  ): FormFieldDef[] => {
    for (const [key, fieldSchema] of Object.entries(s.shape)) {
      const newPath = [currentPath, key]
        .filter((p) => p.trim().length > 0)
        .join('.');
      const unwrapped = unwrapZodType(fieldSchema);

      if (unwrapped instanceof z.ZodObject) {
        // recurse, don't return — siblings still need processing
        parseObject(unwrapped, currentDefs, newPath);
        continue;
      }

      // handle arrays: check element type
      if (unwrapped instanceof z.ZodArray) {
        const elementUnwrapped = unwrapZodType(unwrapped.element);
        currentDefs.push({
          path: newPath,
          castType: getCastType(elementUnwrapped),
          isArray: true
        });
        continue;
      }

      // leaf field
      currentDefs.push({
        path: newPath,
        castType: getCastType(unwrapped),
        isArray: false
      });
    }
    return currentDefs;
  };

  return parseObject(formSchema);
};

export const getValueFromPojoAndPath = <Schema extends FormSchema>(
  schema: Schema,
  path: FormPaths<z.infer<Schema>>,
  pojo: z.infer<Schema>
): string | string[] | File | File[] | undefined => {
  const parts = (path as string).split('.');
  let value: unknown = pojo;
  for (const part of parts) {
    if (value == null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  if (value === undefined || value === null) return undefined;
  if (value instanceof File) return value;
  if (Array.isArray(value)) return value as string[] | File[];
  return String(value);
};

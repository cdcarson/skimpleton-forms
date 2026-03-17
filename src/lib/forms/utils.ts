import { z } from 'zod';
import type { Primitive, FlatObject, FormPaths } from './types.js';

type FormValue = Primitive | Primitive[] | FlatObject;

export type FormSchema = z.ZodObject<{ [key: string]: z.ZodType<FormValue | undefined | null> }>;

export type FormErrors<S extends FormSchema> = { [K in FormPaths<z.infer<S>>]?: string };

const castScalar = (raw: FormDataEntryValue, schema: z.core.SomeType): unknown => {
	if (raw instanceof File) return raw;
	const unwrapped = unwrapZodType(schema);
	if (unwrapped instanceof z.ZodBoolean) return raw.toLowerCase() === 'on';
	if (unwrapped instanceof z.ZodNumber) return Number(raw);
	if (unwrapped instanceof z.ZodBigInt) return BigInt(raw);
	if (unwrapped instanceof z.ZodDate) return new Date(raw);
	return raw;
};

const parseField = (fieldSchema: z.core.SomeType, formData: FormData, name: string): unknown => {
	const unwrapped = unwrapZodType(fieldSchema);
	if (unwrapped instanceof z.ZodArray) {
		return formData.getAll(name).map((v) => castScalar(v, unwrapped.element));
	}
	if (unwrapped instanceof z.ZodObject) {
		const nested: Record<string, unknown> = {};
		for (const [childKey, childSchema] of Object.entries(unwrapped.shape)) {
			nested[childKey] = parseField(childSchema as z.core.SomeType, formData, `${name}.${childKey}`);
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

export const validate = <S extends FormSchema>(
	schema: S,
	data: Partial<z.infer<S>>
): FormErrors<S> => {
	const result = schema.safeParse(data);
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
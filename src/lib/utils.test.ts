import { describe, it, expect } from 'vitest';
import {
  unwrapZodType,
  parseFormData,
  getSchemaPaths,
  getSchemaFieldDefinitions
} from './utils.js';
import z from 'zod';

describe('unwrapZodType', () => {
  it('returns non-wrapper types as-is', () => {
    const s = z.string();
    expect(unwrapZodType(s)).toBe(s);
  });

  it('returns non-wrapper object types as-is', () => {
    const s = z.object({ name: z.string() });
    expect(unwrapZodType(s)).toBe(s);
  });

  it('unwraps optional', () => {
    const inner = z.string();
    expect(unwrapZodType(z.optional(inner))).toBe(inner);
  });

  it('unwraps nullable', () => {
    const inner = z.string();
    expect(unwrapZodType(z.nullable(inner))).toBe(inner);
  });

  it('unwraps default', () => {
    const inner = z.string();
    expect(unwrapZodType(inner.default('hello'))).toBe(inner);
  });

  it('unwraps catch', () => {
    const inner = z.string();
    expect(unwrapZodType(inner.catch('fallback'))).toBe(inner);
  });

  it('unwraps readonly', () => {
    const inner = z.string();
    expect(unwrapZodType(z.readonly(inner))).toBe(inner);
  });

  it('unwraps pipe to the output side', () => {
    const out = z.string().min(1);
    expect(unwrapZodType(z.string().pipe(out))).toBe(out);
  });

  it('unwraps multiple layers', () => {
    const inner = z.string();
    expect(unwrapZodType(z.optional(z.nullable(inner)))).toBe(inner);
  });

  it('unwraps optional wrapping a default', () => {
    const inner = z.string();
    expect(unwrapZodType(inner.default('x').optional())).toBe(inner);
  });
});

describe('parseFormData', () => {
  it('reads a file', () => {
    const schema = z.object({
      file: z.file()
    });
    const file = new File(['hello world'], 'myFile.txt', {
      type: 'text/plain'
    });
    const formData = new FormData();
    formData.set('file', file);
    const parsed = parseFormData(schema, formData);
    expect(parsed.file).toBe(file);
  });
  it('reads an array of files', () => {
    const schema = z.object({
      files: z.array(z.file())
    });
    const file1 = new File(['hello world'], 'myFile.txt', {
      type: 'text/plain'
    });
    const file2 = new File(['hello globe'], 'globe.txt', {
      type: 'text/plain'
    });
    const formData = new FormData();
    formData.append('files', file1);
    formData.append('files', file2);
    const parsed = parseFormData(schema, formData);
    expect(parsed.files).toEqual([file1, file2]);
  });

  it('reads a string', () => {
    const schema = z.object({ name: z.string() });
    const formData = new FormData();
    formData.set('name', 'Alice');
    expect(parseFormData(schema, formData).name).toBe('Alice');
  });

  it('reads a number', () => {
    const schema = z.object({ age: z.number() });
    const formData = new FormData();
    formData.set('age', '42');
    expect(parseFormData(schema, formData).age).toBe(42);
  });

  it('reads a boolean — on', () => {
    const schema = z.object({ active: z.boolean() });
    const formData = new FormData();
    formData.set('active', 'on');
    expect(parseFormData(schema, formData).active).toBe(true);
  });

  it('reads a boolean — off', () => {
    const schema = z.object({ active: z.boolean() });
    const formData = new FormData();
    formData.set('active', 'off');
    expect(parseFormData(schema, formData).active).toBe(false);
  });
  it('reads a boolean — absent (unchecked checkbox)', () => {
    const schema = z.object({ active: z.boolean() });
    const formData = new FormData();
    expect(parseFormData(schema, formData).active).toBe(false);
  });

  it('reads a boolean — absent (unchecked checkbox)', () => {
    const schema = z.object({ address: z.object({ active: z.boolean() }) });
    const formData = new FormData();
    expect(parseFormData(schema, formData).address?.active).toBe(false);
  });

  it('reads a bigint', () => {
    const schema = z.object({ big: z.bigint() });
    const formData = new FormData();
    formData.set('big', '9007199254740993');
    expect(parseFormData(schema, formData).big).toBe(9007199254740993n);
  });

  it('reads a date', () => {
    const schema = z.object({ dob: z.date() });
    const formData = new FormData();
    formData.set('dob', '1990-06-15');
    expect(parseFormData(schema, formData).dob).toEqual(new Date('1990-06-15'));
  });

  it('reads an array of strings', () => {
    const schema = z.object({ tags: z.array(z.string()) });
    const formData = new FormData();
    formData.append('tags', 'foo');
    formData.append('tags', 'bar');
    expect(parseFormData(schema, formData).tags).toEqual(['foo', 'bar']);
  });

  it('reads an array of numbers', () => {
    const schema = z.object({ scores: z.array(z.number()) });
    const formData = new FormData();
    formData.append('scores', '1');
    formData.append('scores', '2');
    formData.append('scores', '3');
    expect(parseFormData(schema, formData).scores).toEqual([1, 2, 3]);
  });

  it('reads a nested object', () => {
    const schema = z.object({
      address: z.object({ city: z.string(), zip: z.string() })
    });
    const formData = new FormData();
    formData.set('address.city', 'Austin');
    formData.set('address.zip', '78701');
    const parsed = parseFormData(schema, formData);
    expect(parsed.address).toEqual({ city: 'Austin', zip: '78701' });
  });

  it('returns undefined for missing scalar fields', () => {
    const schema = z.object({ name: z.string() });
    const formData = new FormData();
    expect(parseFormData(schema, formData).name).toBeUndefined();
  });

  it('unwraps optional before casting', () => {
    const schema = z.object({ age: z.number().optional() });
    const formData = new FormData();
    formData.set('age', '7');
    expect(parseFormData(schema, formData).age).toBe(7);
  });
  it('reads an enum', () => {
    const schema = z.object({
      state: z.enum(['TX', 'AK'])
    });
    const formData = new FormData();
    formData.set('state', 'TX');
    expect(parseFormData(schema, formData).state).toBe('TX');
  });
  it('reads a complex pipe', () => {
    const emailSchema = z
      .string()
      .trim()
      .min(1, { message: 'Required.' })
      .pipe(z.email({ message: 'Invalid email.' }));
    const schema = z.object({
      email: emailSchema
    });
    const formData = new FormData();
    formData.set('email', 'you@foo.com');
    expect(parseFormData(schema, formData).email).toBe('you@foo.com');
  });
});

describe('getSchemaPaths', () => {
  it('returns scalar keys', () => {
    const schema = z.object({ name: z.string(), age: z.number() });
    expect(getSchemaPaths(schema)).toEqual(['name', 'age']);
  });

  it('returns array keys without index', () => {
    const schema = z.object({ tags: z.array(z.string()) });
    expect(getSchemaPaths(schema)).toEqual(['tags']);
  });

  it('expands nested object keys with dot notation', () => {
    const schema = z.object({
      address: z.object({ city: z.string(), zip: z.string() })
    });
    expect(getSchemaPaths(schema)).toEqual(['address.city', 'address.zip']);
  });

  it('handles a mix of scalars, arrays, and nested objects', () => {
    const schema = z.object({
      name: z.string(),
      tags: z.array(z.string()),
      address: z.object({ city: z.string(), zip: z.string() })
    });
    expect(getSchemaPaths(schema)).toEqual([
      'name',
      'tags',
      'address.city',
      'address.zip'
    ]);
  });

  it('unwraps optional before checking for nested object', () => {
    const schema = z.object({
      address: z.object({ city: z.string() }).optional()
    });
    expect(getSchemaPaths(schema)).toEqual(['address.city']);
  });
});

describe('getSchemaFieldDefinitions', () => {
  it('works with a plain object', () => {
    const schema = z.object({
      name: z.string(),
      email: z.email(),
      faveColor: z.enum(['red', 'blue']),
      age: z.int().positive().optional(),
      bigNum: z.bigint()
    });
    const parsed = getSchemaFieldDefinitions(schema);
    expect(parsed).toHaveLength(5);
    expect(parsed).toContainEqual({
      path: 'name',
      castType: 'string',
      isArray: false
    });
  });
  it('works with an object with superRefine', () => {
    const schema = z
      .object({
        name: z.string(),
        email: z.email(),
        faveColor: z.enum(['red', 'blue']),
        age: z.int().positive().optional(),
        bigNum: z.bigint()
      })
      .superRefine((data, ctx) => {
        if (data.age && data.age > 999) {
          ctx.addIssue({ path: ['age'], message: 'Too old', code: 'custom' });
        }
      });
    const parsed = getSchemaFieldDefinitions(schema);
    expect(parsed).toHaveLength(5);
    expect(parsed).toContainEqual({
      path: 'name',
      castType: 'string',
      isArray: false
    });
  });
  it('works for nested objects', () => {
    const schema = z.object({
      name: z.object({
        first: z.string(),
        last: z.string()
      })
    });
    const parsed = getSchemaFieldDefinitions(schema);
    expect(parsed).toHaveLength(2);
    expect(parsed).toContainEqual({
      path: 'name.first',
      castType: 'string',
      isArray: false
    });
    expect(parsed).toContainEqual({
      path: 'name.last',
      castType: 'string',
      isArray: false
    });
  });
  it('works for deeper nested objects', () => {
    const schema = z.object({
      parents: z.object({
        mother: z.object({
          name: z.object({
            first: z.string(),
            last: z.string()
          }),
          age: z.int()
        })
      })
    });
    const parsed = getSchemaFieldDefinitions(schema);
    expect(parsed).toHaveLength(3);
    expect(parsed).toContainEqual({
      path: 'parents.mother.name.first',
      castType: 'string',
      isArray: false
    });
    
  });

  it('works for array of files', () => {
    const schema = z.object({
      files: z.array(z.file())
    });
    const parsed = getSchemaFieldDefinitions(schema);
    expect(parsed).toHaveLength(1);
    expect(parsed).toContainEqual({
      path: 'files',
      castType: 'file',
      isArray: true
    });
    
  });
  it('works for file', () => {
    const schema = z.object({
      file: z.file()
    });
    const parsed = getSchemaFieldDefinitions(schema);
    expect(parsed).toHaveLength(1);
    expect(parsed).toContainEqual({
      path: 'file',
      castType: 'file',
      isArray: false
    });
    
  });
});

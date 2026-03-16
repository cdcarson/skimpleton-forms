import type { FormSchema, FormPaths } from './types.js';

export const getFormControlName = <S extends FormSchema>(
  tuple: FormPaths<S>
): string => {
  return tuple.join('.');
};

export const getFormControlId = <S extends FormSchema>(
  prefix: string,
  tuple: FormPaths<S>
): string => {
  return [prefix, ...tuple].join('-');
};

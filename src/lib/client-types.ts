import type { Attachment } from 'svelte/attachments';
import type { FormFieldCastType } from './types.ts';
import type { HTMLInputTypeAttribute } from 'svelte/elements';

export type ClientField<CastType extends FormFieldCastType> = {
  castType: Readonly<CastType>;
  name: Readonly<string>;
  id: Readonly<string>;
};
type StringInputType =
  | 'text'
  | 'date'
  | 'hidden'
  | 'color'
  | 'datetime-local'
  | 'email'
  | 'month'
  | 'password'
  | 'tel'
  | 'time'
  | 'url'
  | 'week';

type StringFieldAs = StringInputType | 'textarea';

type StringFieldAttributes<As extends StringFieldAs> = {
  name: string;
  id: string;
  value: string;
  [k: symbol]: Attachment;
} & (As extends StringInputType ? { type: As } : { value: string });

export type ClientStringField = ClientField<'string'> & {
  attributes: <As extends StringFieldAs>(
    as: StringFieldAs
  ) => StringFieldAttributes<As>;
};

export type ClientStringArrayField = ClientField<'string[]'> & {
    checkboxAttributes: (value: string) => {

    }
}

type NumberInputType = 'number' | 'hidden';
type NumberFieldAttributes<As extends NumberInputType> = {
  type: As;
  name: string;
  id: string;
  value: string;
  [k: symbol]: Attachment;
};

export type ClientNumberField = ClientField<'number'> & {
  attributes: <As extends NumberInputType>(
    as: NumberInputType
  ) => NumberFieldAttributes<As>;
};

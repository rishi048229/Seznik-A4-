import { type ComponentProps, useState } from 'react';
import { TextInput } from 'react-native';

import { FormField, type FormFieldProps } from './form-field';

function parse(text: string) {
  const value = Number.parseFloat(text);
  return Number.isFinite(value) ? value : 0;
}

/** Digits and one decimal point. */
function clean(text: string) {
  const digits = text.replace(/[^\d.]/g, '');
  const dot = digits.indexOf('.');
  return dot < 0 ? digits : digits.slice(0, dot + 1) + digits.slice(dot + 1).replace(/\./g, '');
}

/**
 * The text of a number box. The form keeps a number, but the box must keep what was typed: fed back from the
 * number, "12." turns into "12" and "0.0" into nothing, so a decimal could never be entered. The text is only
 * replaced when the number changes from outside (a product was picked, a row moved).
 */
function useNumberText(value: number, onChange: (value: number) => void, max: number) {
  const [text, setText] = useState(value ? String(value) : '');
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (parse(text) !== value) setText(value ? String(value) : '');
  }
  return {
    text,
    onChangeText: (typed: string) => {
      const next = clean(typed);
      const number = Math.min(max, parse(next));
      setText(number === parse(next) ? next : String(number));
      onChange(number);
    },
  };
}

type NumberProps = { value: number; onChange: (value: number) => void; max?: number };

/** A bare number box (bill lines, tables). */
export function NumberInput({ value, onChange, max = Number.MAX_SAFE_INTEGER, ...rest }: NumberProps & Omit<ComponentProps<typeof TextInput>, 'value' | 'onChange' | 'onChangeText'>) {
  const box = useNumberText(value, onChange, max);
  return <TextInput keyboardType="decimal-pad" {...rest} value={box.text} onChangeText={box.onChangeText} />;
}

/** FormField for a value kept as a number. */
export function NumberField({ value, onChange, max = Number.MAX_SAFE_INTEGER, kind = 'decimal', ...rest }: NumberProps & Omit<FormFieldProps, 'value' | 'onChange' | 'onChangeText'>) {
  const box = useNumberText(value, onChange, max);
  return <FormField {...rest} kind={kind} value={box.text} onChangeText={box.onChangeText} />;
}

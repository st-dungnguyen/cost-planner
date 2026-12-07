import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Text, TextInput, Tooltip, type TextInputProps } from '@mantine/core';
import { formatNumber, parseMoney } from '../lib/money';

interface Props extends Omit<TextInputProps, 'value' | 'onChange' | 'defaultValue' | 'styles'> {
  value: number;
  onChange: (v: number) => void;
  /** Show a ₫ sign inside the field */
  currency?: boolean;
  /** Extra styles for the <input> (it is always right-aligned with tabular digits) */
  inputStyle?: CSSProperties;
}

const show = (v: number) => (v ? formatNumber(v) : '');

/**
 * Number/money field that accepts Vietnamese shortcuts (500k, 5tr, 1,2 tỷ), shows grouped
 * digits, previews the parsed amount while typing, and commits on blur or Enter (Esc cancels).
 */
export function MoneyInput({ value, onChange, currency, placeholder = '0', rightSection, inputStyle, title, ...rest }: Props) {
  const [text, setText] = useState(show(value));
  const [editing, setEditing] = useState(false);
  const [bad, setBad] = useState(false);
  const cancelled = useRef(false);

  useEffect(() => {
    if (!editing) setText(show(value));
  }, [value, editing]);

  const commit = () => {
    setEditing(false);
    if (cancelled.current) {
      cancelled.current = false;
      setText(show(value));
      return;
    }
    const parsed = parseMoney(text);
    if (parsed === null) {
      setBad(true);
      window.setTimeout(() => setBad(false), 1500);
      setText(show(value));
      return;
    }
    if (parsed !== value) onChange(parsed);
    setText(show(parsed));
  };

  const preview = editing && /\p{L}/u.test(text) ? parseMoney(text) : null;

  return (
    <Tooltip label={`= ${formatNumber(preview ?? 0)} ₫`} opened={preview != null} position="bottom-end" withArrow>
      <TextInput
        {...rest}
        value={text}
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        title={title ?? 'Có thể gõ tắt: 500k, 5tr, 1,2 tỷ'}
        error={bad || rest.error}
        rightSection={
          rightSection ??
          (currency ? (
            <Text span size="xs" c="dimmed">
              ₫
            </Text>
          ) : undefined)
        }
        styles={{ input: { textAlign: 'right', fontVariantNumeric: 'tabular-nums', ...inputStyle } }}
        onFocus={(e) => {
          setEditing(true);
          e.currentTarget.select();
        }}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            cancelled.current = true;
            e.currentTarget.blur();
          }
        }}
      />
    </Tooltip>
  );
}

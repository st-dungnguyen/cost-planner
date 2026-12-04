import { useEffect, useRef, useState } from 'react';
import { formatNumber, parseMoney } from '../lib/money';

interface Props {
  value: number;
  onChange: (v: number) => void;
  ariaLabel: string;
  placeholder?: string;
  /** Show a ₫ suffix inside the field */
  suffix?: boolean;
  className?: string;
}

const show = (v: number) => (v ? formatNumber(v) : '');

/**
 * Number/money input that accepts shortcuts (500k, 5tr, 1,2 tỷ),
 * shows grouped digits, and commits on blur or Enter (Esc cancels).
 */
export function NumberField({ value, onChange, ariaLabel, placeholder = '0', suffix, className = '' }: Props) {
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
    <span className={`num${suffix ? ' has-suffix' : ''}${bad ? ' bad' : ''} ${className}`}>
      <input
        type="text"
        inputMode="decimal"
        value={text}
        placeholder={placeholder}
        aria-label={ariaLabel}
        title="Có thể gõ tắt: 500k, 5tr, 1,2 tỷ"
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
      {suffix && <span className="num-suffix">₫</span>}
      {preview != null && <span className="num-preview">= {formatNumber(preview)}</span>}
    </span>
  );
}

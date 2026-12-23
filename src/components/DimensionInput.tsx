import { useEffect, useState } from 'react';
import type { FractionPrecision, UnitSystem } from '../types';
import { formatDimension, parseDimension } from '../utils/units';

interface DimensionInputProps {
  value: number; // inches
  unit: UnitSystem;
  precision: FractionPrecision;
  min?: number;
  allowZero?: boolean;
  onChange: (inches: number) => void;
  ariaLabel: string;
  className?: string;
  placeholder?: string;
}

export function DimensionInput({
  value,
  unit,
  precision,
  min = 0.0625,
  allowZero = false,
  onChange,
  ariaLabel,
  className = '',
  placeholder,
}: DimensionInputProps) {
  const formatted = formatDimension(value, unit, precision, {
    omitUnit: true,
    mmDecimals: value > 0 && value < 0.5 ? 1 : 0,
  });

  const [draft, setDraft] = useState(formatted);
  const [focused, setFocused] = useState(false);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatted);
      setInvalid(false);
    }
  }, [formatted, focused]);

  const commit = (raw: string) => {
    const parsed = parseDimension(raw, unit);
    if (parsed === null || (!allowZero && parsed < min) || (allowZero && parsed < 0)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onChange(parsed);
  };

  return (
    <input
      type="text"
      inputMode="text"
      value={draft}
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      placeholder={placeholder}
      title={unit === 'in' ? 'Accepts fractions (23 3/4, 23-3/4, 1/8), feet (2\'), decimals, or mm' : 'Millimeters (or e.g. 24in, 1/8")'}
      onFocus={(e) => {
        setFocused(true);
        e.target.select();
      }}
      onChange={(e) => {
        setDraft(e.target.value);
        if (invalid) setInvalid(false);
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseDimension(draft, unit);
        if (parsed === null || (!allowZero && parsed < min) || (allowZero && parsed < 0)) {
          setDraft(formatted);
          setInvalid(false);
          return;
        }
        setInvalid(false);
        onChange(parsed);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit(draft);
          (e.target as HTMLInputElement).blur();
        } else if (e.key === 'Escape') {
          setDraft(formatted);
          setInvalid(false);
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={`cad-input font-mono-num ${invalid ? 'cad-input-error' : ''} ${className}`}
    />
  );
}

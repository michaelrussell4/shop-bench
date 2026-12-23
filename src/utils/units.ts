import type { FractionPrecision, UnitSystem } from '../types';

export const MM_PER_INCH = 25.4;

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function parseNumberOrFraction(token: string): number | null {
  const cleaned = token.trim();
  if (!cleaned) return null;

  // Mixed number: "23 3/4" or "23-3/4"
  const mixedMatch = cleaned.match(/^(\d+(?:\.\d+)?)\s*[\s-]\s*(\d+)\s*\/\s*(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den === 0 || !Number.isFinite(whole) || !Number.isFinite(num) || !Number.isFinite(den)) {
      return null;
    }
    return whole + num / den;
  }

  // Pure fraction: "3/4" or "1/8"
  const fracMatch = cleaned.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den === 0 || !Number.isFinite(num) || !Number.isFinite(den)) {
      return null;
    }
    return num / den;
  }

  // Plain decimal / integer: "23.75", ".5", "24"
  if (/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(cleaned)) {
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : null;
  }

  return null;
}

/**
 * Parses a dimension string or number into inches.
 * Supports:
 *  - "23 3/4", "23-3/4", "23 3/4\"", "1/8", "23.75", "2'", "2' 6 1/2\"", "2'-6\""
 *  - Explicit metric suffixes: "300mm", "30cm", "1.2m"
 *  - When `defaultUnit === 'mm'` and no suffix is given, interprets value as mm.
 */
export function parseDimension(input: string | number, defaultUnit: UnitSystem = 'in'): number | null {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input < 0) return null;
    return defaultUnit === 'mm' ? input / MM_PER_INCH : input;
  }

  let s = input.trim();
  if (!s) return null;

  // Normalize typographic quotes and dashes
  s = s
    .replace(/[”″]/g, '"')
    .replace(/[’′]/g, "'")
    .replace(/[–—]/g, '-')
    .toLowerCase();

  // Reject negative inputs
  if (s.startsWith('-')) return null;

  // Explicit metric suffixes
  const mmMatch = s.match(/^(\d+(?:\.\d+)?|\.\d+)\s*mm$/);
  if (mmMatch) {
    return Number(mmMatch[1]) / MM_PER_INCH;
  }
  const cmMatch = s.match(/^(\d+(?:\.\d+)?|\.\d+)\s*cm$/);
  if (cmMatch) {
    return (Number(cmMatch[1]) * 10) / MM_PER_INCH;
  }
  const mMatch = s.match(/^(\d+(?:\.\d+)?|\.\d+)\s*m$/);
  if (mMatch) {
    return (Number(mMatch[1]) * 1000) / MM_PER_INCH;
  }

  // Feet and optional inches: e.g. "2'", "2' 6\"", "2'-6 1/2\"", "2ft 3in"
  const feetInchesMatch = s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft\.?)\s*(?:-?\s*(.+?))?\s*(?:"|in\.?)?$/);
  if (feetInchesMatch) {
    const feet = Number(feetInchesMatch[1]);
    if (!Number.isFinite(feet)) return null;
    const inchPartRaw = (feetInchesMatch[2] ?? '').trim();
    if (!inchPartRaw) return feet * 12;
    const inches = parseNumberOrFraction(inchPartRaw);
    if (inches === null) return null;
    return feet * 12 + inches;
  }

  // Explicit inches suffix
  const inchExplicit = s.match(/^(.+?)\s*(?:"|in\.?)$/);
  if (inchExplicit) {
    return parseNumberOrFraction(inchExplicit[1]);
  }

  // No explicit unit: follow defaultUnit
  if (defaultUnit === 'mm') {
    if (/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)) {
      const val = Number(s);
      return Number.isFinite(val) ? val / MM_PER_INCH : null;
    }
    // Still allow someone in mm mode to type a fraction like 1/8
    return parseNumberOrFraction(s);
  }

  return parseNumberOrFraction(s);
}

/**
 * Formats an inch measurement as a crisp fractional inch string (e.g. `23 3/4"`)
 * or millimeters (`603 mm`).
 */
export function formatDimension(
  inches: number,
  unit: UnitSystem = 'in',
  precision: FractionPrecision = 16,
  options?: { omitUnit?: boolean; mmDecimals?: number },
): string {
  if (!Number.isFinite(inches)) return '0';

  if (unit === 'mm') {
    const mm = inches * MM_PER_INCH;
    const decimals =
      options?.mmDecimals !== undefined
        ? options.mmDecimals
        : Math.abs(mm) > 0 && Math.abs(mm) < 10
          ? 1
          : 0;
    const rounded = Number(mm.toFixed(decimals));
    const text = decimals > 0 && !Number.isInteger(rounded) ? rounded.toFixed(decimals) : String(Math.round(rounded));
    return options?.omitUnit ? text : `${text} mm`;
  }

  const sign = inches < 0 ? '-' : '';
  const absInches = Math.abs(inches);
  const totalTicks = Math.round(absInches * precision);
  let whole = Math.floor(totalTicks / precision);
  let num = totalTicks % precision;

  if (num === precision) {
    whole += 1;
    num = 0;
  }

  const suffix = options?.omitUnit ? '' : '"';
  if (num === 0) {
    return `${sign}${whole}${suffix}`;
  }

  const divisor = gcd(num, precision);
  const rNum = num / divisor;
  const rDen = precision / divisor;

  if (whole === 0) {
    return `${sign}${rNum}/${rDen}${suffix}`;
  }
  return `${sign}${whole} ${rNum}/${rDen}${suffix}`;
}

export function formatFeetInches(inches: number, unit: UnitSystem = 'in', precision: FractionPrecision = 16): string {
  if (unit === 'mm') {
    return formatDimension(inches, 'mm', precision);
  }
  const absIn = Math.abs(inches);
  if (absIn < 12) return formatDimension(inches, 'in', precision);
  const feet = Math.floor(absIn / 12);
  const rem = absIn - feet * 12;
  if (rem < 1 / (precision * 2)) {
    return `${feet}'`;
  }
  return `${feet}' ${formatDimension(rem, 'in', precision)}`;
}

export function formatPair(
  widthIn: number,
  lengthIn: number,
  unit: UnitSystem,
  precision: FractionPrecision = 16,
): string {
  if (unit === 'mm') {
    return `${formatDimension(widthIn, 'mm', precision, { omitUnit: true })} × ${formatDimension(lengthIn, 'mm', precision, { omitUnit: true })} mm`;
  }
  return `${formatDimension(widthIn, 'in', precision)} × ${formatDimension(lengthIn, 'in', precision)}`;
}

export function formatArea(sqInches: number, unit: UnitSystem): string {
  if (unit === 'mm') {
    const sqM = sqInches * (MM_PER_INCH * MM_PER_INCH) / 1_000_000;
    return `${sqM.toFixed(2)} m²`;
  }
  const sqFt = sqInches / 144;
  return `${sqFt.toFixed(2)} sq ft`;
}

export function formatLinearTotal(inches: number, unit: UnitSystem): string {
  if (unit === 'mm') {
    return `${((inches * MM_PER_INCH) / 1000).toFixed(2)} m`;
  }
  return `${(inches / 12).toFixed(2)} lin ft`;
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

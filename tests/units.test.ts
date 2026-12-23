import { describe, expect, it } from 'vitest';
import { formatArea, formatDimension, formatLinearTotal, MM_PER_INCH, parseDimension } from '../src/utils/units';

describe('units', () => {
  it('parses fractional inches, mixed numbers, feet, decimals, and metric strings', () => {
    expect(parseDimension('23 3/4', 'in')).toBeCloseTo(23.75, 6);
    expect(parseDimension('23-3/4', 'in')).toBeCloseTo(23.75, 6);
    expect(parseDimension('23 3/4"', 'in')).toBeCloseTo(23.75, 6);
    expect(parseDimension('1/8', 'in')).toBeCloseTo(0.125, 6);
    expect(parseDimension('3/16"', 'in')).toBeCloseTo(0.1875, 6);
    expect(parseDimension("2'", 'in')).toBeCloseTo(24, 6);
    expect(parseDimension("2' 6 1/2\"", 'in')).toBeCloseTo(30.5, 6);
    expect(parseDimension("2'-3\"", 'in')).toBeCloseTo(27, 6);
    expect(parseDimension(23.75, 'in')).toBeCloseTo(23.75, 6);
    expect(parseDimension('25.4mm', 'in')).toBeCloseTo(1, 6);
    expect(parseDimension('50.8', 'mm')).toBeCloseTo(2, 6);
    expect(parseDimension('100cm', 'in')).toBeCloseTo(1000 / MM_PER_INCH, 6);
    expect(parseDimension('', 'in')).toBeNull();
    expect(parseDimension('-5', 'in')).toBeNull();
    expect(parseDimension('abc', 'in')).toBeNull();
  });

  it('formats imperial inches to reduced nearest 1/16" or 1/32"', () => {
    expect(formatDimension(23.75, 'in', 16)).toBe('23 3/4"');
    expect(formatDimension(0.125, 'in', 16)).toBe('1/8"');
    expect(formatDimension(24, 'in', 16)).toBe('24"');
    expect(formatDimension(0, 'in', 16)).toBe('0"');
    expect(formatDimension(1.5, 'in', 16)).toBe('1 1/2"');
    expect(formatDimension(1 + 3 / 32, 'in', 32)).toBe('1 3/32"');
    expect(formatDimension(23.99, 'in', 16)).toBe('24"');
  });

  it('converts and formats metric mm, area, and linear totals', () => {
    expect(formatDimension(1, 'mm')).toBe('25 mm');
    expect(formatDimension(0.125, 'mm')).toBe('3.2 mm');
    expect(formatDimension(24, 'mm')).toBe('610 mm');
    expect(formatArea(144, 'in')).toBe('1.00 sq ft');
    expect(formatArea(1000000 / (MM_PER_INCH * MM_PER_INCH), 'mm')).toBe('1.00 m²');
    expect(formatLinearTotal(96, 'in')).toBe('8.00 lin ft');
    expect(formatLinearTotal(1000 / MM_PER_INCH, 'mm')).toBe('1.00 m');
  });
});

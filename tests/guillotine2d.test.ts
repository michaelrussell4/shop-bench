import { describe, expect, it } from 'vitest';
import { optimizeGuillotine2D } from '../src/optimizer/guillotine2d';
import { PROJECT_PRESETS } from '../src/data/presets';
import type { PlacedPart, SheetPart, SheetStock } from '../src/types';

const EPS = 1e-6;

function rectsOverlap(a: PlacedPart, b: PlacedPart): boolean {
  return (
    a.x < b.x + b.w - EPS &&
    a.x + a.w > b.x + EPS &&
    a.y < b.y + b.h - EPS &&
    a.y + a.h > b.y + EPS
  );
}

function pairMinGap(a: PlacedPart, b: PlacedPart): number {
  const dx = Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
  const dy = Math.max(0, b.y - (a.y + a.h), a.y - (b.y + b.h));
  return Math.max(dx, dy);
}

describe('optimizeGuillotine2D', () => {
  it('places all parts without overlap, within stock bounds, and respecting kerf across all presets', () => {
    for (const preset of PROJECT_PRESETS) {
      const kerf = preset.kerf;
      const result = optimizeGuillotine2D(preset.sheetStocks, preset.sheetParts, kerf);

      expect(result.unplaced.length, `${preset.name} should have zero unplaced parts`).toBe(0);
      expect(result.sheets.length).toBeGreaterThan(0);

      for (const sheet of result.sheets) {
        const { length: sw, width: sh } = sheet.stock;

        // Every placed part stays strictly inside stock sheet bounds
        for (const p of sheet.placed) {
          expect(p.x).toBeGreaterThanOrEqual(-EPS);
          expect(p.y).toBeGreaterThanOrEqual(-EPS);
          expect(p.x + p.w).toBeLessThanOrEqual(sw + EPS);
          expect(p.y + p.h).toBeLessThanOrEqual(sh + EPS);
          expect(p.w).toBeGreaterThan(0);
          expect(p.h).toBeGreaterThan(0);

          // Grain lock strictly prevents rotation
          if (p.grainLock) {
            expect(p.rotated).toBe(false);
            expect(Math.abs(p.w - p.origLength)).toBeLessThan(EPS);
            expect(Math.abs(p.h - p.origWidth)).toBeLessThan(EPS);
          }
        }

        // Zero overlaps & minimum saw-blade kerf separation between every pair
        for (let i = 0; i < sheet.placed.length; i++) {
          for (let j = i + 1; j < sheet.placed.length; j++) {
            const a = sheet.placed[i];
            const b = sheet.placed[j];
            expect(
              rectsOverlap(a, b),
              `Overlap in ${preset.name} sheet ${sheet.index + 1}: ${a.label} & ${b.label}`,
            ).toBe(false);
            expect(
              pairMinGap(a, b),
              `Insufficient kerf gap in ${preset.name} sheet ${sheet.index + 1}: ${a.label} & ${b.label}`,
            ).toBeGreaterThanOrEqual(kerf - EPS);
          }
        }

        // Total placed area + waste area matches stock area
        expect(Math.abs(sheet.usedArea + sheet.wasteArea - sheet.totalArea)).toBeLessThan(EPS);
      }

      // Reports all three heuristic candidates (BSSF, BAF, BLSF)
      const names = result.candidates.map((c) => c.heuristic).sort();
      expect(names).toEqual(['BAF', 'BSSF', 'BLSF'].sort());
    }
  });

  it('strictly prevents rotation when grainLock is enabled even if rotating would fit better', () => {
    const stocks: SheetStock[] = [
      { id: 's1', name: 'Narrow Panel', length: 48, width: 30, thickness: 0.75, cost: 40, quantity: 0 },
    ];
    // Part is 40" wide × 20" long (grainLock=true keeps length=20 on X, width=40 on Y -> exceeds 30" Y!)
    const lockedParts: SheetPart[] = [
      {
        id: 'p1',
        label: 'Grain Locked Tall',
        length: 20,
        width: 40,
        quantity: 1,
        stockId: 's1',
        grainLock: true,
        edgeBand: { T: false, B: false, L: false, R: false },
      },
    ];
    const lockedRes = optimizeGuillotine2D(stocks, lockedParts, 0.125);
    expect(lockedRes.sheets.length).toBe(0);
    expect(lockedRes.unplaced.length).toBe(1);
    expect(lockedRes.unplaced[0].quantity).toBe(1);
    expect(lockedRes.unplaced[0].reason.toLowerCase()).toContain('grain lock');

    // Same part unlocked SHOULD rotate to 40×20 and fit cleanly!
    const unlockedParts: SheetPart[] = [{ ...lockedParts[0], grainLock: false }];
    const unlockedRes = optimizeGuillotine2D(stocks, unlockedParts, 0.125);
    expect(unlockedRes.unplaced.length).toBe(0);
    expect(unlockedRes.sheets.length).toBe(1);
    expect(unlockedRes.sheets[0].placed[0].rotated).toBe(true);
    expect(unlockedRes.sheets[0].placed[0].w).toBeCloseTo(40, 5);
    expect(unlockedRes.sheets[0].placed[0].h).toBeCloseTo(20, 5);
  });

  it('reports unplaceable oversized parts cleanly without crashing', () => {
    const stocks: SheetStock[] = [
      { id: 's1', name: '4×8 Ply', length: 96, width: 48, thickness: 0.75, cost: 68, quantity: 0 },
    ];
    const parts: SheetPart[] = [
      {
        id: 'big',
        label: 'Giant Wall Panel',
        length: 120,
        width: 50,
        quantity: 2,
        stockId: 'any',
        grainLock: false,
        edgeBand: { T: false, B: false, L: false, R: false },
      },
      {
        id: 'ok',
        label: 'Small Cleat',
        length: 24,
        width: 6,
        quantity: 1,
        stockId: 'any',
        grainLock: false,
        edgeBand: { T: false, B: false, L: false, R: false },
      },
    ];

    const res = optimizeGuillotine2D(stocks, parts, 0.125);
    expect(res.unplaced.length).toBe(1);
    expect(res.unplaced[0].label).toBe('Giant Wall Panel');
    expect(res.unplaced[0].quantity).toBe(2);
    expect(res.sheets.length).toBe(1);
    expect(res.sheets[0].placed.length).toBe(1);
    expect(res.sheets[0].placed[0].label).toBe('Small Cleat');
  });

  it('accounts for kerf so two 24" parts do not fit side-by-side inside a 48" span with 1/8" kerf', () => {
    const stocks: SheetStock[] = [
      { id: 's1', name: 'Exact 48x24', length: 48, width: 24, thickness: 0.75, cost: 30, quantity: 0 },
    ];
    const parts: SheetPart[] = [
      {
        id: 'half',
        label: 'Half Sheet',
        length: 24,
        width: 24,
        quantity: 2,
        stockId: 's1',
        grainLock: true,
        edgeBand: { T: false, B: false, L: false, R: false },
      },
    ];

    // With 0 kerf, both fit on 1 sheet
    const zeroKerf = optimizeGuillotine2D(stocks, parts, 0);
    expect(zeroKerf.sheets.length).toBe(1);

    // With 1/8" kerf, requires 2 sheets!
    const withKerf = optimizeGuillotine2D(stocks, parts, 0.125);
    expect(withKerf.sheets.length).toBe(2);
  });

  it('generates step-by-step cut sequence steps for each sheet', () => {
    const preset = PROJECT_PRESETS[0];
    const res = optimizeGuillotine2D(preset.sheetStocks, preset.sheetParts, preset.kerf);
    for (const sheet of res.sheets) {
      expect(sheet.cutSteps.length).toBeGreaterThan(0);
      sheet.cutSteps.forEach((step, idx) => {
        expect(step.step).toBe(idx + 1);
        expect(['rip', 'crosscut']).toContain(step.orientation);
      });
    }
  });
});

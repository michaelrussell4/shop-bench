import { describe, expect, it } from 'vitest';
import { optimizeLinear1D } from '../src/optimizer/linear1d';
import type { LinearPart, LinearStock } from '../src/types';

const EPS = 1e-6;

describe('optimizeLinear1D', () => {
  it('accounts for saw kerf accurately between cuts on the same board', () => {
    const stocks: LinearStock[] = [
      { id: 'b1', name: '2×4 – 8 ft', profile: '2×4', length: 96, cost: 4, quantity: 0 },
    ];

    // Two 48" cuts cannot fit on a single 96" board with 1/8" kerf
    const twoExact: LinearPart[] = [
      { id: 'p1', label: 'Half A', profile: '2×4', length: 48, quantity: 2 },
    ];
    const resKerf = optimizeLinear1D(stocks, twoExact, 0.125, 12);
    expect(resKerf.boards.length).toBe(2);

    // Without kerf, both 48" cuts fit on 1 board with 0 offcut
    const resNoKerf = optimizeLinear1D(stocks, twoExact, 0, 12);
    expect(resNoKerf.boards.length).toBe(1);
    expect(resNoKerf.boards[0].offcutLength).toBeCloseTo(0, 5);

    // 48" + 47.875" fits on 1 board with 1/8" kerf exactly!
    const exactWithKerf: LinearPart[] = [
      { id: 'p1', label: 'Cut A', profile: '2×4', length: 48, quantity: 1 },
      { id: 'p2', label: 'Cut B', profile: '2×4', length: 47.875, quantity: 1 },
    ];
    const resExact = optimizeLinear1D(stocks, exactWithKerf, 0.125, 12);
    expect(resExact.boards.length).toBe(1);
    expect(resExact.boards[0].kerfLoss).toBeCloseTo(0.125, 5);
    expect(resExact.boards[0].offcutLength).toBeCloseTo(0, 5);
  });

  it('achieves optimal bin count on a classic bin-packing case', () => {
    const stocks: LinearStock[] = [
      { id: 'b1', name: '2×4 – 8 ft', profile: '2×4', length: 96, cost: 5, quantity: 0 },
    ];
    // Total length = 2*50 + 2*40 + 2*20 + 2*30 = 100 + 80 + 40 + 60 = 280"
    // Optimal bins of 96" = ceil(280 / 96) = 3 boards:
    // Board 1: 50 + 40 (90 + kerf)
    // Board 2: 50 + 30 (80 + kerf)
    // Board 3: 40 + 30 + 20 + 20 -> wait 110 > 96, so 50+30 (80), 50+40 (90), 40+30+20 (90), 20 = 4 boards
    const parts: LinearPart[] = [
      { id: 'a', label: 'Long Rail', profile: '2×4', length: 50, quantity: 2 },
      { id: 'b', label: 'Mid Rail', profile: '2×4', length: 40, quantity: 2 },
      { id: 'c', label: 'Brace', profile: '2×4', length: 30, quantity: 2 },
      { id: 'd', label: 'Block', profile: '2×4', length: 20, quantity: 2 },
    ];
    const res = optimizeLinear1D(stocks, parts, 0.125, 12);
    expect(res.unplaced.length).toBe(0);
    expect(res.boards.length).toBe(4);
    expect(res.totalCost).toBeCloseTo(20, 5);

    // Classic BFD = 2 optimal boards: [60, 35], [55, 40]
    const bfdCase: LinearPart[] = [
      { id: 'x1', label: 'A', profile: '2×4', length: 60, quantity: 1 },
      { id: 'x2', label: 'B', profile: '2×4', length: 55, quantity: 1 },
      { id: 'x3', label: 'C', profile: '2×4', length: 40, quantity: 1 },
      { id: 'x4', label: 'D', profile: '2×4', length: 35, quantity: 1 },
    ];
    const opt2 = optimizeLinear1D(stocks, bfdCase, 0.125, 12);
    expect(opt2.boards.length).toBe(2);
    expect(opt2.candidates.map((c) => c.heuristic).sort()).toEqual(['BFD', 'FFD']);
  });

  it('enforces total length constraints and reports oversized parts cleanly', () => {
    const stocks: LinearStock[] = [
      { id: 'b1', name: '2×4 – 8 ft', profile: '2×4', length: 96, cost: 4.5, quantity: 0 },
    ];
    const parts: LinearPart[] = [
      { id: 'too-long', label: 'Ridge Beam', profile: '2×4', length: 120, quantity: 1 },
      { id: 'leg', label: 'Leg', profile: '2×4', length: 34, quantity: 4 },
    ];
    const res = optimizeLinear1D(stocks, parts, 0.125, 12);
    expect(res.unplaced.length).toBe(1);
    expect(res.unplaced[0].label).toBe('Ridge Beam');

    for (const board of res.boards) {
      expect(board.usedLength + board.kerfLoss + board.offcutLength).toBeCloseTo(board.stock.length, 5);
      for (let i = 0; i < board.cuts.length; i++) {
        const cut = board.cuts[i];
        expect(cut.start).toBeGreaterThanOrEqual(-EPS);
        expect(cut.start + cut.length).toBeLessThanOrEqual(board.stock.length + EPS);
        if (i > 0) {
          const prev = board.cuts[i - 1];
          expect(cut.start - (prev.start + prev.length)).toBeGreaterThanOrEqual(0.125 - EPS);
        }
      }
    }
  });

  it('classifies usable offcuts vs scrap accurately', () => {
    const stocks: LinearStock[] = [
      { id: 'b1', name: '2×4 – 8 ft', profile: '2×4', length: 96, cost: 4, quantity: 0 },
    ];
    const parts: LinearPart[] = [
      { id: 'p1', label: 'Rail', profile: '2×4', length: 70, quantity: 1 },
      { id: 'p2', label: 'Post', profile: '2×4', length: 90, quantity: 1 },
    ];
    const res = optimizeLinear1D(stocks, parts, 0.125, 12);
    expect(res.boards.length).toBe(2);
    const bigOffcut = res.boards.find((b) => b.usedLength === 70)!;
    const smallScrap = res.boards.find((b) => b.usedLength === 90)!;
    expect(bigOffcut.isUsableOffcut).toBe(true);
    expect(smallScrap.isUsableOffcut).toBe(false);
    expect(res.usableOffcutLength).toBeCloseTo(bigOffcut.offcutLength, 5);
    expect(res.scrapLength).toBeCloseTo(smallScrap.offcutLength, 5);
  });
});

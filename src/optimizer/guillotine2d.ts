import type {
  CutStep,
  FreeRect,
  Heuristic2DName,
  Heuristic2DRunSummary,
  Optimize2DResult,
  PackedSheet,
  PlacedPart,
  SheetPart,
  SheetStock,
  UnplacedPart,
} from '../types';

const EPS = 1e-6;

export const PART_PALETTE = [
  '#1D4ED8', // Blueprint cobalt
  '#0284C7', // Cyan drafting
  '#0F766E', // Steel teal
  '#D97706', // Carpenter amber
  '#4338CA', // Technical indigo
  '#0369A1', // Slate blue
  '#B45309', // Deep ochre
  '#1E40AF', // Deep cobalt
  '#0D9488', // Workshop teal
  '#2563EB', // Royal blueprint
];

export function getPartColor(index: number, customColor?: string): string {
  if (customColor) return customColor;
  return PART_PALETTE[index % PART_PALETTE.length];
}

interface PartInstance {
  partId: string;
  instanceIndex: number;
  label: string;
  length: number;
  width: number;
  stockId: string;
  grainLock: boolean;
  edgeBand: { T: boolean; B: boolean; L: boolean; R: boolean };
  color: string;
}

type SortRule = 'area' | 'maxSide';
type SplitRule = 'shorter' | 'longer';

interface CandidatePlacement {
  rectIndex: number;
  w: number;
  h: number;
  rotated: boolean;
  primaryScore: number;
  secondaryScore: number;
}

interface WorkingSheet {
  stock: SheetStock;
  placed: PlacedPart[];
  freeRects: FreeRect[];
  cutSteps: CutStep[];
}

function scorePlacement(
  rect: FreeRect,
  w: number,
  h: number,
  heuristic: Heuristic2DName,
): { primary: number; secondary: number } {
  const leftoverH = rect.w - w;
  const leftoverV = rect.h - h;
  const shortSide = Math.min(leftoverH, leftoverV);
  const longSide = Math.max(leftoverH, leftoverV);
  const areaFit = rect.w * rect.h - w * h;

  switch (heuristic) {
    case 'BSSF':
      return { primary: shortSide, secondary: longSide };
    case 'BAF':
      return { primary: areaFit, secondary: shortSide };
    case 'BLSF':
      return { primary: longSide, secondary: shortSide };
  }
}

function findBestPlacement(
  freeRects: FreeRect[],
  part: PartInstance,
  heuristic: Heuristic2DName,
): CandidatePlacement | null {
  let best: CandidatePlacement | null = null;

  const orientations: Array<{ w: number; h: number; rotated: boolean }> = [
    { w: part.length, h: part.width, rotated: false },
  ];
  // Only allow 90° rotation when grain direction is NOT locked and part isn't square
  if (!part.grainLock && Math.abs(part.length - part.width) > EPS) {
    orientations.push({ w: part.width, h: part.length, rotated: true });
  }

  for (let i = 0; i < freeRects.length; i++) {
    const rect = freeRects[i];
    for (const ori of orientations) {
      if (ori.w <= rect.w + EPS && ori.h <= rect.h + EPS) {
        const { primary, secondary } = scorePlacement(rect, ori.w, ori.h, heuristic);
        if (
          !best ||
          primary < best.primaryScore - EPS ||
          (Math.abs(primary - best.primaryScore) <= EPS && secondary < best.secondaryScore - EPS)
        ) {
          best = {
            rectIndex: i,
            w: ori.w,
            h: ori.h,
            rotated: ori.rotated,
            primaryScore: primary,
            secondaryScore: secondary,
          };
        }
      }
    }
  }

  return best;
}

function rotateEdgeBand(
  edgeBand: { T: boolean; B: boolean; L: boolean; R: boolean },
  rotated: boolean,
): { T: boolean; B: boolean; L: boolean; R: boolean } {
  if (!rotated) return { ...edgeBand };
  // 90° CW rotation: T->R, R->B, B->L, L->T
  return {
    T: edgeBand.L,
    R: edgeBand.T,
    B: edgeBand.R,
    L: edgeBand.B,
  };
}

function applyGuillotineSplit(
  sheet: WorkingSheet,
  rectIndex: number,
  part: PartInstance,
  placement: CandidatePlacement,
  kerf: number,
  splitRule: SplitRule,
): void {
  const rect = sheet.freeRects[rectIndex];
  const pw = placement.w;
  const ph = placement.h;

  sheet.placed.push({
    partId: part.partId,
    instanceIndex: part.instanceIndex,
    label: part.label,
    x: rect.x,
    y: rect.y,
    w: pw,
    h: ph,
    origLength: part.length,
    origWidth: part.width,
    rotated: placement.rotated,
    grainLock: part.grainLock,
    edgeBand: rotateEdgeBand(part.edgeBand, placement.rotated),
    color: part.color,
  });

  // Remove used free rectangle
  sheet.freeRects.splice(rectIndex, 1);

  const remW = rect.w - pw;
  const remH = rect.h - ph;

  // Decide whether to perform horizontal (rip) split first or vertical (crosscut) split first
  let splitHorizontal: boolean;
  if (remW <= EPS && remH <= EPS) {
    splitHorizontal = true;
  } else if (remW <= EPS) {
    splitHorizontal = true;
  } else if (remH <= EPS) {
    splitHorizontal = false;
  } else if (splitRule === 'shorter') {
    splitHorizontal = rect.w <= rect.h;
  } else {
    splitHorizontal = rect.w > rect.h;
  }

  const nextRightW = remW - kerf;
  const nextBottomH = remH - kerf;

  if (splitHorizontal) {
    // Cut 1: Horizontal rip across full rect width at y = rect.y + ph
    if (remH > EPS) {
      sheet.cutSteps.push({
        step: sheet.cutSteps.length + 1,
        orientation: 'rip',
        position: rect.y + ph,
        spanStart: rect.x,
        spanEnd: rect.x + rect.w,
        pieceW: rect.w,
        pieceH: ph,
        label: remW <= EPS ? part.label : undefined,
        x1: rect.x,
        y1: rect.y + ph,
        x2: rect.x + rect.w,
        y2: rect.y + ph,
        isFinalPart: remW <= EPS,
      });
    }
    // Cut 2: Vertical crosscut on the top strip at x = rect.x + pw
    if (remW > EPS) {
      sheet.cutSteps.push({
        step: sheet.cutSteps.length + 1,
        orientation: 'crosscut',
        position: rect.x + pw,
        spanStart: rect.y,
        spanEnd: rect.y + ph,
        pieceW: pw,
        pieceH: ph,
        label: part.label,
        x1: rect.x + pw,
        y1: rect.y,
        x2: rect.x + pw,
        y2: rect.y + ph,
        isFinalPart: true,
      });
    }

    if (nextRightW > EPS) {
      sheet.freeRects.push({
        x: rect.x + pw + kerf,
        y: rect.y,
        w: nextRightW,
        h: ph,
      });
    }
    if (nextBottomH > EPS) {
      sheet.freeRects.push({
        x: rect.x,
        y: rect.y + ph + kerf,
        w: rect.w,
        h: nextBottomH,
      });
    }
  } else {
    // Cut 1: Vertical crosscut across full rect height at x = rect.x + pw
    if (remW > EPS) {
      sheet.cutSteps.push({
        step: sheet.cutSteps.length + 1,
        orientation: 'crosscut',
        position: rect.x + pw,
        spanStart: rect.y,
        spanEnd: rect.y + rect.h,
        pieceW: pw,
        pieceH: rect.h,
        label: remH <= EPS ? part.label : undefined,
        x1: rect.x + pw,
        y1: rect.y,
        x2: rect.x + pw,
        y2: rect.y + rect.h,
        isFinalPart: remH <= EPS,
      });
    }
    // Cut 2: Horizontal rip on the left strip at y = rect.y + ph
    if (remH > EPS) {
      sheet.cutSteps.push({
        step: sheet.cutSteps.length + 1,
        orientation: 'rip',
        position: rect.y + ph,
        spanStart: rect.x,
        spanEnd: rect.x + pw,
        pieceW: pw,
        pieceH: ph,
        label: part.label,
        x1: rect.x,
        y1: rect.y + ph,
        x2: rect.x + pw,
        y2: rect.y + ph,
        isFinalPart: true,
      });
    }

    if (nextBottomH > EPS) {
      sheet.freeRects.push({
        x: rect.x,
        y: rect.y + ph + kerf,
        w: pw,
        h: nextBottomH,
      });
    }
    if (nextRightW > EPS) {
      sheet.freeRects.push({
        x: rect.x + pw + kerf,
        y: rect.y,
        w: nextRightW,
        h: rect.h,
      });
    }
  }
}

function canFitOnStock(part: PartInstance, stock: SheetStock): boolean {
  const normal = part.length <= stock.length + EPS && part.width <= stock.width + EPS;
  if (normal) return true;
  if (part.grainLock) return false;
  return part.width <= stock.length + EPS && part.length <= stock.width + EPS;
}

function runSingleStrategy(
  instances: PartInstance[],
  stocks: SheetStock[],
  kerf: number,
  heuristic: Heuristic2DName,
  sortRule: SortRule,
  splitRule: SplitRule,
): {
  sheets: PackedSheet[];
  unplaced: UnplacedPart[];
  summary: Heuristic2DRunSummary;
  totalUsedArea: number;
  totalStockArea: number;
  totalWasteArea: number;
  utilization: number;
  totalCost: number;
  totalBoardFeet: number;
} {
  const sorted = [...instances].sort((a, b) => {
    if (sortRule === 'area') {
      const diff = b.length * b.width - a.length * a.width;
      if (Math.abs(diff) > EPS) return diff;
    }
    const maxDiff = Math.max(b.length, b.width) - Math.max(a.length, a.width);
    if (Math.abs(maxDiff) > EPS) return maxDiff;
    const minDiff = Math.min(b.length, b.width) - Math.min(a.length, a.width);
    if (Math.abs(minDiff) > EPS) return minDiff;
    return a.label.localeCompare(b.label);
  });

  const stockUsedCounts = new Map<string, number>();
  const workingSheets: WorkingSheet[] = [];
  const unplacedMap = new Map<string, UnplacedPart>();

  const recordUnplaced = (part: PartInstance, reason: string) => {
    const existing = unplacedMap.get(part.partId);
    if (existing) {
      existing.quantity += 1;
    } else {
      unplacedMap.set(part.partId, {
        partId: part.partId,
        label: part.label,
        length: part.length,
        width: part.width,
        quantity: 1,
        reason,
      });
    }
  };

  for (const part of sorted) {
    const eligibleStocks =
      part.stockId === 'any' ? stocks : stocks.filter((s) => s.id === part.stockId);

    if (eligibleStocks.length === 0) {
      recordUnplaced(part, 'No matching stock sheet defined');
      continue;
    }

    // Try placing onto an existing compatible open sheet first (best score across open sheets)
    let bestSheetIdx = -1;
    let bestPlacement: CandidatePlacement | null = null;

    for (let sIdx = 0; sIdx < workingSheets.length; sIdx++) {
      const ws = workingSheets[sIdx];
      if (!eligibleStocks.some((es) => es.id === ws.stock.id)) continue;
      const cand = findBestPlacement(ws.freeRects, part, heuristic);
      if (!cand) continue;
      if (
        !bestPlacement ||
        cand.primaryScore < bestPlacement.primaryScore - EPS ||
        (Math.abs(cand.primaryScore - bestPlacement.primaryScore) <= EPS &&
          cand.secondaryScore < bestPlacement.secondaryScore - EPS)
      ) {
        bestSheetIdx = sIdx;
        bestPlacement = cand;
      }
    }

    if (bestSheetIdx !== -1 && bestPlacement) {
      applyGuillotineSplit(
        workingSheets[bestSheetIdx],
        bestPlacement.rectIndex,
        part,
        bestPlacement,
        kerf,
        splitRule,
      );
      continue;
    }

    // Need a new sheet: pick the lowest-cost (or smallest fitting) eligible stock with remaining quantity
    const fittingStocks = eligibleStocks.filter((s) => canFitOnStock(part, s));
    if (fittingStocks.length === 0) {
      const maxSpec = eligibleStocks[0];
      const reason = part.grainLock
        ? `Exceeds stock size (${maxSpec.length}" × ${maxSpec.width}") with grain lock`
        : `Exceeds stock sheet bounds`;
      recordUnplaced(part, reason);
      continue;
    }

    const availableStocks = fittingStocks.filter((s) => {
      if (!s.quantity || s.quantity <= 0) return true; // unlimited
      return (stockUsedCounts.get(s.id) ?? 0) < s.quantity;
    });

    if (availableStocks.length === 0) {
      recordUnplaced(part, 'Insufficient stock quantity available');
      continue;
    }

    availableStocks.sort((a, b) => {
      if (a.cost !== b.cost) return a.cost - b.cost;
      return a.length * a.width - b.length * b.width;
    });

    const chosenStock = availableStocks[0];
    stockUsedCounts.set(chosenStock.id, (stockUsedCounts.get(chosenStock.id) ?? 0) + 1);

    const newSheet: WorkingSheet = {
      stock: chosenStock,
      placed: [],
      freeRects: [{ x: 0, y: 0, w: chosenStock.length, h: chosenStock.width }],
      cutSteps: [],
    };
    const cand = findBestPlacement(newSheet.freeRects, part, heuristic);
    if (!cand) {
      recordUnplaced(part, 'Failed to fit on selected sheet');
      continue;
    }
    applyGuillotineSplit(newSheet, cand.rectIndex, part, cand, kerf, splitRule);
    workingSheets.push(newSheet);
  }

  let totalUsedArea = 0;
  let totalStockArea = 0;
  let totalCost = 0;
  let totalBoardFeet = 0;

  const sheets: PackedSheet[] = workingSheets.map((ws, index) => {
    const totalArea = ws.stock.length * ws.stock.width;
    const usedArea = ws.placed.reduce((sum, p) => sum + p.w * p.h, 0);
    const wasteArea = Math.max(0, totalArea - usedArea);
    totalUsedArea += usedArea;
    totalStockArea += totalArea;
    totalCost += ws.stock.cost;
    totalBoardFeet += (totalArea * (ws.stock.thickness || 0.75)) / 144;

    return {
      index,
      stock: ws.stock,
      placed: ws.placed,
      wasteRects: ws.freeRects.filter((r) => r.w > EPS && r.h > EPS),
      cutSteps: ws.cutSteps,
      usedArea,
      totalArea,
      wasteArea,
      utilization: totalArea > 0 ? usedArea / totalArea : 0,
    };
  });

  const totalWasteArea = Math.max(0, totalStockArea - totalUsedArea);
  const utilization = totalStockArea > 0 ? totalUsedArea / totalStockArea : 0;
  const unplaced = Array.from(unplacedMap.values());
  const unplacedCount = unplaced.reduce((sum, u) => sum + u.quantity, 0);

  return {
    sheets,
    unplaced,
    totalUsedArea,
    totalStockArea,
    totalWasteArea,
    utilization,
    totalCost,
    totalBoardFeet,
    summary: {
      heuristic,
      sortRule,
      splitRule,
      sheetCount: sheets.length,
      utilization,
      totalCost,
      unplacedCount,
    },
  };
}

/**
 * Pure TypeScript multi-heuristic 2D guillotine sheet goods optimizer.
 * Runs BSSF, BAF, and BLSF across sort & split rules and automatically selects
 * the lowest-waste, lowest-sheet-count layout.
 */
export function optimizeGuillotine2D(
  stocks: SheetStock[],
  parts: SheetPart[],
  kerfInput: number = 0.125,
): Optimize2DResult {
  const kerf = Math.max(0, kerfInput);
  const instances: PartInstance[] = [];

  parts.forEach((p, idx) => {
    const qty = Math.max(0, Math.floor(p.quantity));
    if (qty <= 0 || p.length <= EPS || p.width <= EPS) return;
    const color = getPartColor(idx, p.color);
    for (let i = 0; i < qty; i++) {
      instances.push({
        partId: p.id,
        instanceIndex: i + 1,
        label: p.label.trim() || `Part ${idx + 1}`,
        length: p.length,
        width: p.width,
        stockId: p.stockId || 'any',
        grainLock: Boolean(p.grainLock),
        edgeBand: p.edgeBand ?? { T: false, B: false, L: false, R: false },
        color,
      });
    }
  });

  if (instances.length === 0) {
    return {
      sheets: [],
      unplaced: [],
      heuristicUsed: 'BSSF',
      sortRuleUsed: 'area',
      splitRuleUsed: 'shorter',
      candidates: [],
      totalUsedArea: 0,
      totalStockArea: 0,
      totalWasteArea: 0,
      utilization: 0,
      totalCost: 0,
      totalBoardFeet: 0,
      kerf,
    };
  }

  const heuristics: Heuristic2DName[] = ['BSSF', 'BAF', 'BLSF'];
  const sortRules: SortRule[] = ['area', 'maxSide'];
  const splitRules: SplitRule[] = ['shorter', 'longer'];

  const allRuns = heuristics.flatMap((h) =>
    sortRules.flatMap((sortRule) =>
      splitRules.map((splitRule) =>
        runSingleStrategy(instances, stocks, kerf, h, sortRule, splitRule),
      ),
    ),
  );

  // Pick best run: fewest unplaced -> fewest sheets -> lowest cost -> highest utilization
  allRuns.sort((a, b) => {
    if (a.summary.unplacedCount !== b.summary.unplacedCount) {
      return a.summary.unplacedCount - b.summary.unplacedCount;
    }
    if (a.summary.sheetCount !== b.summary.sheetCount) {
      return a.summary.sheetCount - b.summary.sheetCount;
    }
    if (Math.abs(a.summary.totalCost - b.summary.totalCost) > EPS) {
      return a.summary.totalCost - b.summary.totalCost;
    }
    return b.summary.utilization - a.summary.utilization;
  });

  const best = allRuns[0];

  // Keep best summary per heuristic for clean comparison UI
  const bestByHeuristic: Heuristic2DRunSummary[] = heuristics.map((h) => {
    const runsForH = allRuns.filter((r) => r.summary.heuristic === h);
    return runsForH[0].summary;
  });

  return {
    sheets: best.sheets,
    unplaced: best.unplaced,
    heuristicUsed: best.summary.heuristic,
    sortRuleUsed: best.summary.sortRule,
    splitRuleUsed: best.summary.splitRule,
    candidates: bestByHeuristic,
    totalUsedArea: best.totalUsedArea,
    totalStockArea: best.totalStockArea,
    totalWasteArea: best.totalWasteArea,
    utilization: best.utilization,
    totalCost: best.totalCost,
    totalBoardFeet: best.totalBoardFeet,
    kerf,
  };
}

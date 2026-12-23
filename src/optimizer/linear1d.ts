import type {
  Heuristic1DName,
  Heuristic1DRunSummary,
  LinearPart,
  LinearStock,
  Optimize1DResult,
  PackedBoard,
  PlacedLinearCut,
  UnplacedLinearPart,
} from '../types';
import { getPartColor } from './guillotine2d';

const EPS = 1e-6;

interface LinearInstance {
  partId: string;
  instanceIndex: number;
  label: string;
  profile: string;
  length: number;
  color: string;
}

interface WorkingBoard {
  stock: LinearStock;
  cuts: PlacedLinearCut[];
  nextStart: number; // position where the next cut would start (after prior cut + kerf)
  remaining: number; // remaining usable length on board
  usedLength: number;
  kerfLoss: number;
}

function runLinearStrategy(
  instances: LinearInstance[],
  stocks: LinearStock[],
  kerf: number,
  minUsableOffcut: number,
  heuristic: Heuristic1DName,
): {
  boards: PackedBoard[];
  unplaced: UnplacedLinearPart[];
  summary: Heuristic1DRunSummary;
  totalUsedLength: number;
  totalStockLength: number;
  totalWasteLength: number;
  usableOffcutLength: number;
  scrapLength: number;
  utilization: number;
  totalCost: number;
} {
  // Decreasing order by length (tie-break by profile then label)
  const sorted = [...instances].sort((a, b) => {
    const diff = b.length - a.length;
    if (Math.abs(diff) > EPS) return diff;
    const pDiff = a.profile.localeCompare(b.profile);
    if (pDiff !== 0) return pDiff;
    return a.label.localeCompare(b.label);
  });

  const stockUsedCounts = new Map<string, number>();
  const workingBoards: WorkingBoard[] = [];
  const unplacedMap = new Map<string, UnplacedLinearPart>();

  const recordUnplaced = (part: LinearInstance, reason: string) => {
    const existing = unplacedMap.get(part.partId);
    if (existing) {
      existing.quantity += 1;
    } else {
      unplacedMap.set(part.partId, {
        partId: part.partId,
        label: part.label,
        profile: part.profile,
        length: part.length,
        quantity: 1,
        reason,
      });
    }
  };

  for (const part of sorted) {
    const eligibleStocks =
      part.profile === 'any' ? stocks : stocks.filter((s) => s.profile === part.profile);

    if (eligibleStocks.length === 0) {
      recordUnplaced(part, `No stock lumber matching profile "${part.profile}"`);
      continue;
    }

    let chosenBoardIdx = -1;

    if (heuristic === 'FFD') {
      for (let i = 0; i < workingBoards.length; i++) {
        const wb = workingBoards[i];
        if (!eligibleStocks.some((s) => s.id === wb.stock.id)) continue;
        if (wb.remaining + EPS >= part.length) {
          chosenBoardIdx = i;
          break;
        }
      }
    } else {
      // BFD: minimize leftover space after placing the cut
      let bestRem = Number.POSITIVE_INFINITY;
      for (let i = 0; i < workingBoards.length; i++) {
        const wb = workingBoards[i];
        if (!eligibleStocks.some((s) => s.id === wb.stock.id)) continue;
        if (wb.remaining + EPS >= part.length) {
          const leftover = wb.remaining - part.length;
          if (leftover < bestRem - EPS) {
            bestRem = leftover;
            chosenBoardIdx = i;
          }
        }
      }
    }

    if (chosenBoardIdx !== -1) {
      const wb = workingBoards[chosenBoardIdx];
      const start = wb.nextStart;
      wb.cuts.push({
        partId: part.partId,
        instanceIndex: part.instanceIndex,
        label: part.label,
        start,
        length: part.length,
        color: part.color,
      });
      wb.usedLength += part.length;
      const spaceAfterPart = wb.stock.length - (start + part.length);
      const actualKerf = spaceAfterPart > EPS ? Math.min(kerf, spaceAfterPart) : 0;
      wb.kerfLoss += actualKerf;
      wb.nextStart = start + part.length + actualKerf;
      wb.remaining = Math.max(0, wb.stock.length - wb.nextStart);
      continue;
    }

    // Open a new board: prefer shortest fitting board that keeps cost low
    const fittingStocks = eligibleStocks.filter((s) => s.length + EPS >= part.length);
    if (fittingStocks.length === 0) {
      recordUnplaced(part, `Exceeds longest available ${part.profile} board`);
      continue;
    }

    const availableStocks = fittingStocks.filter((s) => {
      if (!s.quantity || s.quantity <= 0) return true;
      return (stockUsedCounts.get(s.id) ?? 0) < s.quantity;
    });

    if (availableStocks.length === 0) {
      recordUnplaced(part, 'Insufficient stock board quantity');
      continue;
    }

    // Prefer lowest cost, then shortest fitting length to reduce waste on single long cuts
    availableStocks.sort((a, b) => {
      // If a single board can clearly fit well, pick lowest cost first
      if (a.cost !== b.cost) return a.cost - b.cost;
      return a.length - b.length;
    });

    const chosenStock = availableStocks[0];
    stockUsedCounts.set(chosenStock.id, (stockUsedCounts.get(chosenStock.id) ?? 0) + 1);

    const spaceAfterPart = chosenStock.length - part.length;
    const actualKerf = spaceAfterPart > EPS ? Math.min(kerf, spaceAfterPart) : 0;

    const newBoard: WorkingBoard = {
      stock: chosenStock,
      cuts: [
        {
          partId: part.partId,
          instanceIndex: part.instanceIndex,
          label: part.label,
          start: 0,
          length: part.length,
          color: part.color,
        },
      ],
      usedLength: part.length,
      kerfLoss: actualKerf,
      nextStart: part.length + actualKerf,
      remaining: Math.max(0, chosenStock.length - (part.length + actualKerf)),
    };
    workingBoards.push(newBoard);
  }

  let totalUsedLength = 0;
  let totalStockLength = 0;
  let usableOffcutLength = 0;
  let scrapLength = 0;
  let totalCost = 0;

  const boards: PackedBoard[] = workingBoards.map((wb, index) => {
    const offcutLength = wb.remaining;
    const isUsableOffcut = offcutLength + EPS >= minUsableOffcut;
    totalUsedLength += wb.usedLength;
    totalStockLength += wb.stock.length;
    totalCost += wb.stock.cost;
    if (isUsableOffcut) {
      usableOffcutLength += offcutLength;
    } else {
      scrapLength += offcutLength;
    }

    return {
      index,
      stock: wb.stock,
      cuts: wb.cuts,
      usedLength: wb.usedLength,
      kerfLoss: wb.kerfLoss,
      offcutLength,
      isUsableOffcut,
      utilization: wb.stock.length > 0 ? wb.usedLength / wb.stock.length : 0,
    };
  });

  const totalWasteLength = Math.max(0, totalStockLength - totalUsedLength);
  const utilization = totalStockLength > 0 ? totalUsedLength / totalStockLength : 0;
  const unplaced = Array.from(unplacedMap.values());
  const unplacedCount = unplaced.reduce((sum, u) => sum + u.quantity, 0);

  return {
    boards,
    unplaced,
    totalUsedLength,
    totalStockLength,
    totalWasteLength,
    usableOffcutLength,
    scrapLength,
    utilization,
    totalCost,
    summary: {
      heuristic,
      boardCount: boards.length,
      utilization,
      totalCost,
      unplacedCount,
    },
  };
}

/**
 * Pure TypeScript 1D linear lumber optimizer comparing First-Fit Decreasing (FFD)
 * and Best-Fit Decreasing (BFD), automatically picking the lowest-waste solution.
 */
export function optimizeLinear1D(
  stocks: LinearStock[],
  parts: LinearPart[],
  kerfInput: number = 0.125,
  minUsableOffcutInput: number = 12,
): Optimize1DResult {
  const kerf = Math.max(0, kerfInput);
  const minUsableOffcut = Math.max(0, minUsableOffcutInput);

  const instances: LinearInstance[] = [];
  parts.forEach((p, idx) => {
    const qty = Math.max(0, Math.floor(p.quantity));
    if (qty <= 0 || p.length <= EPS) return;
    const color = getPartColor(idx);
    for (let i = 0; i < qty; i++) {
      instances.push({
        partId: p.id,
        instanceIndex: i + 1,
        label: p.label.trim() || `Cut ${idx + 1}`,
        profile: p.profile || 'any',
        length: p.length,
        color,
      });
    }
  });

  if (instances.length === 0) {
    return {
      boards: [],
      unplaced: [],
      heuristicUsed: 'BFD',
      candidates: [],
      totalUsedLength: 0,
      totalStockLength: 0,
      totalWasteLength: 0,
      usableOffcutLength: 0,
      scrapLength: 0,
      utilization: 0,
      totalCost: 0,
      kerf,
      minUsableOffcut,
    };
  }

  const ffd = runLinearStrategy(instances, stocks, kerf, minUsableOffcut, 'FFD');
  const bfd = runLinearStrategy(instances, stocks, kerf, minUsableOffcut, 'BFD');
  const runs = [bfd, ffd];

  runs.sort((a, b) => {
    if (a.summary.unplacedCount !== b.summary.unplacedCount) {
      return a.summary.unplacedCount - b.summary.unplacedCount;
    }
    if (a.summary.boardCount !== b.summary.boardCount) {
      return a.summary.boardCount - b.summary.boardCount;
    }
    if (Math.abs(a.summary.totalCost - b.summary.totalCost) > EPS) {
      return a.summary.totalCost - b.summary.totalCost;
    }
    return b.summary.utilization - a.summary.utilization;
  });

  const best = runs[0];

  return {
    boards: best.boards,
    unplaced: best.unplaced,
    heuristicUsed: best.summary.heuristic,
    candidates: [ffd.summary, bfd.summary],
    totalUsedLength: best.totalUsedLength,
    totalStockLength: best.totalStockLength,
    totalWasteLength: best.totalWasteLength,
    usableOffcutLength: best.usableOffcutLength,
    scrapLength: best.scrapLength,
    utilization: best.utilization,
    totalCost: best.totalCost,
    kerf,
    minUsableOffcut,
  };
}

export type UnitSystem = 'in' | 'mm';
export type FractionPrecision = 16 | 32;
export type OptimizerMode = '2d' | '1d';
export type ThemePreference = 'system' | 'light' | 'dark';

export type EdgeBandKey = 'T' | 'B' | 'L' | 'R';

export interface SheetStock {
  id: string;
  name: string;
  width: number; // inches (Y axis / cross-grain)
  length: number; // inches (X axis / grain direction)
  thickness: number; // inches (for board-feet / display)
  cost: number; // unit cost per sheet ($)
  quantity: number; // 0 = unlimited
}

export interface SheetPart {
  id: string;
  label: string;
  length: number; // inches
  width: number; // inches
  quantity: number;
  stockId: string; // specific SheetStock.id or 'any'
  grainLock: boolean; // true = prevent 90° rotation (part.length aligned along sheet.length)
  edgeBand: {
    T: boolean;
    B: boolean;
    L: boolean;
    R: boolean;
  };
  color?: string;
}

export interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlacedPart {
  partId: string;
  instanceIndex: number;
  label: string;
  x: number; // inches from left edge of sheet
  y: number; // inches from top edge of sheet
  w: number; // placed dimension along sheet X (length)
  h: number; // placed dimension along sheet Y (width)
  origLength: number;
  origWidth: number;
  rotated: boolean;
  grainLock: boolean;
  edgeBand: {
    T: boolean;
    B: boolean;
    L: boolean;
    R: boolean;
  };
  color: string;
}

export interface CutStep {
  step: number;
  orientation: 'rip' | 'crosscut'; // rip = horizontal cut along sheet length (parallel to grain/X), crosscut = vertical cut (Y)
  position: number; // cut distance from edge in inches
  spanStart: number;
  spanEnd: number;
  pieceW: number; // length of the strip/piece along X
  pieceH: number; // width of the strip/piece along Y
  label?: string; // part label if this step yields a final part
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isFinalPart: boolean;
}

export interface PackedSheet {
  index: number;
  stock: SheetStock;
  placed: PlacedPart[];
  wasteRects: FreeRect[];
  cutSteps: CutStep[];
  usedArea: number; // sq in
  totalArea: number; // sq in
  wasteArea: number; // sq in
  utilization: number; // 0..1
}

export interface UnplacedPart {
  partId: string;
  label: string;
  length: number;
  width: number;
  quantity: number;
  reason: string;
}

export type Heuristic2DName = 'BSSF' | 'BAF' | 'BLSF';

export interface Heuristic2DRunSummary {
  heuristic: Heuristic2DName;
  sortRule: 'area' | 'maxSide';
  splitRule: 'shorter' | 'longer';
  sheetCount: number;
  utilization: number;
  totalCost: number;
  unplacedCount: number;
}

export interface Optimize2DResult {
  sheets: PackedSheet[];
  unplaced: UnplacedPart[];
  heuristicUsed: Heuristic2DName;
  sortRuleUsed: 'area' | 'maxSide';
  splitRuleUsed: 'shorter' | 'longer';
  candidates: Heuristic2DRunSummary[];
  totalUsedArea: number;
  totalStockArea: number;
  totalWasteArea: number;
  utilization: number;
  totalCost: number;
  totalBoardFeet: number;
  kerf: number;
}

export interface LinearStock {
  id: string;
  name: string;
  profile: string; // e.g., '2×4', '2×6', '1×6'
  length: number; // inches (e.g., 96, 120, 144)
  cost: number; // $ per board
  quantity: number; // 0 = unlimited
}

export interface LinearPart {
  id: string;
  label: string;
  profile: string; // matches LinearStock.profile or 'any'
  length: number; // inches
  quantity: number;
}

export interface PlacedLinearCut {
  partId: string;
  instanceIndex: number;
  label: string;
  start: number; // inches from left end of board
  length: number; // inches
  color: string;
}

export interface PackedBoard {
  index: number;
  stock: LinearStock;
  cuts: PlacedLinearCut[];
  usedLength: number; // sum of part lengths
  kerfLoss: number; // total kerf removed
  offcutLength: number; // remaining usable/scrap length
  isUsableOffcut: boolean;
  utilization: number; // 0..1
}

export interface UnplacedLinearPart {
  partId: string;
  label: string;
  profile: string;
  length: number;
  quantity: number;
  reason: string;
}

export type Heuristic1DName = 'FFD' | 'BFD';

export interface Heuristic1DRunSummary {
  heuristic: Heuristic1DName;
  boardCount: number;
  utilization: number;
  totalCost: number;
  unplacedCount: number;
}

export interface Optimize1DResult {
  boards: PackedBoard[];
  unplaced: UnplacedLinearPart[];
  heuristicUsed: Heuristic1DName;
  candidates: Heuristic1DRunSummary[];
  totalUsedLength: number;
  totalStockLength: number;
  totalWasteLength: number;
  usableOffcutLength: number;
  scrapLength: number;
  utilization: number;
  totalCost: number;
  kerf: number;
  minUsableOffcut: number;
}

export interface ProjectWorkspace {
  version: number;
  projectName: string;
  activeMode: OptimizerMode;
  unit: UnitSystem;
  precision: FractionPrecision;
  kerf: number; // inches
  minUsableOffcut: number; // inches
  sheetStocks: SheetStock[];
  sheetParts: SheetPart[];
  linearStocks: LinearStock[];
  linearParts: LinearPart[];
}

export interface ProjectPreset {
  id: string;
  name: string;
  description: string;
  mode: OptimizerMode;
  kerf: number;
  minUsableOffcut: number;
  sheetStocks: SheetStock[];
  sheetParts: SheetPart[];
  linearStocks: LinearStock[];
  linearParts: LinearPart[];
}

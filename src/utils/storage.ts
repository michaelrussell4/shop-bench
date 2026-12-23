import type { ProjectPreset, ProjectWorkspace } from '../types';
import { PROJECT_PRESETS } from '../data/presets';

const STORAGE_KEY = 'shop-bench:workspace:v1';

export function presetToWorkspace(preset: ProjectPreset): ProjectWorkspace {
  return {
    version: 1,
    projectName: preset.name,
    activeMode: preset.mode,
    unit: 'in',
    precision: 16,
    kerf: preset.kerf,
    minUsableOffcut: preset.minUsableOffcut,
    sheetStocks: preset.sheetStocks.map((s) => ({ ...s })),
    sheetParts: preset.sheetParts.map((p) => ({
      ...p,
      edgeBand: { ...p.edgeBand },
    })),
    linearStocks: preset.linearStocks.map((s) => ({ ...s })),
    linearParts: preset.linearParts.map((p) => ({ ...p })),
  };
}

export function createDefaultWorkspace(): ProjectWorkspace {
  return presetToWorkspace(PROJECT_PRESETS[0]);
}

export function loadWorkspace(): ProjectWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultWorkspace();
    const parsed = JSON.parse(raw) as unknown;
    const valid = validateWorkspace(parsed);
    return valid ?? createDefaultWorkspace();
  } catch {
    return createDefaultWorkspace();
  }
}

export function saveWorkspace(workspace: ProjectWorkspace): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function validateWorkspace(data: unknown): ProjectWorkspace | null {
  if (!data || typeof data !== 'object') return null;
  const obj = data as Partial<ProjectWorkspace>;
  if (
    !Array.isArray(obj.sheetStocks) ||
    !Array.isArray(obj.sheetParts) ||
    !Array.isArray(obj.linearStocks) ||
    !Array.isArray(obj.linearParts)
  ) {
    return null;
  }

  return {
    version: 1,
    projectName: typeof obj.projectName === 'string' && obj.projectName.trim() ? obj.projectName : 'Custom Project',
    activeMode: obj.activeMode === '1d' ? '1d' : '2d',
    unit: obj.unit === 'mm' ? 'mm' : 'in',
    precision: obj.precision === 32 ? 32 : 16,
    kerf: typeof obj.kerf === 'number' && Number.isFinite(obj.kerf) && obj.kerf >= 0 ? obj.kerf : 0.125,
    minUsableOffcut:
      typeof obj.minUsableOffcut === 'number' && Number.isFinite(obj.minUsableOffcut) && obj.minUsableOffcut >= 0
        ? obj.minUsableOffcut
        : 12,
    sheetStocks: obj.sheetStocks.map((s, i) => ({
      id: String(s.id ?? `stock-${i}`),
      name: String(s.name ?? `Sheet ${i + 1}`),
      length: Math.max(1, Number(s.length) || 96),
      width: Math.max(1, Number(s.width) || 48),
      thickness: Math.max(0.0625, Number(s.thickness) || 0.75),
      cost: Math.max(0, Number(s.cost) || 0),
      quantity: Math.max(0, Math.floor(Number(s.quantity) || 0)),
    })),
    sheetParts: obj.sheetParts.map((p, i) => ({
      id: String(p.id ?? `part-${i}`),
      label: String(p.label ?? `Part ${i + 1}`),
      length: Math.max(0.125, Number(p.length) || 12),
      width: Math.max(0.125, Number(p.width) || 12),
      quantity: Math.max(0, Math.floor(Number(p.quantity) || 1)),
      stockId: String(p.stockId ?? 'any'),
      grainLock: Boolean(p.grainLock),
      edgeBand: {
        T: Boolean(p.edgeBand?.T),
        B: Boolean(p.edgeBand?.B),
        L: Boolean(p.edgeBand?.L),
        R: Boolean(p.edgeBand?.R),
      },
      color: typeof p.color === 'string' ? p.color : undefined,
    })),
    linearStocks: obj.linearStocks.map((s, i) => ({
      id: String(s.id ?? `lstock-${i}`),
      name: String(s.name ?? `Board ${i + 1}`),
      profile: String(s.profile ?? '2×4'),
      length: Math.max(1, Number(s.length) || 96),
      cost: Math.max(0, Number(s.cost) || 0),
      quantity: Math.max(0, Math.floor(Number(s.quantity) || 0)),
    })),
    linearParts: obj.linearParts.map((p, i) => ({
      id: String(p.id ?? `lpart-${i}`),
      label: String(p.label ?? `Cut ${i + 1}`),
      profile: String(p.profile ?? '2×4'),
      length: Math.max(0.125, Number(p.length) || 24),
      quantity: Math.max(0, Math.floor(Number(p.quantity) || 1)),
    })),
  };
}

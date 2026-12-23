import {
  FileJson,
  LayoutGrid,
  Moon,
  Printer,
  Ruler,
  Sun,
} from 'lucide-react';
import { PROJECT_PRESETS } from '../data/presets';
import type {
  FractionPrecision,
  OptimizerMode,
  ProjectPreset,
  UnitSystem,
} from '../types';

interface HeaderProps {
  projectName: string;
  onProjectNameChange: (name: string) => void;
  activeMode: OptimizerMode;
  onModeChange: (mode: OptimizerMode) => void;
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  precision: FractionPrecision;
  onPrecisionChange: (p: FractionPrecision) => void;
  onSelectPreset: (preset: ProjectPreset) => void;
  onOpenExportImport: () => void;
  onPrint: () => void;
  onToggleTheme: () => void;
}

export function Header({
  projectName,
  onProjectNameChange,
  activeMode,
  onModeChange,
  unit,
  onUnitChange,
  precision,
  onPrecisionChange,
  onSelectPreset,
  onOpenExportImport,
  onPrint,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header
      className="no-print sticky top-0 z-30 border-b"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Top cobalt CAD datum rule */}
      <div className="h-[3px] w-full" style={{ backgroundColor: 'var(--cobalt)' }} />

      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        {/* Brand & Project Title Block */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-2">
            <img
              src="./favicon.svg"
              alt=""
              width={28}
              height={28}
              className="shrink-0 rounded-[4px]"
            />
            <div className="leading-none">
              <div className="flex items-baseline gap-1.5">
                <span
                  className="text-base font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  ShopBench
                </span>
                <span
                  className="font-mono-num hidden rounded-[2px] border px-1 py-0.5 text-[10px] font-semibold tracking-wider uppercase sm:inline-block"
                  style={{
                    color: 'var(--cobalt-text)',
                    borderColor: 'var(--cobalt)',
                    backgroundColor: 'var(--cobalt-soft)',
                  }}
                >
                  CAD CUT-LIST
                </span>
              </div>
              <div
                className="font-mono-num mt-0.5 text-[10px] tracking-wide uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                2D Sheet &amp; 1D Lumber Optimizer
              </div>
            </div>
          </div>

          <div
            className="hidden h-7 w-px md:block"
            style={{ backgroundColor: 'var(--border-hairline)' }}
          />

          <label className="hidden min-w-0 items-center gap-1.5 md:flex">
            <span
              className="font-mono-num text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              Job
            </span>
            <input
              type="text"
              value={projectName}
              onChange={(e) => onProjectNameChange(e.target.value)}
              aria-label="Project name"
              className="cad-input w-44 font-medium lg:w-52"
              placeholder="Project name"
            />
          </label>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Optimizer mode"
          className="inline-flex rounded-[3px] border p-0.5"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === '2d'}
            onClick={() => onModeChange('2d')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={
              activeMode === '2d'
                ? {
                    backgroundColor: 'var(--cobalt)',
                    color: '#ffffff',
                  }
                : {
                    color: 'var(--text-secondary)',
                  }
            }
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>2D Sheet Goods</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === '1d'}
            onClick={() => onModeChange('1d')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={
              activeMode === '1d'
                ? {
                    backgroundColor: 'var(--cobalt)',
                    color: '#ffffff',
                  }
                : {
                    color: 'var(--text-secondary)',
                  }
            }
          >
            <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
            <span>1D Linear Lumber</span>
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Starter Presets */}
          <label className="flex items-center gap-1.5">
            <span className="sr-only">Load starter preset</span>
            <select
              aria-label="Load starter preset"
              value=""
              onChange={(e) => {
                const preset = PROJECT_PRESETS.find((p) => p.id === e.target.value);
                if (preset) onSelectPreset(preset);
              }}
              className="cad-input font-medium"
            >
              <option value="" disabled>
                Presets…
              </option>
              {PROJECT_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          {/* Units & Precision */}
          <div
            className="inline-flex items-center rounded-[3px] border p-0.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <button
              type="button"
              onClick={() => onUnitChange('in')}
              className="font-mono-num cursor-pointer rounded-[2px] px-2 py-1 text-xs font-semibold"
              style={
                unit === 'in'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--cobalt-text)', border: '1px solid var(--border-hairline)' }
                  : { color: 'var(--text-muted)', border: '1px solid transparent' }
              }
              title="Imperial fractional inches"
            >
              in
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('mm')}
              className="font-mono-num cursor-pointer rounded-[2px] px-2 py-1 text-xs font-semibold"
              style={
                unit === 'mm'
                  ? { backgroundColor: 'var(--bg-surface)', color: 'var(--cobalt-text)', border: '1px solid var(--border-hairline)' }
                  : { color: 'var(--text-muted)', border: '1px solid transparent' }
              }
              title="Metric millimeters"
            >
              mm
            </button>
          </div>

          {unit === 'in' && (
            <select
              aria-label="Fraction precision"
              value={precision}
              onChange={(e) => onPrecisionChange(Number(e.target.value) as FractionPrecision)}
              className="cad-input font-mono-num text-xs"
              title="Fractional inch rounding precision"
            >
              <option value={16}>1/16&quot;</option>
              <option value={32}>1/32&quot;</option>
            </select>
          )}

          {/* Export / Import */}
          <button
            type="button"
            onClick={onOpenExportImport}
            className="cad-btn"
            title="Export or import project JSON"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">JSON</span>
          </button>

          {/* Print Shop Sheet */}
          <button
            type="button"
            onClick={onPrint}
            className="cad-btn cad-btn-amber"
            title="Print clean ink-friendly shop-floor cut sheets"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Print Sheet</span>
          </button>

          {/* Color Scheme Toggle (CSS switches visible icon without JS flicker) */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="cad-btn px-2"
            title="Toggle light / blueprint dark theme"
          >
            <span className="theme-icon-light items-center">
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Switch to dark blueprint theme</span>
            </span>
            <span className="theme-icon-dark items-center">
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Switch to light drafting paper theme</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

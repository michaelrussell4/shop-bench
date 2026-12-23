import { AlertTriangle, Crosshair, Info, Layers, Scissors } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CutMapSvg } from './components/CutMapSvg';
import { CutSequencePanel } from './components/CutSequencePanel';
import { DimensionInput } from './components/DimensionInput';
import { ExportImportDialog } from './components/ExportImportDialog';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LinearCutSvg } from './components/LinearCutSvg';
import { LinearPartsEditor } from './components/LinearPartsEditor';
import { LinearStocksEditor } from './components/LinearStocksEditor';
import { PrintSheet } from './components/PrintSheet';
import { SheetPartsEditor } from './components/SheetPartsEditor';
import { SheetStocksEditor } from './components/SheetStocksEditor';
import { StatsStrip } from './components/StatsStrip';
import { optimizeGuillotine2D } from './optimizer/guillotine2d';
import { optimizeLinear1D } from './optimizer/linear1d';
import type {
  CutStep,
  PlacedLinearCut,
  PlacedPart,
  ProjectPreset,
  ProjectWorkspace,
} from './types';
import {
  createDefaultWorkspace,
  loadWorkspace,
  presetToWorkspace,
  saveWorkspace,
} from './utils/storage';
import { formatArea, formatDimension } from './utils/units';

function getSystemScheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getEffectiveScheme(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem('color-scheme');
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // ignore
  }
  return getSystemScheme();
}

export function App() {
  const [workspace, setWorkspace] = useState<ProjectWorkspace>(() => loadWorkspace());
  const [exportOpen, setExportOpen] = useState(false);

  // Interactive inspection state
  const [selectedPartBySheet, setSelectedPartBySheet] = useState<Record<number, PlacedPart | null>>({});
  const [highlightedStepBySheet, setHighlightedStepBySheet] = useState<Record<number, CutStep | null>>({});
  const [completedStepsBySheet, setCompletedStepsBySheet] = useState<Record<number, Set<number>>>({});
  const [selectedCutByBoard, setSelectedCutByBoard] = useState<Record<number, PlacedLinearCut | null>>({});

  // Auto-save workspace to localStorage
  useEffect(() => {
    saveWorkspace(workspace);
  }, [workspace]);

  // Cross-tab color-scheme sync per Modern Web Guidance
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'color-scheme') return;
      const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
      if (meta) {
        meta.content = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark';
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleToggleTheme = () => {
    const current = getEffectiveScheme();
    const target: 'light' | 'dark' = current === 'dark' ? 'light' : 'dark';
    const system = getSystemScheme();
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');

    try {
      if (target === system) {
        localStorage.removeItem('color-scheme');
        if (meta) meta.content = 'light dark';
      } else {
        localStorage.setItem('color-scheme', target);
        if (meta) meta.content = target;
      }
    } catch {
      if (meta) meta.content = target;
    }
  };

  // Run pure-TS optimizers synchronously via useMemo
  const result2D = useMemo(
    () => optimizeGuillotine2D(workspace.sheetStocks, workspace.sheetParts, workspace.kerf),
    [workspace.sheetStocks, workspace.sheetParts, workspace.kerf],
  );

  const result1D = useMemo(
    () =>
      optimizeLinear1D(
        workspace.linearStocks,
        workspace.linearParts,
        workspace.kerf,
        workspace.minUsableOffcut,
      ),
    [workspace.linearStocks, workspace.linearParts, workspace.kerf, workspace.minUsableOffcut],
  );

  const handleSelectPreset = (preset: ProjectPreset) => {
    const next = presetToWorkspace(preset);
    next.unit = workspace.unit;
    next.precision = workspace.precision;
    setWorkspace(next);
    setSelectedPartBySheet({});
    setHighlightedStepBySheet({});
    setCompletedStepsBySheet({});
    setSelectedCutByBoard({});
  };

  const handleToggleStep = (sheetIndex: number, stepNum: number) => {
    setCompletedStepsBySheet((prev) => {
      const next = new Set(prev[sheetIndex] ?? []);
      if (next.has(stepNum)) {
        next.delete(stepNum);
      } else {
        next.add(stepNum);
      }
      return { ...prev, [sheetIndex]: next };
    });
  };

  const unplaced2D = result2D.unplaced;
  const unplaced1D = result1D.unplaced;

  return (
    <div className="flex min-h-screen flex-col blueprint-grid">
      <Header
        projectName={workspace.projectName}
        onProjectNameChange={(projectName) => setWorkspace((w) => ({ ...w, projectName }))}
        activeMode={workspace.activeMode}
        onModeChange={(activeMode) => setWorkspace((w) => ({ ...w, activeMode }))}
        unit={workspace.unit}
        onUnitChange={(unit) => setWorkspace((w) => ({ ...w, unit }))}
        precision={workspace.precision}
        onPrecisionChange={(precision) => setWorkspace((w) => ({ ...w, precision }))}
        onSelectPreset={handleSelectPreset}
        onOpenExportImport={() => setExportOpen(true)}
        onPrint={() => window.print()}
        onToggleTheme={handleToggleTheme}
      />

      <main className="no-print mx-auto w-full max-w-[1600px] flex-1 space-y-4 px-4 py-4">
        {/* Top Summary Stats Strip */}
        <StatsStrip
          mode={workspace.activeMode}
          unit={workspace.unit}
          result2D={result2D}
          result1D={result1D}
        />

        {/* Workspace Grid: Left Inputs | Right Cut Diagrams */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(440px,540px)_1fr] xl:items-start">
          {/* Left Column: Shop Parameters + Stocks + Parts */}
          <div className="space-y-4">
            {/* Compact Saw Kerf & Cut Params Bar */}
            <section className="cad-panel flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Scissors className="h-4 w-4 shrink-0" style={{ color: 'var(--amber)' }} aria-hidden="true" />
                <div>
                  <div className="font-mono-num text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                    Saw Blade Kerf ({workspace.unit})
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Default 1/8&quot; (3.2 mm)
                  </div>
                </div>
                <DimensionInput
                  value={workspace.kerf}
                  unit={workspace.unit}
                  precision={workspace.precision}
                  allowZero
                  onChange={(kerf) => setWorkspace((w) => ({ ...w, kerf }))}
                  ariaLabel="Saw blade kerf"
                  className="w-[74px] py-1 text-xs font-semibold"
                />
              </div>

              {workspace.activeMode === '1d' && (
                <div className="flex items-center gap-2">
                  <div>
                    <div className="font-mono-num text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                      Min Usable Offcut ({workspace.unit})
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Shorter marked scrap
                    </div>
                  </div>
                  <DimensionInput
                    value={workspace.minUsableOffcut}
                    unit={workspace.unit}
                    precision={workspace.precision}
                    allowZero
                    onChange={(minUsableOffcut) => setWorkspace((w) => ({ ...w, minUsableOffcut }))}
                    ariaLabel="Minimum usable offcut length"
                    className="w-[74px] py-1 text-xs font-semibold"
                  />
                </div>
              )}
            </section>

            {workspace.activeMode === '2d' ? (
              <>
                <SheetStocksEditor
                  stocks={workspace.sheetStocks}
                  unit={workspace.unit}
                  precision={workspace.precision}
                  onChange={(sheetStocks) => setWorkspace((w) => ({ ...w, sheetStocks }))}
                />
                <SheetPartsEditor
                  parts={workspace.sheetParts}
                  stocks={workspace.sheetStocks}
                  unit={workspace.unit}
                  precision={workspace.precision}
                  onChange={(sheetParts) => setWorkspace((w) => ({ ...w, sheetParts }))}
                />
              </>
            ) : (
              <>
                <LinearStocksEditor
                  stocks={workspace.linearStocks}
                  unit={workspace.unit}
                  precision={workspace.precision}
                  onChange={(linearStocks) => setWorkspace((w) => ({ ...w, linearStocks }))}
                />
                <LinearPartsEditor
                  parts={workspace.linearParts}
                  stocks={workspace.linearStocks}
                  unit={workspace.unit}
                  precision={workspace.precision}
                  onChange={(linearParts) => setWorkspace((w) => ({ ...w, linearParts }))}
                />
              </>
            )}

            {/* Quick legend card */}
            <div className="cad-panel flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3 py-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5" style={{ color: 'var(--cobalt)' }} aria-hidden="true" />
                <span>
                  Tip: type <code className="font-mono-num font-semibold">23 3/4</code>,{' '}
                  <code className="font-mono-num font-semibold">1/8</code>,{' '}
                  <code className="font-mono-num font-semibold">2&apos;</code>, or{' '}
                  <code className="font-mono-num font-semibold">600mm</code>
                </span>
              </span>
              {workspace.activeMode === '2d' && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-1.5 w-4 rounded-[1px]" style={{ backgroundColor: '#facc15' }} aria-hidden="true" />
                  <span>Edge Banding</span>
                </span>
              )}
            </div>
          </div>

          {/* Right Column: Interactive SVG Cut Diagrams */}
          <div className="space-y-4">
            {/* Unplaced warning banner */}
            {workspace.activeMode === '2d' && unplaced2D.length > 0 && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[4px] border p-3 text-xs"
                style={{
                  backgroundColor: 'var(--danger-soft)',
                  borderColor: 'var(--danger)',
                  color: 'var(--text-primary)',
                }}
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--danger)' }} aria-hidden="true" />
                <div>
                  <div className="font-semibold" style={{ color: 'var(--danger)' }}>
                    {unplaced2D.reduce((s, u) => s + u.quantity, 0)} part(s) could not be placed:
                  </div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 font-mono-num text-[11px]">
                    {unplaced2D.map((u) => (
                      <li key={u.partId}>
                        {u.quantity}× {u.label} ({formatDimension(u.length, workspace.unit, workspace.precision)} ×{' '}
                        {formatDimension(u.width, workspace.unit, workspace.precision)}) — {u.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {workspace.activeMode === '1d' && unplaced1D.length > 0 && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[4px] border p-3 text-xs"
                style={{
                  backgroundColor: 'var(--danger-soft)',
                  borderColor: 'var(--danger)',
                  color: 'var(--text-primary)',
                }}
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--danger)' }} aria-hidden="true" />
                <div>
                  <div className="font-semibold" style={{ color: 'var(--danger)' }}>
                    {unplaced1D.reduce((s, u) => s + u.quantity, 0)} cut(s) could not be placed:
                  </div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 font-mono-num text-[11px]">
                    {unplaced1D.map((u) => (
                      <li key={u.partId}>
                        {u.quantity}× {u.label} ({formatDimension(u.length, workspace.unit, workspace.precision)}, {u.profile}) — {u.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {workspace.activeMode === '2d' ? (
              result2D.sheets.length === 0 ? (
                <div className="cad-panel drafting-canvas flex flex-col items-center justify-center p-12 text-center">
                  <Layers className="mb-2 h-8 w-8" style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
                  <p className="text-sm font-semibold">No sheet layouts generated</p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Add parts that fit within your stock sheet bounds to view CAD cut maps.
                  </p>
                </div>
              ) : (
                result2D.sheets.map((sheet) => {
                  const selectedPart = selectedPartBySheet[sheet.index] ?? null;
                  const highlightedStep = highlightedStepBySheet[sheet.index] ?? null;
                  const completedSteps = completedStepsBySheet[sheet.index] ?? new Set<number>();
                  return (
                    <article key={sheet.index} className="cad-panel overflow-hidden">
                      {/* Sheet Title Header */}
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2"
                        style={{
                          borderColor: 'var(--border-hairline)',
                          backgroundColor: 'var(--bg-subtle)',
                        }}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold text-white"
                            style={{ backgroundColor: 'var(--cobalt)' }}
                          >
                            SHEET {sheet.index + 1}/{result2D.sheets.length}
                          </span>
                          <h3 className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                            {sheet.stock.name}
                          </h3>
                          <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {formatDimension(sheet.stock.length, workspace.unit, workspace.precision)} ×{' '}
                            {formatDimension(sheet.stock.width, workspace.unit, workspace.precision)}
                          </span>
                        </div>
                        <div className="font-mono-num flex items-center gap-3 text-[11px]">
                          <span style={{ color: 'var(--cobalt-text)' }}>
                            <strong>{(sheet.utilization * 100).toFixed(1)}%</strong> yield
                          </span>
                          <span style={{ color: 'var(--amber-text)' }}>
                            {formatArea(sheet.wasteArea, workspace.unit)} waste
                          </span>
                          <span style={{ color: 'var(--text-muted)' }}>
                            {sheet.placed.length} pcs
                          </span>
                        </div>
                      </div>

                      {/* Drafting Canvas SVG */}
                      <div className="drafting-canvas p-3 sm:p-4">
                        <CutMapSvg
                          sheet={sheet}
                          unit={workspace.unit}
                          precision={workspace.precision}
                          highlightedStep={highlightedStep}
                          selectedPart={selectedPart}
                          onSelectPart={(p) =>
                            setSelectedPartBySheet((prev) => ({ ...prev, [sheet.index]: p }))
                          }
                        />
                      </div>

                      {/* Click-to-inspect part readout bar */}
                      {selectedPart && (
                        <div
                          className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs"
                          style={{
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--cobalt-soft)',
                          }}
                        >
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--cobalt-text)' }}>
                              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                              {selectedPart.label} (#{selectedPart.instanceIndex})
                            </span>
                            <span className="font-mono-num">
                              Size:{' '}
                              <strong>
                                {formatDimension(selectedPart.w, workspace.unit, workspace.precision)} ×{' '}
                                {formatDimension(selectedPart.h, workspace.unit, workspace.precision)}
                              </strong>
                            </span>
                            <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                              Origin: ({formatDimension(selectedPart.x, workspace.unit, workspace.precision)},{' '}
                              {formatDimension(selectedPart.y, workspace.unit, workspace.precision)})
                            </span>
                            <span className="font-mono-num rounded-[2px] border px-1.5 py-0.5 text-[10px] font-semibold" style={{ borderColor: 'var(--border-strong)' }}>
                              {selectedPart.grainLock ? 'GRAIN LOCKED' : selectedPart.rotated ? 'ROTATED 90°' : 'ROTATE OK'}
                            </span>
                            {(['T', 'B', 'L', 'R'] as const).some((k) => selectedPart.edgeBand[k]) && (
                              <span
                                className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[10px] font-bold"
                                style={{ backgroundColor: 'var(--amber-soft)', color: 'var(--amber-text)' }}
                              >
                                Band:{' '}
                                {(['T', 'B', 'L', 'R'] as const)
                                  .filter((k) => selectedPart.edgeBand[k])
                                  .join(' / ')}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedPartBySheet((prev) => ({ ...prev, [sheet.index]: null }))
                            }
                            className="cursor-pointer text-[11px] font-semibold underline"
                            style={{ color: 'var(--cobalt-text)' }}
                          >
                            Clear
                          </button>
                        </div>
                      )}

                      {/* Cut Sequence & Rip List */}
                      <CutSequencePanel
                        sheet={sheet}
                        unit={workspace.unit}
                        precision={workspace.precision}
                        completedSteps={completedSteps}
                        onToggleStep={(stepNum) => handleToggleStep(sheet.index, stepNum)}
                        highlightedStepNum={highlightedStep?.step ?? null}
                        onHighlightStep={(step) =>
                          setHighlightedStepBySheet((prev) => ({ ...prev, [sheet.index]: step }))
                        }
                      />
                    </article>
                  );
                })
              )
            ) : result1D.boards.length === 0 ? (
              <div className="cad-panel drafting-canvas flex flex-col items-center justify-center p-12 text-center">
                <Layers className="mb-2 h-8 w-8" style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
                <p className="text-sm font-semibold">No linear board layouts generated</p>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Add cuts matching your lumber stock profiles to optimize board lengths.
                </p>
              </div>
            ) : (
              result1D.boards.map((board) => {
                const selectedCut = selectedCutByBoard[board.index] ?? null;
                return (
                  <article key={board.index} className="cad-panel overflow-hidden">
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-subtle)',
                      }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold text-white"
                          style={{ backgroundColor: 'var(--cobalt)' }}
                        >
                          BOARD {board.index + 1}/{result1D.boards.length}
                        </span>
                        <h3 className="text-xs font-bold">{board.stock.name}</h3>
                        <span
                          className="font-mono-num rounded-[2px] border px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                        >
                          {board.stock.profile}
                        </span>
                      </div>
                      <div className="font-mono-num flex items-center gap-3 text-[11px]">
                        <span style={{ color: 'var(--cobalt-text)' }}>
                          <strong>{(board.utilization * 100).toFixed(1)}%</strong> yield
                        </span>
                        <span style={{ color: board.isUsableOffcut ? 'var(--success)' : 'var(--text-muted)' }}>
                          {board.isUsableOffcut ? 'Offcut' : 'Scrap'}:{' '}
                          {formatDimension(board.offcutLength, workspace.unit, workspace.precision)}
                        </span>
                      </div>
                    </div>

                    <div className="drafting-canvas p-3 sm:p-4">
                      <LinearCutSvg
                        board={board}
                        unit={workspace.unit}
                        precision={workspace.precision}
                        selectedCut={selectedCut}
                        onSelectCut={(cut) =>
                          setSelectedCutByBoard((prev) => ({ ...prev, [board.index]: cut }))
                        }
                      />
                    </div>

                    {selectedCut && (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-1.5 text-xs"
                        style={{
                          borderColor: 'var(--border-hairline)',
                          backgroundColor: 'var(--cobalt-soft)',
                        }}
                      >
                        <div className="flex flex-wrap items-center gap-3 font-mono-num">
                          <strong style={{ color: 'var(--cobalt-text)' }}>{selectedCut.label}</strong>
                          <span>Cut Length: <strong>{formatDimension(selectedCut.length, workspace.unit, workspace.precision)}</strong></span>
                          <span>Mark @ <strong>{formatDimension(selectedCut.start, workspace.unit, workspace.precision)}</strong> to <strong>{formatDimension(selectedCut.start + selectedCut.length, workspace.unit, workspace.precision)}</strong></span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedCutByBoard((prev) => ({ ...prev, [board.index]: null }))}
                          className="cursor-pointer text-[11px] font-semibold underline"
                          style={{ color: 'var(--cobalt-text)' }}
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* Clean ink-friendly Shop-Floor Print View */}
      <PrintSheet
        projectName={workspace.projectName}
        mode={workspace.activeMode}
        unit={workspace.unit}
        precision={workspace.precision}
        kerf={workspace.kerf}
        result2D={result2D}
        result1D={result1D}
      />

      <Footer />

      <ExportImportDialog
        open={exportOpen}
        workspace={workspace}
        onClose={() => setExportOpen(false)}
        onImport={(ws) => {
          setWorkspace(ws);
          setSelectedPartBySheet({});
          setHighlightedStepBySheet({});
          setCompletedStepsBySheet({});
          setSelectedCutByBoard({});
        }}
        onReset={() => {
          setWorkspace(createDefaultWorkspace());
          setSelectedPartBySheet({});
          setHighlightedStepBySheet({});
          setCompletedStepsBySheet({});
          setSelectedCutByBoard({});
        }}
      />
    </div>
  );
}

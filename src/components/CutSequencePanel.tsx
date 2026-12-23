import { CheckSquare, Scissors, Square } from 'lucide-react';
import type { CutStep, FractionPrecision, PackedSheet, UnitSystem } from '../types';
import { formatDimension } from '../utils/units';

interface CutSequencePanelProps {
  sheet: PackedSheet;
  unit: UnitSystem;
  precision: FractionPrecision;
  completedSteps: Set<number>;
  onToggleStep: (stepNum: number) => void;
  highlightedStepNum: number | null;
  onHighlightStep: (step: CutStep | null) => void;
}

export function CutSequencePanel({
  sheet,
  unit,
  precision,
  completedSteps,
  onToggleStep,
  highlightedStepNum,
  onHighlightStep,
}: CutSequencePanelProps) {
  const doneCount = sheet.cutSteps.filter((s) => completedSteps.has(s.step)).length;

  return (
    <div
      className="border-t px-3 py-2.5"
      style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Scissors className="h-3.5 w-3.5" style={{ color: 'var(--amber)' }} aria-hidden="true" />
          <h4
            className="font-mono-num text-[11px] font-bold tracking-wider uppercase"
            style={{ color: 'var(--text-primary)' }}
          >
            Cut Sequence &amp; Rip List
          </h4>
        </div>
        <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {doneCount}/{sheet.cutSteps.length} done · hover to highlight line
        </span>
      </div>

      {sheet.cutSteps.length === 0 ? (
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Single full-sheet part — no interior cuts required.
        </p>
      ) : (
        <ol className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {sheet.cutSteps.map((step) => {
            const done = completedSteps.has(step.step);
            const active = highlightedStepNum === step.step;
            return (
              <li
                key={step.step}
                onMouseEnter={() => onHighlightStep(step)}
                onMouseLeave={() => onHighlightStep(null)}
              >
                <button
                  type="button"
                  onClick={() => onToggleStep(step.step)}
                  className="flex w-full cursor-pointer items-start gap-2 rounded-[3px] border px-2 py-1.5 text-left text-xs transition-colors"
                  style={
                    active
                      ? {
                          borderColor: 'var(--amber)',
                          backgroundColor: 'var(--amber-soft)',
                        }
                      : done
                        ? {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-subtle)',
                            opacity: 0.7,
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-canvas)',
                          }
                  }
                >
                  <span className="mt-0.5 shrink-0" style={{ color: done ? 'var(--success)' : 'var(--text-muted)' }}>
                    {done ? (
                      <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="font-mono-num mr-1.5 font-bold" style={{ color: 'var(--cobalt-text)' }}>
                      #{step.step}
                    </span>
                    <span
                      className="font-mono-num mr-1 rounded-[2px] px-1 py-0.5 text-[9px] font-bold uppercase"
                      style={
                        step.orientation === 'rip'
                          ? { backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt-text)' }
                          : { backgroundColor: 'var(--amber-soft)', color: 'var(--amber-text)' }
                      }
                    >
                      {step.orientation}
                    </span>
                    <span
                      className={`font-mono-num font-semibold ${done ? 'line-through' : ''}`}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {formatDimension(step.position, unit, precision)}
                    </span>
                    {step.label && (
                      <span className="ml-1 block truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        → {step.label} ({formatDimension(step.pieceW, unit, precision)} × {formatDimension(step.pieceH, unit, precision)})
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

import { Cpu } from 'lucide-react';
import type { Optimize1DResult, Optimize2DResult, UnitSystem } from '../types';
import { formatArea, formatCurrency, formatLinearTotal } from '../utils/units';

interface StatsStripProps {
  mode: '2d' | '1d';
  unit: UnitSystem;
  result2D: Optimize2DResult;
  result1D: Optimize1DResult;
}

export function StatsStrip({ mode, unit, result2D, result1D }: StatsStripProps) {
  if (mode === '2d') {
    const utilPct = (result2D.utilization * 100).toFixed(1);
    return (
      <section aria-label="2D Optimization summary" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
        <MetricCard
          label="Sheet Yield"
          value={`${utilPct}%`}
          sub={`${formatArea(result2D.totalUsedArea, unit)} used`}
          accent="cobalt"
          progress={result2D.utilization * 100}
        />
        <MetricCard
          label="Waste Area"
          value={formatArea(result2D.totalWasteArea, unit)}
          sub={`of ${formatArea(result2D.totalStockArea, unit)}`}
          accent="amber"
        />
        <MetricCard
          label="Sheets Req."
          value={String(result2D.sheets.length)}
          sub={result2D.unplaced.length > 0 ? `${result2D.unplaced.reduce((s, u) => s + u.quantity, 0)} unplaced` : 'All parts fit'}
          accent={result2D.unplaced.length > 0 ? 'danger' : 'default'}
        />
        <MetricCard
          label="Board Feet"
          value={`${result2D.totalBoardFeet.toFixed(1)} BF`}
          sub="Nominal total"
          accent="default"
        />
        <MetricCard
          label="Est. Cost"
          value={formatCurrency(result2D.totalCost)}
          sub="Sheet stock only"
          accent="default"
        />
        <div className="cad-panel flex flex-col justify-between p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono-num text-[10px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              Best Packer
            </span>
            <Cpu className="h-3.5 w-3.5" style={{ color: 'var(--cobalt)' }} aria-hidden="true" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono-num text-base font-bold" style={{ color: 'var(--cobalt-text)' }}>
              {result2D.heuristicUsed}
            </span>
            <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
              {result2D.sortRuleUsed}/{result2D.splitRuleUsed}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {result2D.candidates.map((c) => {
              const isWinner = c.heuristic === result2D.heuristicUsed;
              return (
                <span
                  key={c.heuristic}
                  className="font-mono-num rounded-[2px] border px-1 py-0.5 text-[9px] font-semibold"
                  style={
                    isWinner
                      ? {
                          borderColor: 'var(--cobalt)',
                          backgroundColor: 'var(--cobalt-soft)',
                          color: 'var(--cobalt-text)',
                        }
                      : {
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-muted)',
                        }
                  }
                >
                  {c.heuristic} {(c.utilization * 100).toFixed(0)}%
                </span>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  const utilPct = (result1D.utilization * 100).toFixed(1);
  return (
    <section aria-label="1D Optimization summary" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
      <MetricCard
        label="Lumber Yield"
        value={`${utilPct}%`}
        sub={`${formatLinearTotal(result1D.totalUsedLength, unit)} cut`}
        accent="cobalt"
        progress={result1D.utilization * 100}
      />
      <MetricCard
        label="Boards Req."
        value={String(result1D.boards.length)}
        sub={result1D.unplaced.length > 0 ? `${result1D.unplaced.reduce((s, u) => s + u.quantity, 0)} unplaced` : 'All cuts fit'}
        accent={result1D.unplaced.length > 0 ? 'danger' : 'default'}
      />
      <MetricCard
        label="Usable Offcut"
        value={formatLinearTotal(result1D.usableOffcutLength, unit)}
        sub="Saved for reuse"
        accent="success"
      />
      <MetricCard
        label="Scrap + Kerf"
        value={formatLinearTotal(result1D.totalWasteLength - result1D.usableOffcutLength, unit)}
        sub={`of ${formatLinearTotal(result1D.totalStockLength, unit)}`}
        accent="amber"
      />
      <MetricCard
        label="Est. Cost"
        value={formatCurrency(result1D.totalCost)}
        sub="Lumber total"
        accent="default"
      />
      <div className="cad-panel flex flex-col justify-between p-2.5">
        <div className="flex items-center justify-between gap-1">
          <span className="font-mono-num text-[10px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
            Algorithm
          </span>
          <Cpu className="h-3.5 w-3.5" style={{ color: 'var(--cobalt)' }} aria-hidden="true" />
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="font-mono-num text-base font-bold" style={{ color: 'var(--cobalt-text)' }}>
            {result1D.heuristicUsed}
          </span>
          <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
            auto-selected
          </span>
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {result1D.candidates.map((c) => {
            const isWinner = c.heuristic === result1D.heuristicUsed;
            return (
              <span
                key={c.heuristic}
                className="font-mono-num rounded-[2px] border px-1.5 py-0.5 text-[9px] font-semibold"
                style={
                  isWinner
                    ? {
                        borderColor: 'var(--cobalt)',
                        backgroundColor: 'var(--cobalt-soft)',
                        color: 'var(--cobalt-text)',
                      }
                    : {
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-muted)',
                      }
                }
              >
                {c.heuristic}: {c.boardCount} bd ({(c.utilization * 100).toFixed(0)}%)
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function MetricCard({
  label,
  value,
  sub,
  accent,
  progress,
}: {
  label: string;
  value: string;
  sub: string;
  accent: 'default' | 'cobalt' | 'amber' | 'danger' | 'success';
  progress?: number;
}) {
  const valueColor =
    accent === 'cobalt'
      ? 'var(--cobalt-text)'
      : accent === 'amber'
        ? 'var(--amber-text)'
        : accent === 'danger'
          ? 'var(--danger)'
          : accent === 'success'
            ? 'var(--success)'
            : 'var(--text-primary)';

  return (
    <div className="cad-panel flex flex-col justify-between p-2.5">
      <div
        className="font-mono-num text-[10px] font-semibold tracking-wider uppercase"
        style={{ color: 'var(--text-muted)' }}
      >
        {label}
      </div>
      <div className="font-mono-num mt-1 text-lg font-bold leading-tight" style={{ color: valueColor }}>
        {value}
      </div>
      {progress !== undefined ? (
        <div className="mt-1.5 flex items-center gap-2">
          <progress
            value={Math.max(0, Math.min(100, progress))}
            max={100}
            aria-label={label}
            className="h-1.5 w-full overflow-hidden rounded-[2px]"
          />
        </div>
      ) : (
        <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {sub}
        </div>
      )}
    </div>
  );
}

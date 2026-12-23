import type {
  FractionPrecision,
  Optimize1DResult,
  Optimize2DResult,
  OptimizerMode,
  UnitSystem,
} from '../types';
import { formatArea, formatCurrency, formatDimension, formatLinearTotal } from '../utils/units';
import { CutMapSvg } from './CutMapSvg';
import { LinearCutSvg } from './LinearCutSvg';

interface PrintSheetProps {
  projectName: string;
  mode: OptimizerMode;
  unit: UnitSystem;
  precision: FractionPrecision;
  kerf: number;
  result2D: Optimize2DResult;
  result1D: Optimize1DResult;
}

export function PrintSheet({
  projectName,
  mode,
  unit,
  precision,
  kerf,
  result2D,
  result1D,
}: PrintSheetProps) {
  const dateStr = new Date().toLocaleDateString();

  return (
    <div className="print-only text-black">
      {/* Header Title Block */}
      <div className="mb-4 flex items-end justify-between border-b-2 border-black pb-2">
        <div>
          <div className="font-mono-num text-[10px] font-bold tracking-widest uppercase">
            ShopBench — Shop-Floor Cut Sheet
          </div>
          <h1 className="text-xl font-bold">{projectName}</h1>
        </div>
        <div className="font-mono-num text-right text-[11px]">
          <div>
            Mode: <strong>{mode === '2d' ? '2D Sheet Goods' : '1D Linear Lumber'}</strong> · Kerf:{' '}
            <strong>{formatDimension(kerf, unit, precision, { mmDecimals: 1 })}</strong>
          </div>
          <div>
            {mode === '2d'
              ? `${result2D.sheets.length} sheets · ${(result2D.utilization * 100).toFixed(1)}% yield · Est. ${formatCurrency(result2D.totalCost)}`
              : `${result1D.boards.length} boards · ${(result1D.utilization * 100).toFixed(1)}% yield · Est. ${formatCurrency(result1D.totalCost)}`}
          </div>
          <div className="text-[10px] text-gray-600">Printed {dateStr}</div>
        </div>
      </div>

      {mode === '2d' ? (
        <div>
          {result2D.sheets.map((sheet, idx) => (
            <div
              key={sheet.index}
              className={`print-sheet-page border border-black p-3 ${idx < result2D.sheets.length - 1 ? 'print-page-break' : ''}`}
            >
              <div className="mb-2 flex items-center justify-between border-b border-gray-400 pb-1">
                <span className="font-mono-num text-sm font-bold">
                  SHEET {sheet.index + 1} OF {result2D.sheets.length} — {sheet.stock.name}
                </span>
                <span className="font-mono-num text-xs">
                  {formatDimension(sheet.stock.length, unit, precision)} × {formatDimension(sheet.stock.width, unit, precision)} · Yield {(sheet.utilization * 100).toFixed(1)}% · Waste {formatArea(sheet.wasteArea, unit)}
                </span>
              </div>

              <CutMapSvg sheet={sheet} unit={unit} precision={precision} printMode />

              {/* Compact Parts Checklist & Cut Sequence */}
              <div className="mt-3 grid grid-cols-2 gap-4 border-t border-gray-400 pt-2 text-[10px]">
                <div>
                  <h2 className="font-mono-num mb-1 font-bold uppercase">Parts On This Sheet ({sheet.placed.length})</h2>
                  <table className="w-full border-collapse">
                    <tbody>
                      {sheet.placed.map((p) => {
                        const bands = (['T', 'B', 'L', 'R'] as const).filter((k) => p.edgeBand[k]).join('/');
                        return (
                          <tr key={`${p.partId}-${p.instanceIndex}`} className="border-b border-gray-200">
                            <td className="w-4 py-0.5 font-mono-num">[ ]</td>
                            <td className="py-0.5 font-semibold">{p.label}</td>
                            <td className="py-0.5 text-right font-mono-num">
                              {formatDimension(p.w, unit, precision)} × {formatDimension(p.h, unit, precision)}
                            </td>
                            <td className="py-0.5 pl-2 text-right font-mono-num text-gray-600">
                              {p.grainLock ? 'GRAIN' : p.rotated ? 'ROT 90°' : ''}
                              {bands ? ` EB:${bands}` : ''}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h2 className="font-mono-num mb-1 font-bold uppercase">Cut Sequence ({sheet.cutSteps.length} steps)</h2>
                  <ol className="space-y-0.5 font-mono-num">
                    {sheet.cutSteps.map((s) => (
                      <li key={s.step} className="border-b border-gray-200 py-0.5">
                        [ ] #{s.step} {s.orientation.toUpperCase()} @ {formatDimension(s.position, unit, precision)}
                        {s.label ? ` → ${s.label}` : ''}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="font-mono-num mb-2 text-[11px]">
            Total Stock: {formatLinearTotal(result1D.totalStockLength, unit)} · Cut Length:{' '}
            {formatLinearTotal(result1D.totalUsedLength, unit)} · Usable Offcut:{' '}
            {formatLinearTotal(result1D.usableOffcutLength, unit)}
          </div>
          {result1D.boards.map((board) => (
            <div key={board.index} className="print-sheet-page border border-black p-2.5">
              <div className="mb-1 flex items-center justify-between text-xs font-bold font-mono-num">
                <span>
                  BOARD {board.index + 1} — {board.stock.name} ({board.stock.profile})
                </span>
                <span>
                  {formatDimension(board.stock.length, unit, precision)} · {(board.utilization * 100).toFixed(1)}% yield
                </span>
              </div>
              <LinearCutSvg board={board} unit={unit} precision={precision} printMode />
              <div className="mt-1.5 flex flex-wrap gap-3 font-mono-num text-[10px]">
                {board.cuts.map((c) => (
                  <span key={`${c.partId}-${c.instanceIndex}`}>
                    [ ] {c.label}: <strong>{formatDimension(c.length, unit, precision)}</strong>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

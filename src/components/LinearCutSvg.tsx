import { useId } from 'react';
import type {
  FractionPrecision,
  PackedBoard,
  PlacedLinearCut,
  UnitSystem,
} from '../types';
import { formatDimension, formatFeetInches } from '../utils/units';

interface LinearCutSvgProps {
  board: PackedBoard;
  unit: UnitSystem;
  precision: FractionPrecision;
  selectedCut?: PlacedLinearCut | null;
  onSelectCut?: (cut: PlacedLinearCut | null) => void;
  printMode?: boolean;
}

export function LinearCutSvg({
  board,
  unit,
  precision,
  selectedCut,
  onSelectCut,
  printMode = false,
}: LinearCutSvgProps) {
  const usableHatchId = useId();
  const scrapHatchId = useId();

  const stockLen = board.stock.length;
  const maxW = 840;
  const padX = 20;
  const padTop = 28;
  const barH = 54;
  const padBottom = 26;

  const scale = maxW / stockLen;
  const vbW = maxW + padX * 2;
  const vbH = padTop + barH + padBottom;

  const tickStep = unit === 'mm' ? 300 / 25.4 : 12; // 1 ft or 300 mm ticks
  const ticks: number[] = [];
  for (let pos = 0; pos <= stockLen + 1e-6; pos += tickStep) {
    ticks.push(Math.min(pos, stockLen));
  }
  if (stockLen - ticks[ticks.length - 1] > 2) {
    ticks.push(stockLen);
  }

  const activeKey = selectedCut ? `${selectedCut.partId}-${selectedCut.instanceIndex}` : null;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        role="img"
        aria-label={`Board ${board.index + 1}: ${board.stock.name}, ${board.cuts.length} cuts, ${(board.utilization * 100).toFixed(1)}% utilized`}
        className="block h-auto w-full select-none"
        onClick={(e) => {
          if (e.target === e.currentTarget && onSelectCut) onSelectCut(null);
        }}
      >
        <defs>
          <pattern
            id={usableHatchId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="8" height="8" fill={printMode ? '#ecfdf5' : 'rgba(15, 118, 110, 0.14)'} />
            <line x1="0" y1="0" x2="0" y2="8" stroke={printMode ? '#0f766e' : '#14b8a6'} strokeWidth="1.5" />
          </pattern>
          <pattern
            id={scrapHatchId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-45)"
          >
            <rect width="8" height="8" fill={printMode ? '#f3f4f6' : 'var(--waste-bg)'} />
            <line x1="0" y1="0" x2="0" y2="8" stroke={printMode ? '#9ca3af' : 'var(--waste-stripe)'} strokeWidth="2" />
          </pattern>
        </defs>

        {/* Top ruler ticks */}
        <g stroke={printMode ? '#374151' : 'var(--text-muted)'} strokeWidth="1">
          <line x1={padX} y1={padTop - 8} x2={padX + maxW} y2={padTop - 8} strokeOpacity="0.5" />
          {ticks.map((pos, i) => {
            const x = padX + pos * scale;
            return (
              <g key={`tick-${i}`}>
                <line x1={x} y1={padTop - 12} x2={x} y2={padTop - 4} />
                <text
                  x={x}
                  y={padTop - 15}
                  textAnchor={i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle'}
                  stroke="none"
                  fill={printMode ? '#111827' : 'var(--text-muted)'}
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                  fontWeight={i === 0 || i === ticks.length - 1 ? '700' : '500'}
                >
                  {formatFeetInches(pos, unit, precision)}
                </text>
              </g>
            );
          })}
        </g>

        {/* Board substrate */}
        <rect
          x={padX}
          y={padTop}
          width={maxW}
          height={barH}
          fill={printMode ? '#111827' : '#08101f'}
          stroke={printMode ? '#000000' : 'var(--sheet-outline)'}
          strokeWidth="1.5"
        />

        {/* Cut segments */}
        {board.cuts.map((cut) => {
          const cx = padX + cut.start * scale;
          const cw = Math.max(2, cut.length * scale);
          const key = `${cut.partId}-${cut.instanceIndex}`;
          const isSelected = activeKey === key;
          const showLabel = cw >= 52;
          const showLen = cw >= 32;

          return (
            <g
              key={key}
              className={onSelectCut ? 'cursor-pointer' : undefined}
              onClick={() => onSelectCut && onSelectCut(isSelected ? null : cut)}
            >
              <rect
                x={cx}
                y={padTop}
                width={cw}
                height={barH}
                fill={printMode ? '#f8fafc' : cut.color}
                stroke={isSelected ? '#facc15' : printMode ? '#000000' : '#0b1526'}
                strokeWidth={isSelected ? 2.5 : 1}
              />
              {showLabel && (
                <text
                  x={cx + cw / 2}
                  y={padTop + 23}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill={printMode ? '#000000' : '#ffffff'}
                  pointerEvents="none"
                >
                  {cut.label.length > Math.floor(cw / 6.5)
                    ? `${cut.label.slice(0, Math.max(4, Math.floor(cw / 7.5)))}…`
                    : cut.label}
                </text>
              )}
              {showLen && (
                <text
                  x={cx + cw / 2}
                  y={padTop + (showLabel ? 39 : 31)}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                  fill={printMode ? '#1f2937' : 'rgba(255,255,255,0.92)'}
                  pointerEvents="none"
                >
                  {formatDimension(cut.length, unit, precision)}
                </text>
              )}
              <title>
                {`${cut.label} — ${formatDimension(cut.length, unit, precision)} (start @ ${formatDimension(cut.start, unit, precision)})`}
              </title>
            </g>
          );
        })}

        {/* Remaining Offcut / Scrap */}
        {board.offcutLength > 0.01 && (() => {
          const ox = padX + (stockLen - board.offcutLength) * scale;
          const ow = Math.max(2, board.offcutLength * scale);
          const showOffcutText = ow >= 48;
          return (
            <g>
              <rect
                x={ox}
                y={padTop}
                width={ow}
                height={barH}
                fill={`url(#${board.isUsableOffcut ? usableHatchId : scrapHatchId})`}
                stroke={board.isUsableOffcut ? '#0f766e' : printMode ? '#6b7280' : 'var(--border-strong)'}
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              {showOffcutText && (
                <>
                  <text
                    x={ox + ow / 2}
                    y={padTop + 23}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="700"
                    fontFamily="var(--font-mono)"
                    fill={board.isUsableOffcut ? (printMode ? '#0f766e' : 'var(--success)') : printMode ? '#4b5563' : 'var(--text-muted)'}
                  >
                    {board.isUsableOffcut ? 'OFFCUT' : 'SCRAP'}
                  </text>
                  <text
                    x={ox + ow / 2}
                    y={padTop + 38}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="var(--font-mono)"
                    fill={board.isUsableOffcut ? (printMode ? '#0f766e' : 'var(--success)') : printMode ? '#4b5563' : 'var(--text-muted)'}
                  >
                    {formatDimension(board.offcutLength, unit, precision)}
                  </text>
                </>
              )}
            </g>
          );
        })()}

        {/* Bottom summary note */}
        <text
          x={padX}
          y={padTop + barH + 17}
          fontSize="9.5"
          fontFamily="var(--font-mono)"
          fill={printMode ? '#374151' : 'var(--text-muted)'}
        >
          Used {formatDimension(board.usedLength, unit, precision)} · Kerf {formatDimension(board.kerfLoss, unit, precision, { mmDecimals: 1 })} ·{' '}
          {board.isUsableOffcut ? 'Save offcut' : 'Scrap'} {formatDimension(board.offcutLength, unit, precision)}
        </text>
        <text
          x={padX + maxW}
          y={padTop + barH + 17}
          textAnchor="end"
          fontSize="9.5"
          fontWeight="700"
          fontFamily="var(--font-mono)"
          fill={printMode ? '#111827' : 'var(--cobalt-text)'}
        >
          {(board.utilization * 100).toFixed(1)}% yield
        </text>
      </svg>
    </div>
  );
}

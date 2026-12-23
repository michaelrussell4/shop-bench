import { useId } from 'react';
import type {
  CutStep,
  FractionPrecision,
  PackedSheet,
  PlacedPart,
  UnitSystem,
} from '../types';
import { formatArea, formatDimension } from '../utils/units';

interface CutMapSvgProps {
  sheet: PackedSheet;
  unit: UnitSystem;
  precision: FractionPrecision;
  highlightedStep?: CutStep | null;
  selectedPart?: PlacedPart | null;
  onSelectPart?: (part: PlacedPart | null) => void;
  printMode?: boolean;
}

export function CutMapSvg({
  sheet,
  unit,
  precision,
  highlightedStep,
  selectedPart,
  onSelectPart,
  printMode = false,
}: CutMapSvgProps) {
  const hatchId = useId();
  const sheetW = sheet.stock.length;
  const sheetH = sheet.stock.width;

  // Compute proportional pixel scale so 48×96 sits cleanly in a crisp viewBox
  const maxRenderW = 840;
  const padLeft = 56;
  const padTop = 44;
  const padRight = 24;
  const padBottom = 24;

  const scale = maxRenderW / sheetW;
  const drawW = sheetW * scale;
  const drawH = sheetH * scale;
  const vbW = drawW + padLeft + padRight;
  const vbH = drawH + padTop + padBottom;

  const dimStroke = printMode ? '#111827' : 'var(--dim-line)';
  const outlineStroke = printMode ? '#000000' : 'var(--sheet-outline)';
  const boardFill = printMode ? '#ffffff' : 'var(--sheet-board)';
  const wasteBg = printMode ? '#f3f4f6' : 'var(--waste-bg)';
  const wasteStripe = printMode ? '#9ca3af' : 'var(--waste-stripe)';
  const bandColor = printMode ? '#000000' : '#facc15';

  const activeKey = selectedPart ? `${selectedPart.partId}-${selectedPart.instanceIndex}` : null;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        role="img"
        aria-label={`Cut diagram for sheet ${sheet.index + 1}: ${sheet.stock.name}, ${formatDimension(sheetW, unit, precision)} by ${formatDimension(sheetH, unit, precision)}`}
        className="mx-auto block h-auto w-full select-none"
        style={{ maxWidth: printMode ? '100%' : `${Math.round(vbW)}px` }}
        onClick={(e) => {
          if (e.target === e.currentTarget && onSelectPart) onSelectPart(null);
        }}
      >
        <defs>
          <pattern
            id={hatchId}
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="10" height="10" fill={wasteBg} />
            <line x1="0" y1="0" x2="0" y2="10" stroke={wasteStripe} strokeWidth="2.2" />
          </pattern>
        </defs>

        {/* Top horizontal dimension line */}
        <g stroke={dimStroke} strokeWidth="1" fill={dimStroke}>
          <line x1={padLeft} y1={padTop - 26} x2={padLeft} y2={padTop - 6} strokeOpacity="0.6" />
          <line x1={padLeft + drawW} y1={padTop - 26} x2={padLeft + drawW} y2={padTop - 6} strokeOpacity="0.6" />
          <line x1={padLeft} y1={padTop - 16} x2={padLeft + drawW} y2={padTop - 16} />
          {/* Ticks */}
          <line x1={padLeft - 3} y1={padTop - 13} x2={padLeft + 3} y2={padTop - 19} strokeWidth="1.4" />
          <line
            x1={padLeft + drawW - 3}
            y1={padTop - 13}
            x2={padLeft + drawW + 3}
            y2={padTop - 19}
            strokeWidth="1.4"
          />
          <rect
            x={padLeft + drawW / 2 - 48}
            y={padTop - 26}
            width={96}
            height={18}
            fill={printMode ? '#ffffff' : 'var(--bg-subtle)'}
            stroke="none"
          />
          <text
            x={padLeft + drawW / 2}
            y={padTop - 13}
            textAnchor="middle"
            stroke="none"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            {formatDimension(sheetW, unit, precision)}
          </text>
        </g>

        {/* Left vertical dimension line */}
        <g stroke={dimStroke} strokeWidth="1" fill={dimStroke}>
          <line x1={padLeft - 28} y1={padTop} x2={padLeft - 6} y2={padTop} strokeOpacity="0.6" />
          <line x1={padLeft - 28} y1={padTop + drawH} x2={padLeft - 6} y2={padTop + drawH} strokeOpacity="0.6" />
          <line x1={padLeft - 18} y1={padTop} x2={padLeft - 18} y2={padTop + drawH} />
          <line x1={padLeft - 21} y1={padTop + 3} x2={padLeft - 15} y2={padTop - 3} strokeWidth="1.4" />
          <line
            x1={padLeft - 21}
            y1={padTop + drawH + 3}
            x2={padLeft - 15}
            y2={padTop + drawH - 3}
            strokeWidth="1.4"
          />
          <text
            x={padLeft - 24}
            y={padTop + drawH / 2}
            textAnchor="middle"
            stroke="none"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            transform={`rotate(-90 ${padLeft - 24} ${padTop + drawH / 2})`}
          >
            {formatDimension(sheetH, unit, precision)}
          </text>
        </g>

        {/* Sheet substrate (shows dark kerf background where parts aren't placed) */}
        <rect
          x={padLeft}
          y={padTop}
          width={drawW}
          height={drawH}
          fill={boardFill}
          stroke={outlineStroke}
          strokeWidth="2"
        />

        {/* Hatched waste / offcut zones */}
        {sheet.wasteRects.map((rect, idx) => {
          const rx = padLeft + rect.x * scale;
          const ry = padTop + rect.y * scale;
          const rw = rect.w * scale;
          const rh = rect.h * scale;
          const showLabel = rw >= 68 && rh >= 30;
          return (
            <g key={`waste-${idx}`}>
              <rect
                x={rx}
                y={ry}
                width={rw}
                height={rh}
                fill={`url(#${hatchId})`}
                stroke={printMode ? '#6b7280' : 'var(--border-strong)'}
                strokeWidth="0.75"
                strokeDasharray="4 3"
              />
              {showLabel && (
                <g pointerEvents="none">
                  <text
                    x={rx + rw / 2}
                    y={ry + rh / 2 - 4}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fill={printMode ? '#374151' : 'var(--text-muted)'}
                    fontFamily="var(--font-mono)"
                  >
                    OFFCUT
                  </text>
                  <text
                    x={rx + rw / 2}
                    y={ry + rh / 2 + 9}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill={printMode ? '#374151' : 'var(--text-muted)'}
                    fontFamily="var(--font-mono)"
                  >
                    {formatDimension(rect.w, unit, precision)} × {formatDimension(rect.h, unit, precision)}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Placed Parts */}
        {sheet.placed.map((part) => {
          const px = padLeft + part.x * scale;
          const py = padTop + part.y * scale;
          const pw = part.w * scale;
          const ph = part.h * scale;
          const key = `${part.partId}-${part.instanceIndex}`;
          const isSelected = activeKey === key;

          const minDim = Math.min(pw, ph);
          const showTitle = pw >= 44 && ph >= 24;
          const showDims = pw >= 58 && ph >= 38;
          const showGrain = part.grainLock && pw >= 36 && ph >= 20;
          const titleFontSize = Math.max(9, Math.min(13, minDim * 0.16, pw / Math.max(6, part.label.length * 0.72)));
          const dimsFontSize = Math.max(8.5, Math.min(11, titleFontSize - 1));

          const partFill = printMode ? '#f8fafc' : part.color;
          const textFill = printMode ? '#000000' : '#ffffff';
          const subTextFill = printMode ? '#1f2937' : 'rgba(255,255,255,0.92)';

          return (
            <g
              key={key}
              className={onSelectPart ? 'cursor-pointer' : undefined}
              onClick={() => onSelectPart && onSelectPart(isSelected ? null : part)}
              role={onSelectPart ? 'button' : undefined}
              tabIndex={onSelectPart ? 0 : undefined}
              aria-label={`${part.label}: ${formatDimension(part.w, unit, precision)} by ${formatDimension(part.h, unit, precision)}${part.rotated ? ', rotated 90 degrees' : ''}${part.grainLock ? ', grain locked' : ''}`}
              onKeyDown={(e) => {
                if (!onSelectPart) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPart(isSelected ? null : part);
                }
              }}
            >
              <rect
                x={px}
                y={py}
                width={pw}
                height={ph}
                fill={partFill}
                fillOpacity={printMode ? 1 : isSelected ? 1 : 0.9}
                stroke={isSelected ? '#facc15' : printMode ? '#000000' : '#0b1526'}
                strokeWidth={isSelected ? 3 : printMode ? 1.5 : 1.1}
              />

              {/* Subtle edge-banding markers on T / B / L / R */}
              {part.edgeBand.T && (
                <line x1={px + 2} y1={py + 2.5} x2={px + pw - 2} y2={py + 2.5} stroke={bandColor} strokeWidth={printMode ? 3 : 3.5} />
              )}
              {part.edgeBand.B && (
                <line x1={px + 2} y1={py + ph - 2.5} x2={px + pw - 2} y2={py + ph - 2.5} stroke={bandColor} strokeWidth={printMode ? 3 : 3.5} />
              )}
              {part.edgeBand.L && (
                <line x1={px + 2.5} y1={py + 2} x2={px + 2.5} y2={py + ph - 2} stroke={bandColor} strokeWidth={printMode ? 3 : 3.5} />
              )}
              {part.edgeBand.R && (
                <line x1={px + pw - 2.5} y1={py + 2} x2={px + pw - 2.5} y2={py + ph - 2} stroke={bandColor} strokeWidth={printMode ? 3 : 3.5} />
              )}

              {/* Subtle horizontal grain-direction arrow */}
              {showGrain && (
                <g opacity={printMode ? 0.45 : 0.4} pointerEvents="none">
                  <line
                    x1={px + Math.min(18, pw * 0.14)}
                    y1={py + ph - Math.min(11, ph * 0.18)}
                    x2={px + pw - Math.min(18, pw * 0.14)}
                    y2={py + ph - Math.min(11, ph * 0.18)}
                    stroke={textFill}
                    strokeWidth="1"
                  />
                  <polyline
                    points={`${px + pw - Math.min(18, pw * 0.14) - 4},${py + ph - Math.min(11, ph * 0.18) - 3} ${px + pw - Math.min(18, pw * 0.14)},${py + ph - Math.min(11, ph * 0.18)} ${px + pw - Math.min(18, pw * 0.14) - 4},${py + ph - Math.min(11, ph * 0.18) + 3}`}
                    fill="none"
                    stroke={textFill}
                    strokeWidth="1"
                  />
                </g>
              )}

              {/* Part Label */}
              {showTitle && (
                <text
                  x={px + pw / 2}
                  y={py + ph / 2 + (showDims ? -3 : 4)}
                  textAnchor="middle"
                  fontSize={titleFontSize}
                  fontWeight="700"
                  fill={textFill}
                  pointerEvents="none"
                >
                  {part.label.length > Math.floor(pw / 7.5) && pw < 110
                    ? `${part.label.slice(0, Math.max(4, Math.floor(pw / 8.2)))}…`
                    : part.label}
                </text>
              )}

              {/* Exact Fractional Dimensions */}
              {showDims && (
                <text
                  x={px + pw / 2}
                  y={py + ph / 2 + titleFontSize + 1}
                  textAnchor="middle"
                  fontSize={dimsFontSize}
                  fontWeight="600"
                  fill={subTextFill}
                  fontFamily="var(--font-mono)"
                  pointerEvents="none"
                >
                  {formatDimension(part.w, unit, precision)} × {formatDimension(part.h, unit, precision)}
                  {part.rotated ? ' ↻' : ''}
                </text>
              )}

              <title>
                {`${part.label} (#${part.instanceIndex}) — ${formatDimension(part.w, unit, precision)} × ${formatDimension(part.h, unit, precision)}${part.rotated ? ' (Rotated 90°)' : ''}${part.grainLock ? ' [Grain Locked]' : ''} • At (${formatDimension(part.x, unit, precision)}, ${formatDimension(part.y, unit, precision)})`}
              </title>
            </g>
          );
        })}

        {/* Highlighted cut line from Cut Sequence checklist */}
        {highlightedStep && (
          <g pointerEvents="none">
            <line
              x1={padLeft + highlightedStep.x1 * scale}
              y1={padTop + highlightedStep.y1 * scale}
              x2={padLeft + highlightedStep.x2 * scale}
              y2={padTop + highlightedStep.y2 * scale}
              stroke="#facc15"
              strokeWidth="4.5"
              strokeDasharray="8 4"
            />
            <line
              x1={padLeft + highlightedStep.x1 * scale}
              y1={padTop + highlightedStep.y1 * scale}
              x2={padLeft + highlightedStep.x2 * scale}
              y2={padTop + highlightedStep.y2 * scale}
              stroke="#0b1526"
              strokeWidth="1.5"
              strokeDasharray="8 4"
            />
            <circle
              cx={padLeft + ((highlightedStep.x1 + highlightedStep.x2) / 2) * scale}
              cy={padTop + ((highlightedStep.y1 + highlightedStep.y2) / 2) * scale}
              r="11"
              fill="#d97706"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={padLeft + ((highlightedStep.x1 + highlightedStep.x2) / 2) * scale}
              y={padTop + ((highlightedStep.y1 + highlightedStep.y2) / 2) * scale + 4}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              fill="#ffffff"
              fontFamily="var(--font-mono)"
            >
              {highlightedStep.step}
            </text>
          </g>
        )}

        {/* Outer Sheet Frame Redraw for razor crisp edges */}
        <rect
          x={padLeft}
          y={padTop}
          width={drawW}
          height={drawH}
          fill="none"
          stroke={outlineStroke}
          strokeWidth="2"
          pointerEvents="none"
        />

        {/* Subtle grain direction legend in bottom-right margin */}
        <text
          x={padLeft + drawW}
          y={padTop + drawH + 15}
          textAnchor="end"
          fontSize="9.5"
          fontFamily="var(--font-mono)"
          fill={printMode ? '#4b5563' : 'var(--text-muted)'}
        >
          GRAIN → · Yield {(sheet.utilization * 100).toFixed(1)}% · Waste {formatArea(sheet.wasteArea, unit)}
        </text>
      </svg>
    </div>
  );
}

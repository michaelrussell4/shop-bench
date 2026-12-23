import { Copy, Lock, LockOpen, Plus, Trash2 } from 'lucide-react';
import { getPartColor } from '../optimizer/guillotine2d';
import type {
  EdgeBandKey,
  FractionPrecision,
  SheetPart,
  SheetStock,
  UnitSystem,
} from '../types';
import { DimensionInput } from './DimensionInput';

interface SheetPartsEditorProps {
  parts: SheetPart[];
  stocks: SheetStock[];
  unit: UnitSystem;
  precision: FractionPrecision;
  onChange: (parts: SheetPart[]) => void;
}

const EDGE_KEYS: EdgeBandKey[] = ['T', 'B', 'L', 'R'];

export function SheetPartsEditor({
  parts,
  stocks,
  unit,
  precision,
  onChange,
}: SheetPartsEditorProps) {
  const updatePart = (id: string, patch: Partial<SheetPart>) => {
    onChange(parts.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const toggleEdge = (part: SheetPart, key: EdgeBandKey) => {
    updatePart(part.id, {
      edgeBand: {
        ...part.edgeBand,
        [key]: !part.edgeBand[key],
      },
    });
  };

  const addPart = () => {
    const id = `part-${Date.now()}`;
    onChange([
      ...parts,
      {
        id,
        label: `Panel ${parts.length + 1}`,
        length: 24,
        width: 12,
        quantity: 1,
        stockId: stocks[0]?.id ?? 'any',
        grainLock: false,
        edgeBand: { T: false, B: false, L: false, R: false },
      },
    ]);
  };

  const duplicatePart = (part: SheetPart) => {
    const copy: SheetPart = {
      ...part,
      id: `part-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: `${part.label} Copy`,
      edgeBand: { ...part.edgeBand },
    };
    const idx = parts.findIndex((p) => p.id === part.id);
    const next = [...parts];
    next.splice(idx + 1, 0, copy);
    onChange(next);
  };

  const removePart = (id: string) => {
    onChange(parts.filter((p) => p.id !== id));
  };

  const totalCount = parts.reduce((s, p) => s + Math.max(0, Math.floor(p.quantity)), 0);

  return (
    <section className="cad-panel overflow-hidden">
      <div
        className="flex items-center justify-between gap-2 border-b px-3 py-2"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <h2 className="font-mono-num text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--text-primary)' }}>
            Cut List Parts
          </h2>
          <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
            ({parts.length} rows · {totalCount} pcs)
          </span>
        </div>
        <button type="button" onClick={addPart} className="cad-btn cad-btn-primary py-1 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Part</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr
              className="font-mono-num border-b text-[10px] tracking-wider uppercase"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
            >
              <th className="px-2 py-1.5 font-semibold">Part Label</th>
              <th className="px-1 py-1.5 font-semibold">Len ({unit})</th>
              <th className="px-1 py-1.5 font-semibold">Wid ({unit})</th>
              <th className="px-1 py-1.5 font-semibold">Qty</th>
              <th className="px-1 py-1.5 font-semibold" title="Lock grain direction along sheet length (prevent 90° rotation)">
                Grain
              </th>
              <th className="px-1 py-1.5 font-semibold" title="Edge banding edges (Top / Bottom / Left / Right)">
                Band
              </th>
              <th className="px-1 py-1.5 font-semibold">Stock</th>
              <th className="w-14 px-1 py-1.5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {parts.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  No parts in cut list. Click &ldquo;Add Part&rdquo; or load a starter preset.
                </td>
              </tr>
            ) : (
              parts.map((part, idx) => {
                const color = getPartColor(idx, part.color);
                return (
                  <tr
                    key={part.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="inline-block h-3 w-3 shrink-0 rounded-[2px] border border-black/20"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          aria-label="Part label"
                          value={part.label}
                          onChange={(e) => updatePart(part.id, { label: e.target.value })}
                          className="cad-input w-full min-w-[96px] py-1 text-xs font-medium"
                        />
                      </div>
                    </td>
                    <td className="px-1 py-1.5">
                      <DimensionInput
                        value={part.length}
                        unit={unit}
                        precision={precision}
                        onChange={(v) => updatePart(part.id, { length: v })}
                        ariaLabel={`${part.label} length`}
                        className="w-[66px] py-1 text-xs"
                      />
                    </td>
                    <td className="px-1 py-1.5">
                      <DimensionInput
                        value={part.width}
                        unit={unit}
                        precision={precision}
                        onChange={(v) => updatePart(part.id, { width: v })}
                        ariaLabel={`${part.label} width`}
                        className="w-[66px] py-1 text-xs"
                      />
                    </td>
                    <td className="px-1 py-1.5">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        aria-label={`${part.label} quantity`}
                        value={part.quantity}
                        onChange={(e) => updatePart(part.id, { quantity: Math.max(1, Math.floor(Number(e.target.value) || 1)) })}
                        className="cad-input font-mono-num w-[44px] py-1 text-xs"
                      />
                    </td>
                    <td className="px-1 py-1.5">
                      <button
                        type="button"
                        aria-pressed={part.grainLock}
                        onClick={() => updatePart(part.id, { grainLock: !part.grainLock })}
                        title={
                          part.grainLock
                            ? 'Grain locked (cannot rotate 90°)'
                            : 'Rotation allowed for best yield'
                        }
                        className="inline-flex cursor-pointer items-center gap-0.5 rounded-[2px] border px-1.5 py-1 text-[10px] font-semibold"
                        style={
                          part.grainLock
                            ? {
                                backgroundColor: 'var(--amber-soft)',
                                borderColor: 'var(--amber)',
                                color: 'var(--amber-text)',
                              }
                            : {
                                backgroundColor: 'var(--bg-canvas)',
                                borderColor: 'var(--border-hairline)',
                                color: 'var(--text-muted)',
                              }
                        }
                      >
                        {part.grainLock ? (
                          <Lock className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <LockOpen className="h-3 w-3" aria-hidden="true" />
                        )}
                      </button>
                    </td>
                    <td className="px-1 py-1.5">
                      <div className="inline-flex gap-0.5" role="group" aria-label={`${part.label} edge banding`}>
                        {EDGE_KEYS.map((key) => {
                          const active = part.edgeBand[key];
                          return (
                            <button
                              key={key}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleEdge(part, key)}
                              title={`Edge band ${key === 'T' ? 'Top' : key === 'B' ? 'Bottom' : key === 'L' ? 'Left' : 'Right'}`}
                              className="font-mono-num h-5 w-4 cursor-pointer rounded-[2px] border text-[9px] font-bold leading-none"
                              style={
                                active
                                  ? {
                                      backgroundColor: 'var(--cobalt)',
                                      borderColor: 'var(--cobalt)',
                                      color: '#ffffff',
                                    }
                                  : {
                                      backgroundColor: 'var(--bg-canvas)',
                                      borderColor: 'var(--border-hairline)',
                                      color: 'var(--text-muted)',
                                    }
                              }
                            >
                              {key}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-1 py-1.5">
                      <select
                        aria-label={`${part.label} target stock`}
                        value={part.stockId}
                        onChange={(e) => updatePart(part.id, { stockId: e.target.value })}
                        className="cad-input max-w-[100px] py-1 text-[11px]"
                      >
                        <option value="any">Any</option>
                        {stocks.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-1 py-1.5">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => duplicatePart(part)}
                          aria-label={`Duplicate ${part.label}`}
                          title="Duplicate part"
                          className="cursor-pointer rounded p-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removePart(part.id)}
                          aria-label={`Remove ${part.label}`}
                          title="Remove part"
                          className="cursor-pointer rounded p-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

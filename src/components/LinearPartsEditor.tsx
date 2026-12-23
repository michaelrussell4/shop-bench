import { Copy, Plus, Trash2 } from 'lucide-react';
import { getPartColor } from '../optimizer/guillotine2d';
import type { FractionPrecision, LinearPart, LinearStock, UnitSystem } from '../types';
import { DimensionInput } from './DimensionInput';

interface LinearPartsEditorProps {
  parts: LinearPart[];
  stocks: LinearStock[];
  unit: UnitSystem;
  precision: FractionPrecision;
  onChange: (parts: LinearPart[]) => void;
}

export function LinearPartsEditor({
  parts,
  stocks,
  unit,
  precision,
  onChange,
}: LinearPartsEditorProps) {
  const uniqueProfiles = Array.from(new Set(stocks.map((s) => s.profile))).filter(Boolean);

  const updatePart = (id: string, patch: Partial<LinearPart>) => {
    onChange(parts.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const addPart = () => {
    onChange([
      ...parts,
      {
        id: `lpart-${Date.now()}`,
        label: `Cut ${parts.length + 1}`,
        profile: uniqueProfiles[0] ?? '2×4',
        length: 36,
        quantity: 2,
      },
    ]);
  };

  const duplicatePart = (part: LinearPart) => {
    const idx = parts.findIndex((p) => p.id === part.id);
    const next = [...parts];
    next.splice(idx + 1, 0, {
      ...part,
      id: `lpart-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: `${part.label} Copy`,
    });
    onChange(next);
  };

  const removePart = (id: string) => {
    onChange(parts.filter((p) => p.id !== id));
  };

  const totalPieces = parts.reduce((s, p) => s + Math.max(0, Math.floor(p.quantity)), 0);

  return (
    <section className="cad-panel overflow-hidden">
      <div
        className="flex items-center justify-between gap-2 border-b px-3 py-2"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <h2 className="font-mono-num text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--text-primary)' }}>
            Linear Cuts
          </h2>
          <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
            ({parts.length} rows · {totalPieces} pcs)
          </span>
        </div>
        <button type="button" onClick={addPart} className="cad-btn cad-btn-primary py-1 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Cut</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr
              className="font-mono-num border-b text-[10px] tracking-wider uppercase"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
            >
              <th className="px-2 py-1.5 font-semibold">Cut Label</th>
              <th className="px-1 py-1.5 font-semibold">Profile</th>
              <th className="px-1 py-1.5 font-semibold">Length ({unit})</th>
              <th className="px-1 py-1.5 font-semibold">Qty</th>
              <th className="w-14 px-1 py-1.5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {parts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  No linear cuts added yet.
                </td>
              </tr>
            ) : (
              parts.map((part, idx) => (
                <tr
                  key={part.id}
                  className="border-b last:border-b-0"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-block h-3 w-3 shrink-0 rounded-[2px] border border-black/20"
                        style={{ backgroundColor: getPartColor(idx) }}
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        aria-label="Cut label"
                        value={part.label}
                        onChange={(e) => updatePart(part.id, { label: e.target.value })}
                        className="cad-input w-full min-w-[110px] py-1 text-xs font-medium"
                      />
                    </div>
                  </td>
                  <td className="px-1 py-1.5">
                    <select
                      aria-label={`${part.label} profile`}
                      value={part.profile}
                      onChange={(e) => updatePart(part.id, { profile: e.target.value })}
                      className="cad-input font-mono-num py-1 text-xs"
                    >
                      <option value="any">Any</option>
                      {uniqueProfiles.map((pr) => (
                        <option key={pr} value={pr}>
                          {pr}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-1 py-1.5">
                    <DimensionInput
                      value={part.length}
                      unit={unit}
                      precision={precision}
                      onChange={(v) => updatePart(part.id, { length: v })}
                      ariaLabel={`${part.label} length`}
                      className="w-[74px] py-1 text-xs"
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
                      className="cad-input font-mono-num w-[48px] py-1 text-xs"
                    />
                  </td>
                  <td className="px-1 py-1.5">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => duplicatePart(part)}
                        aria-label={`Duplicate ${part.label}`}
                        className="cursor-pointer rounded p-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePart(part.id)}
                        aria-label={`Remove ${part.label}`}
                        className="cursor-pointer rounded p-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

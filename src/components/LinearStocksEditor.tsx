import { Plus, Trash2 } from 'lucide-react';
import { STANDARD_LUMBER_PRESETS } from '../data/presets';
import type { FractionPrecision, LinearStock, UnitSystem } from '../types';
import { DimensionInput } from './DimensionInput';

interface LinearStocksEditorProps {
  stocks: LinearStock[];
  unit: UnitSystem;
  precision: FractionPrecision;
  onChange: (stocks: LinearStock[]) => void;
}

export function LinearStocksEditor({
  stocks,
  unit,
  precision,
  onChange,
}: LinearStocksEditorProps) {
  const updateStock = (id: string, patch: Partial<LinearStock>) => {
    onChange(stocks.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addCustom = () => {
    onChange([
      ...stocks,
      {
        id: `lstock-${Date.now()}`,
        name: '2×4 – 8 ft Custom',
        profile: '2×4',
        length: 96,
        cost: 4.5,
        quantity: 0,
      },
    ]);
  };

  const addPreset = (idx: number) => {
    const preset = STANDARD_LUMBER_PRESETS[idx];
    if (!preset) return;
    onChange([...stocks, { ...preset, id: `lstock-${Date.now()}-${idx}` }]);
  };

  const removeStock = (id: string) => {
    if (stocks.length <= 1) return;
    onChange(stocks.filter((s) => s.id !== id));
  };

  return (
    <section className="cad-panel overflow-hidden">
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <h2 className="font-mono-num text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--text-primary)' }}>
            Stock Lumber Boards
          </h2>
          <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
            ({stocks.length})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Add standard lumber stock"
            value=""
            onChange={(e) => addPreset(Number(e.target.value))}
            className="cad-input py-1 text-xs"
          >
            <option value="" disabled>
              + Board Preset…
            </option>
            {STANDARD_LUMBER_PRESETS.map((p, i) => (
              <option key={p.name} value={i}>
                {p.name}
              </option>
            ))}
          </select>
          <button type="button" onClick={addCustom} className="cad-btn py-1 text-xs">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Custom</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr
              className="font-mono-num border-b text-[10px] tracking-wider uppercase"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
            >
              <th className="px-2.5 py-1.5 font-semibold">Board Label</th>
              <th className="px-1.5 py-1.5 font-semibold">Profile</th>
              <th className="px-1.5 py-1.5 font-semibold">Len ({unit})</th>
              <th className="px-1.5 py-1.5 font-semibold">$/Bd</th>
              <th className="px-1.5 py-1.5 font-semibold" title="0 = unlimited">
                Qty
              </th>
              <th className="w-8 px-1.5 py-1.5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {stocks.map((stock) => (
              <tr
                key={stock.id}
                className="border-b last:border-b-0"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <td className="px-2 py-1.5">
                  <input
                    type="text"
                    aria-label="Stock board label"
                    value={stock.name}
                    onChange={(e) => updateStock(stock.id, { name: e.target.value })}
                    className="cad-input w-full min-w-[120px] py-1 text-xs font-medium"
                  />
                </td>
                <td className="px-1 py-1.5">
                  <input
                    type="text"
                    aria-label={`${stock.name} profile`}
                    value={stock.profile}
                    onChange={(e) => updateStock(stock.id, { profile: e.target.value })}
                    className="cad-input font-mono-num w-[62px] py-1 text-xs"
                    placeholder="2×4"
                  />
                </td>
                <td className="px-1 py-1.5">
                  <DimensionInput
                    value={stock.length}
                    unit={unit}
                    precision={precision}
                    onChange={(v) => updateStock(stock.id, { length: v })}
                    ariaLabel={`${stock.name} length`}
                    className="w-[70px] py-1 text-xs"
                  />
                </td>
                <td className="px-1 py-1.5">
                  <input
                    type="number"
                    min={0}
                    step="0.25"
                    aria-label={`${stock.name} cost`}
                    value={stock.cost}
                    onChange={(e) => updateStock(stock.id, { cost: Math.max(0, Number(e.target.value) || 0) })}
                    className="cad-input font-mono-num w-[60px] py-1 text-xs"
                  />
                </td>
                <td className="px-1 py-1.5">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    aria-label={`${stock.name} quantity`}
                    title="0 = unlimited"
                    value={stock.quantity}
                    onChange={(e) => updateStock(stock.id, { quantity: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                    className="cad-input font-mono-num w-[46px] py-1 text-xs"
                  />
                </td>
                <td className="px-1.5 py-1.5 text-center">
                  <button
                    type="button"
                    disabled={stocks.length <= 1}
                    onClick={() => removeStock(stock.id)}
                    aria-label={`Remove ${stock.name}`}
                    className="cursor-pointer rounded p-1 disabled:cursor-not-allowed disabled:opacity-30"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

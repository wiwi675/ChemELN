import React, { useState } from 'react';
import { Droplets, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import {
  ComputedSolvent,
  MassUnit,
  SolventEntry,
  SolventRecord,
  VolumeUnit,
} from '../types/eln';
import { searchSolventsLocal } from '../data/solvents';
import { lookupChemicalByCasOrName } from '../lib/chem';
import {
  formatSmartMass,
  formatSmartMoles,
  formatSmartVolume,
} from '../lib/stoichiometry';

interface SolventSectionProps {
  solvents: SolventEntry[];
  computedSolvents: Record<string, ComputedSolvent>;
  mwDecimals: number;
  reactionMolarityM: number | null;
  onChange: (solvents: SolventEntry[]) => void;
}

interface SolventCardProps {
  solvent: SolventEntry;
  index: number;
  computed?: ComputedSolvent;
  mwDecimals: number;
  canDelete: boolean;
  onUpdate: (updated: SolventEntry) => void;
  onDelete: (id: string) => void;
}

const SolventCard: React.FC<SolventCardProps> = ({
  solvent: s,
  index,
  computed: comp,
  mwDecimals,
  canDelete,
  onUpdate,
  onDelete,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loadingField, setLoadingField] = useState<'abbr' | 'cas' | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'info'; text: string } | null>(
    null
  );

  const suggestions = searchSolventsLocal(s.abbr, 8);

  const applyRecord = (rec: SolventRecord) => {
    onUpdate({
      ...s,
      abbr: rec.abbr,
      name: `${rec.nameEn} (${rec.nameZh})`,
      cas: rec.cas,
      smiles: rec.smiles,
      mw: rec.mw,
      density: rec.density,
    });
    setDropdownOpen(false);
    setStatusMsg({ type: 'ok', text: '已自动填充全称、CAS、分子量与 25 °C 密度' });
  };

  const handleLookup = async (field: 'abbr' | 'cas') => {
    const query = (field === 'cas' ? s.cas : s.abbr || s.name).trim();
    if (!query) return;
    setLoadingField(field);
    setStatusMsg(null);
    setDropdownOpen(false);

    try {
      const res = await lookupChemicalByCasOrName(query);
      onUpdate({
        ...s,
        abbr: res.abbr || (field === 'abbr' ? query : res.name.slice(0, 14)),
        name: res.name || '',
        cas: res.cas || (field === 'cas' ? query : ''),
        smiles: res.smiles || '',
        mw: res.mw,
        density: res.density ?? s.density,
      });
      setStatusMsg({
        type: 'ok',
        text:
          res.source === 'local-solvent'
            ? '已匹配常用溶剂（含 25 °C 密度）'
            : '已从 PubChem 匹配名称与分子量（请按需补充 25 °C 密度）',
      });
    } catch (err) {
      setStatusMsg({
        type: 'info',
        text: err instanceof Error ? err.message : '未查到该溶剂，可手动填写参数',
      });
    } finally {
      setLoadingField(null);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-visible">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 bg-slate-50/70 rounded-t-xl">
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
          溶剂 {index + 1}
        </span>
        {canDelete && (
          <button
            type="button"
            onClick={() => onDelete(s.id)}
            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            title="删除溶剂"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="p-3 space-y-2.5">
        {/* Row 1: Abbr (with autocomplete) + Full Name */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="md:col-span-5 relative">
            <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
              常用缩写（输入如 THF / DCM / DMF 自动补全）
            </label>
            <div className="flex gap-1">
              <input
                type="text"
                value={s.abbr}
                onFocus={() => setDropdownOpen(true)}
                onBlur={() => setTimeout(() => setDropdownOpen(false), 180)}
                onChange={(e) => {
                  setStatusMsg(null);
                  setDropdownOpen(true);
                  onUpdate({ ...s, abbr: e.target.value });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookup('abbr');
                  }
                }}
                placeholder="如 THF, DCM, EA, Tol"
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold text-sky-900 bg-sky-50/30 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
              />
              <button
                type="button"
                disabled={loadingField !== null}
                onClick={() => handleLookup('abbr')}
                title="查询并填充溶剂参数"
                className="px-2 py-1.5 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg shrink-0 disabled:opacity-50"
              >
                {loadingField === 'abbr' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Autocomplete Suggestions Dropdown */}
            {dropdownOpen && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 z-30 mt-1 bg-white rounded-xl border border-slate-200 shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-100 min-w-[260px]">
                {suggestions.map((rec) => (
                  <button
                    key={rec.cas}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applyRecord(rec);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-sky-50/70 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-sky-800 bg-sky-100/80 px-1.5 py-0.5 rounded">
                        {rec.abbr}
                      </span>
                      <span className="text-xs text-slate-800 truncate">
                        {rec.nameEn} ({rec.nameZh})
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      CAS {rec.cas} · MW {rec.mw.toFixed(mwDecimals)} · ρ₂₅{' '}
                      {rec.density.toFixed(3)} g/mL
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-7">
            <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
              溶剂全称
            </label>
            <input
              type="text"
              value={s.name}
              onChange={(e) => onUpdate({ ...s, name: e.target.value })}
              placeholder="如 Tetrahydrofuran (四氢呋喃)"
              className="w-full px-2.5 py-1.5 text-xs text-slate-800 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
            />
          </div>
        </div>

        {/* Row 2: CAS (with lookup), MW, 25°C Density */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">
              CAS 号（回车或点击映射）
            </label>
            <div className="flex gap-1">
              <input
                type="text"
                value={s.cas}
                onChange={(e) => {
                  setStatusMsg(null);
                  onUpdate({ ...s, cas: e.target.value });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookup('cas');
                  }
                }}
                placeholder="如 109-99-9"
                className="flex-1 min-w-0 px-2 py-1 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <button
                type="button"
                disabled={loadingField !== null}
                onClick={() => handleLookup('cas')}
                title="按 CAS 号查询溶剂"
                className="px-2 py-1 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg shrink-0 disabled:opacity-50"
              >
                {loadingField === 'cas' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">
              分子量 (g/mol)
            </label>
            <input
              type="number"
              step="any"
              value={s.mw !== null ? Number(s.mw.toFixed(mwDecimals)) : ''}
              onChange={(e) => {
                const v = e.target.value === '' ? null : parseFloat(e.target.value);
                onUpdate({
                  ...s,
                  mw: v !== null && Number.isFinite(v) ? v : null,
                });
              }}
              placeholder="自动填充"
              className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">
              25 °C 密度 (g/mL)
            </label>
            <input
              type="number"
              step="0.001"
              value={s.density ?? ''}
              onChange={(e) => {
                const v = e.target.value === '' ? null : parseFloat(e.target.value);
                onUpdate({
                  ...s,
                  density: v !== null && Number.isFinite(v) ? v : null,
                });
              }}
              placeholder="如 0.883"
              className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>
        </div>

        {statusMsg && (
          <div
            className={`text-[11px] px-2.5 py-1 rounded-md ${
              statusMsg.type === 'ok'
                ? 'bg-sky-50 text-sky-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Row 3: Volume / Mass Bidirectional Input & Moles Readout */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1.5 border-t border-slate-100">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 shrink-0 self-start">
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  ...s,
                  inputMode: 'volume',
                  volumeValue:
                    s.volumeValue ??
                    (comp?.volumeMl ? Number(comp.volumeMl.toFixed(2)) : null),
                })
              }
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                s.inputMode === 'volume'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              按体积
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  ...s,
                  inputMode: 'mass',
                  massValue:
                    s.massValue ??
                    (comp?.massG ? Number(comp.massG.toFixed(2)) : null),
                })
              }
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                s.inputMode === 'mass'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              按质量
            </button>
          </div>

          {s.inputMode === 'volume' ? (
            <div className="flex gap-1 w-36 shrink-0">
              <input
                type="number"
                step="any"
                min="0"
                value={s.volumeValue ?? ''}
                onChange={(e) => {
                  const v = e.target.value === '' ? null : parseFloat(e.target.value);
                  onUpdate({
                    ...s,
                    volumeValue: v !== null && Number.isFinite(v) ? v : null,
                  });
                }}
                placeholder="输入体积"
                className="w-full px-2 py-1 text-xs font-mono border border-sky-300 bg-sky-50/30 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <select
                value={s.volumeUnit}
                onChange={(e) =>
                  onUpdate({ ...s, volumeUnit: e.target.value as VolumeUnit })
                }
                className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded-lg bg-white"
              >
                <option value="mL">mL</option>
                <option value="L">L</option>
              </select>
            </div>
          ) : (
            <div className="flex gap-1 w-36 shrink-0">
              <input
                type="number"
                step="any"
                min="0"
                value={s.massValue ?? ''}
                onChange={(e) => {
                  const v = e.target.value === '' ? null : parseFloat(e.target.value);
                  onUpdate({
                    ...s,
                    massValue: v !== null && Number.isFinite(v) ? v : null,
                  });
                }}
                placeholder="输入质量"
                className="w-full px-2 py-1 text-xs font-mono border border-sky-300 bg-sky-50/30 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <select
                value={s.massUnit}
                onChange={(e) =>
                  onUpdate({ ...s, massUnit: e.target.value as MassUnit })
                }
                className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded-lg bg-white"
              >
                <option value="g">g</option>
                <option value="mg">mg</option>
              </select>
            </div>
          )}

          <div className="flex-1 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[11px] font-mono text-slate-600">
            {s.inputMode === 'volume' ? (
              <span>
                质量:{' '}
                <strong className="text-slate-900">
                  {formatSmartMass(comp?.massG ?? null)}
                </strong>
              </span>
            ) : (
              <span>
                体积:{' '}
                <strong className="text-slate-900">
                  {formatSmartVolume(comp?.volumeMl ?? null)}
                </strong>
              </span>
            )}
            <span>
              摩尔量:{' '}
              <strong className="text-sky-700">
                {formatSmartMoles(comp?.molesMmol ?? null)}
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SolventSection: React.FC<SolventSectionProps> = ({
  solvents,
  computedSolvents,
  mwDecimals,
  reactionMolarityM,
  onChange,
}) => {
  const addBlankSolvent = () => {
    const newItem: SolventEntry = {
      id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      abbr: '',
      name: '',
      cas: '',
      smiles: '',
      mw: null,
      density: null,
      inputMode: 'volume',
      volumeValue: null,
      volumeUnit: 'mL',
      massValue: null,
      massUnit: 'g',
    };
    onChange([...solvents, newItem]);
  };

  const updateItem = (updated: SolventEntry) => {
    onChange(solvents.map((s) => (s.id === updated.id ? updated : s)));
  };

  const removeItem = (id: string) => {
    onChange(solvents.filter((s) => s.id !== id));
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
            <Droplets className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-sm font-semibold text-slate-900">2. 反应溶剂</h2>
          {reactionMolarityM !== null && (
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
              体系浓度{' '}
              {reactionMolarityM >= 1
                ? reactionMolarityM.toFixed(2)
                : reactionMolarityM.toFixed(3)}{' '}
              M
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={addBlankSolvent}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          添加溶剂
        </button>
      </div>

      <div className="space-y-2.5">
        {solvents.map((s, idx) => (
          <SolventCard
            key={s.id}
            solvent={s}
            index={idx}
            computed={computedSolvents[s.id]}
            mwDecimals={mwDecimals}
            canDelete={solvents.length > 1}
            onUpdate={updateItem}
            onDelete={removeItem}
          />
        ))}
      </div>
    </section>
  );
};

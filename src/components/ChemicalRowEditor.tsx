import React, { useMemo, useRef, useState } from 'react';
import {
  Beaker,
  ChevronDown,
  ChevronUp,
  Loader2,
  PenTool,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { ChemicalEntry, ComputedChemical, MassUnit } from '../types/eln';
import {
  formatFormulaSubscript,
  lookupChemicalByCasOrName,
  lookupChemicalBySmiles,
  parseMolfile,
  parseSmiles,
  renderMoleculeSvg,
} from '../lib/chem';
import {
  formatNumber,
  formatSmartMass,
  formatSmartMoles,
  formatSmartVolume,
} from '../lib/stoichiometry';

interface ChemicalRowEditorProps {
  entry: ChemicalEntry;
  index: number;
  computed?: ComputedChemical;
  mwDecimals: number;
  isActiveReference: boolean;
  canDelete: boolean;
  isResolvingExternal?: boolean;
  onChange: (updated: ChemicalEntry) => void;
  onSetReference: (id: string, massInput?: number | null, massUnit?: MassUnit) => void;
  onDelete: (id: string) => void;
  onOpenDraw: (entry: ChemicalEntry) => void;
}

export const ChemicalRowEditor: React.FC<ChemicalRowEditorProps> = ({
  entry,
  index,
  computed,
  mwDecimals,
  isActiveReference,
  canDelete,
  isResolvingExternal,
  onChange,
  onSetReference,
  onDelete,
  onOpenDraw,
}) => {
  const [lookupLoading, setLookupLoading] = useState<'name' | 'cas' | 'smiles' | null>(
    null
  );
  const [lookupMessage, setLookupMessage] = useState<{
    type: 'ok' | 'info' | 'err';
    text: string;
  } | null>(null);
  const [smilesError, setSmilesError] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(
    entry.purity !== 100 || entry.density !== null
  );
  const lastLookedUpSmilesRef = useRef<string>(entry.smiles.trim());

  const previewSvg = useMemo(() => {
    if (!entry.molfile && !entry.smiles) return null;
    return renderMoleculeSvg(
      { smiles: entry.smiles, molfile: entry.molfile },
      140,
      96,
      `thumb-${entry.id}`
    );
  }, [entry.molfile, entry.smiles, entry.id]);

  // 1. SMILES immediate local parse (structure + MW + formula)
  const handleSmilesChange = (value: string) => {
    const trimmed = value.trim();
    setLookupMessage(null);
    if (!trimmed) {
      setSmilesError(false);
      onChange({
        ...entry,
        smiles: '',
        molfile: '',
        formula: '',
        mw: entry.mwManual ? entry.mw : null,
      });
      return;
    }

    const parsed = parseSmiles(trimmed);
    if (parsed) {
      setSmilesError(false);
      onChange({
        ...entry,
        smiles: value,
        molfile: '',
        formula: parsed.formula,
        mw: parsed.mw,
        mwManual: false,
      });
    } else {
      setSmilesError(true);
      onChange({ ...entry, smiles: value, molfile: '' });
    }
  };

  // 2. SMILES -> reverse lookup Name & CAS (leave blank if novel compound)
  const handleSmilesReverseLookup = async (smilesOverride?: string) => {
    const targetSmiles = (smilesOverride ?? entry.smiles).trim();
    if (!targetSmiles) return;
    const parsed = parseSmiles(targetSmiles);
    if (!parsed) return;

    lastLookedUpSmilesRef.current = targetSmiles;
    setLookupLoading('smiles');
    setLookupMessage(null);
    try {
      const res = await lookupChemicalBySmiles(targetSmiles);
      if (res) {
        onChange({
          ...entry,
          smiles: targetSmiles,
          molfile: entry.molfile,
          name: res.name || '',
          cas: res.cas || '',
          formula: parsed.formula || res.formula,
          mw: parsed.mw ?? res.mw,
          mwManual: false,
          density: res.density ?? entry.density,
        });
        setLookupMessage({
          type: 'ok',
          text:
            res.name && res.cas
              ? '已由 SMILES 精确映射名称与 CAS 号'
              : res.name
              ? '已映射名称（未确认唯一 CAS 号，已留空）'
              : '已映射 CAS 号（未确认标准化学名称，已留空）',
        });
      } else {
        // Novel / uncatalogued compound: clear stale name/cas so they remain blank
        onChange({
          ...entry,
          smiles: targetSmiles,
          name: '',
          cas: '',
          formula: parsed.formula,
          mw: parsed.mw,
          mwManual: false,
        });
        setLookupMessage({
          type: 'info',
          text: '已解析结构与分子量；未在公开库查到名称/CAS（可能为新化合物，已留空）',
        });
      }
    } finally {
      setLookupLoading(null);
    }
  };

  // 3. Name or CAS -> lookup all other mappable fields (Name, CAS, SMILES, Structure, MW, Formula)
  const handleLookupByField = async (field: 'name' | 'cas') => {
    const query = (field === 'cas' ? entry.cas : entry.name).trim();
    if (!query) {
      setLookupMessage({
        type: 'err',
        text: field === 'cas' ? '请先输入 CAS 号' : '请先输入化合物名称或缩写',
      });
      return;
    }

    setLookupLoading(field);
    setLookupMessage(null);
    try {
      const res = await lookupChemicalByCasOrName(query);
      setSmilesError(false);
      lastLookedUpSmilesRef.current = res.smiles || '';
      onChange({
        ...entry,
        name: field === 'name' ? res.name || query : res.name || '',
        cas: field === 'cas' ? res.cas || query : res.cas || '',
        smiles: res.smiles || '',
        molfile: '',
        formula: res.formula || '',
        mw: res.mw,
        mwManual: !res.smiles,
        density: res.density ?? entry.density,
      });
      setLookupMessage({
        type: 'ok',
        text:
          res.source === 'pubchem'
            ? `已从 PubChem 映射${res.smiles ? '结构、SMILES' : ''}${
                res.cas ? ' 与 CAS 号' : '（未查到 CAS 号）'
              }`
            : '已从内置化学库即时映射全部字段',
      });
    } catch (err) {
      // Clear stale unmapped fields if lookup fails, preserving what user just typed
      onChange({
        ...entry,
        name: field === 'name' ? query : '',
        cas: field === 'cas' ? query : '',
        smiles: '',
        molfile: '',
        formula: '',
        mw: null,
        mwManual: false,
      });
      setLookupMessage({
        type: 'info',
        text:
          err instanceof Error
            ? err.message
            : '未查到对应化合物，其余项已留空，可手动填写或直接绘制结构',
      });
    } finally {
      setLookupLoading(null);
    }
  };

  const handleResetMw = () => {
    const parsed = entry.molfile
      ? parseMolfile(entry.molfile) ?? parseSmiles(entry.smiles)
      : parseSmiles(entry.smiles);
    if (parsed) {
      onChange({ ...entry, mw: parsed.mw, mwManual: false });
    }
  };

  const isReactant = entry.role === 'reactant';

  const displayedMassStr = useMemo(() => {
    if (!isReactant) return '';
    if (isActiveReference) {
      return entry.massInput !== null ? String(entry.massInput) : '';
    }
    if (!computed || computed.massG === null) return '';
    const v = entry.massUnit === 'mg' ? computed.massG * 1000 : computed.massG;
    return v >= 100 ? v.toFixed(1) : v.toFixed(2);
  }, [isReactant, isActiveReference, entry.massInput, entry.massUnit, computed]);

  const busy = lookupLoading !== null || Boolean(isResolvingExternal);

  return (
    <div
      className={`rounded-xl border transition-all bg-white ${
        isReactant && isActiveReference
          ? 'border-indigo-300 ring-1 ring-indigo-100 shadow-xs'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Top Row Bar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 bg-slate-50/70 rounded-t-xl gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              isReactant
                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {isReactant ? `底物 ${index + 1}` : `产物 ${index + 1}`}
          </span>

          {isReactant && (
            <button
              type="button"
              onClick={() => onSetReference(entry.id)}
              title="设为基准底物（以其质量驱动其他底物及产物计算）"
              className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border transition-colors ${
                isActiveReference
                  ? 'bg-amber-50 text-amber-700 border-amber-300 font-medium'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-amber-300 hover:text-amber-700'
              }`}
            >
              <Star
                className={`w-3 h-3 ${
                  isActiveReference ? 'fill-amber-400 text-amber-500' : ''
                }`}
              />
              {isActiveReference ? '质量基准' : '设为基准'}
            </button>
          )}

          {isReactant && (
            <label
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer select-none ml-1"
              title="勾选后该试剂在反应 Scheme 中显示在箭头上方（适合催化剂、碱等）"
            >
              <input
                type="checkbox"
                checked={Boolean(entry.onArrow)}
                onChange={(e) => onChange({ ...entry, onArrow: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3 h-3"
              />
              <span>箭头上</span>
            </label>
          )}

          {entry.formula && (
            <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
              {formatFormulaSubscript(entry.formula)}
            </span>
          )}

          {isResolvingExternal && (
            <span className="inline-flex items-center gap-1 text-[11px] text-indigo-600">
              <Loader2 className="w-3 h-3 animate-spin" />
              正在映射名称/CAS...
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenDraw(entry)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
          >
            <PenTool className="w-3 h-3" />
            绘制结构
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              title="删除该行"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="p-3 flex flex-col sm:flex-row gap-3">
        {/* Structure Thumbnail */}
        <button
          type="button"
          onClick={() => onOpenDraw(entry)}
          title="点击使用 Ketcher 绘制结构（确认后自动映射 SMILES、名称与 CAS）"
          className="w-full sm:w-32 h-24 shrink-0 rounded-lg border border-dashed border-slate-300 bg-slate-50/50 hover:border-indigo-400 hover:bg-indigo-50/30 flex items-center justify-center overflow-hidden transition-colors group relative"
        >
          {previewSvg ? (
            <div
              className="w-full h-full flex items-center justify-center p-1 [&>svg]:max-w-full [&>svg]:max-h-full"
              dangerouslySetInnerHTML={{ __html: previewSvg.svg }}
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-slate-400 group-hover:text-indigo-500">
              <Beaker className="w-5 h-5" />
              <span className="text-[11px]">点击绘制结构</span>
            </div>
          )}
        </button>

        {/* Form Fields */}
        <div className="flex-1 min-w-0 space-y-2.5">
          {/* Row 1: Name (with lookup) + CAS (with lookup) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
            <div className="md:col-span-6">
              <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                名称 / 缩写（回车或点击映射其余项）
              </label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={entry.name}
                  onChange={(e) => {
                    setLookupMessage(null);
                    onChange({ ...entry, name: e.target.value });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleLookupByField('name');
                    }
                  }}
                  placeholder="如 4-Bromoanisole 或 K2CO3"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleLookupByField('name')}
                  title="根据名称查询并映射结构、SMILES 与 CAS 号"
                  className="inline-flex items-center px-2 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg shrink-0 disabled:opacity-50 transition-colors"
                >
                  {lookupLoading === 'name' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="md:col-span-6">
              <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                CAS 号（回车或点击映射其余项）
              </label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={entry.cas}
                  onChange={(e) => {
                    setLookupMessage(null);
                    onChange({ ...entry, cas: e.target.value });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleLookupByField('cas');
                    }
                  }}
                  placeholder="如 104-92-7"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleLookupByField('cas')}
                  title="根据 CAS 号查询并映射名称、结构与 SMILES"
                  className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg shrink-0 disabled:opacity-50 transition-colors"
                >
                  {lookupLoading === 'cas' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: SMILES (immediate structure + MW; blur/Enter/button reverse-maps Name & CAS) */}
          <div>
            <label className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-0.5">
              <span>SMILES（实时解析结构与分子量，失焦/回车自动反查名称与 CAS）</span>
              {smilesError && (
                <span className="text-rose-600 font-normal">SMILES 格式无法解析</span>
              )}
            </label>
            <div className="flex gap-1">
              <input
                type="text"
                value={entry.smiles}
                onChange={(e) => handleSmilesChange(e.target.value)}
                onBlur={() => {
                  const trimmed = entry.smiles.trim();
                  if (
                    trimmed &&
                    !smilesError &&
                    trimmed !== lastLookedUpSmilesRef.current
                  ) {
                    handleSmilesReverseLookup(trimmed);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSmilesReverseLookup();
                  }
                }}
                placeholder="如 COc1ccc(Br)cc1"
                className={`flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono border rounded-lg focus:outline-none focus:ring-2 ${
                  smilesError
                    ? 'border-rose-300 bg-rose-50/40 focus:ring-rose-500/30 focus:border-rose-500'
                    : 'border-slate-200 focus:ring-indigo-500/30 focus:border-indigo-500'
                }`}
              />
              <button
                type="button"
                disabled={busy || !entry.smiles.trim() || smilesError}
                onClick={() => handleSmilesReverseLookup()}
                title="根据 SMILES 反向映射名称与 CAS 号"
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg shrink-0 disabled:opacity-40 transition-colors"
              >
                {lookupLoading === 'smiles' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {lookupMessage && (
            <div
              className={`text-[11px] px-2.5 py-1 rounded-md ${
                lookupMessage.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-700'
                  : lookupMessage.type === 'info'
                  ? 'bg-slate-100 text-slate-600'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {lookupMessage.text}
            </div>
          )}

          {/* Row 3: MW, Equiv, Mass / Yield */}
          <div className="grid grid-cols-2 md:grid-cols-12 gap-2 items-end">
            {/* MW */}
            <div className="col-span-1 md:col-span-3">
              <label className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-0.5">
                <span>分子量 (g/mol)</span>
                {entry.mwManual && entry.smiles && (
                  <button
                    type="button"
                    onClick={handleResetMw}
                    title="恢复由结构自动计算"
                    className="text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-0.5"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                  </button>
                )}
              </label>
              <input
                type="number"
                step="any"
                value={
                  entry.mw !== null
                    ? entry.mwManual
                      ? entry.mw
                      : Number(entry.mw.toFixed(mwDecimals))
                    : ''
                }
                onChange={(e) => {
                  const val = e.target.value === '' ? null : parseFloat(e.target.value);
                  onChange({
                    ...entry,
                    mw: val !== null && Number.isFinite(val) ? val : null,
                    mwManual: true,
                  });
                }}
                placeholder="自动计算"
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>

            {/* Equiv */}
            <div className="col-span-1 md:col-span-3">
              <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                {isReactant ? '当量 (equiv)' : '化学计量比'}
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                value={entry.equiv}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onChange({
                    ...entry,
                    equiv: Number.isFinite(val) && val >= 0 ? val : 0,
                  });
                }}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>

            {/* Mass (Reactant) or Theoretical Yield (Product) */}
            {isReactant ? (
              <div className="col-span-2 md:col-span-6">
                <label className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-0.5">
                  <span>
                    {isActiveReference ? '质量（基准输入）' : '所需质量（自动换算）'}
                  </span>
                  <span className="font-mono text-indigo-600">
                    {formatSmartMoles(computed?.molesMmol ?? null)}
                    {computed?.volumeMl ? ` · ${formatSmartVolume(computed.volumeMl)}` : ''}
                  </span>
                </label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={displayedMassStr}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const parsed = raw === '' ? null : parseFloat(raw);
                      onSetReference(
                        entry.id,
                        parsed !== null && Number.isFinite(parsed) ? parsed : null,
                        entry.massUnit
                      );
                    }}
                    placeholder="输入质量"
                    className={`flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 ${
                      isActiveReference
                        ? 'border-amber-300 bg-amber-50/40 font-semibold text-slate-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  />
                  <select
                    value={entry.massUnit}
                    onChange={(e) => {
                      const nextUnit = e.target.value as MassUnit;
                      if (isActiveReference && entry.massInput !== null) {
                        const converted =
                          entry.massUnit === 'mg' && nextUnit === 'g'
                            ? Number((entry.massInput / 1000).toFixed(4))
                            : entry.massUnit === 'g' && nextUnit === 'mg'
                            ? Number((entry.massInput * 1000).toFixed(2))
                            : entry.massInput;
                        onChange({ ...entry, massUnit: nextUnit, massInput: converted });
                      } else {
                        onChange({ ...entry, massUnit: nextUnit });
                      }
                    }}
                    className="px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    <option value="mg">mg</option>
                    <option value="g">g</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="col-span-2 md:col-span-6">
                <label className="block text-[11px] font-medium text-emerald-700 mb-0.5">
                  100% 理论产量（自动计算）
                </label>
                <div className="px-3 py-1.5 text-xs font-mono rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between">
                  <span className="font-semibold">
                    {formatSmartMass(computed?.massG ?? null)}
                  </span>
                  <span className="text-emerald-700">
                    {formatSmartMoles(computed?.molesMmol ?? null)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Optional Advanced Toggle for Reactants (Purity / Liquid Density) */}
          {isReactant && (
            <div className="pt-0.5">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600"
              >
                {showAdvanced ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
                <span>高级参数（纯度 / 液体密度换算体积）</span>
                {!showAdvanced && (entry.purity !== 100 || entry.density !== null) && (
                  <span className="text-indigo-600 ml-1">
                    {entry.purity !== 100 ? `纯度 ${entry.purity}% ` : ''}
                    {entry.density !== null
                      ? `ρ=${formatNumber(entry.density, 3)} g/mL`
                      : ''}
                  </span>
                )}
              </button>

              {showAdvanced && (
                <div className="mt-1.5 grid grid-cols-2 gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">
                      纯度 / 有效含量 (%)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      step="1"
                      value={entry.purity}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        onChange({
                          ...entry,
                          purity: Number.isFinite(v) && v > 0 && v <= 100 ? v : 100,
                        });
                      }}
                      className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">
                      液体密度 (g/mL，选填)
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      value={entry.density ?? ''}
                      onChange={(e) => {
                        const v =
                          e.target.value === '' ? null : parseFloat(e.target.value);
                        onChange({
                          ...entry,
                          density:
                            v !== null && Number.isFinite(v) && v > 0 ? v : null,
                        });
                      }}
                      placeholder="填写后自动显示体积"
                      className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded-md bg-white"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

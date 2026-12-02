import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Download,
  FileCode2,
  FileImage,
  FileJson,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import { ChemicalEntry, MassUnit, ReactionProtocol } from './types/eln';
import {
  createBlankProtocol,
  createSampleProtocol,
  getTodayISO,
} from './data/sampleReaction';
import { calculateStoichiometry } from './lib/stoichiometry';
import { lookupChemicalBySmiles, parseMolfile, parseSmiles } from './lib/chem';
import { ChemicalRowEditor } from './components/ChemicalRowEditor';
import { SolventSection } from './components/SolventSection';
import { DescriptionSection } from './components/DescriptionSection';
import { ProtocolPreview } from './components/ProtocolPreview';
import { KetcherModal } from './components/KetcherModal';
import { exportProtocolAsDocx } from './lib/exporters/exportDocx';
import { exportProtocolAsPng } from './lib/exporters/exportImage';
import {
  exportProtocolAsJson,
  exportProtocolAsMarkdown,
  parseImportedProtocolJson,
} from './lib/exporters/exportMarkdown';

const STORAGE_KEY = 'chemelnsheet_draft_v2';

function loadInitialProtocol(): ReactionProtocol {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as ReactionProtocol;
      if (
        parsed &&
        Array.isArray(parsed.reactants) &&
        Array.isArray(parsed.solvents) &&
        Array.isArray(parsed.products)
      ) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return createBlankProtocol();
}

export default function App() {
  const [protocol, setProtocol] = useState<ReactionProtocol>(loadInitialProtocol);
  const [drawingTarget, setDrawingTarget] = useState<ChemicalEntry | null>(null);
  const [resolvingIds, setResolvingIds] = useState<Record<string, boolean>>({});
  const [exportingType, setExportingType] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(protocol));
    } catch {
      // ignore quota errors
    }
  }, [protocol]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const summary = useMemo(() => calculateStoichiometry(protocol), [protocol]);

  const fileBaseName = useMemo(() => {
    const cleanTitle = protocol.title
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_')
      .slice(0, 40);
    const datePart = protocol.date || getTodayISO();
    return cleanTitle ? `${datePart}_${cleanTitle}` : `ELN_${datePart}`;
  }, [protocol.title, protocol.date]);

  const updateReactant = (updated: ChemicalEntry) => {
    setProtocol((prev) => ({
      ...prev,
      reactants: prev.reactants.map((r) => (r.id === updated.id ? updated : r)),
    }));
  };

  const setReferenceReactant = (
    id: string,
    massInput?: number | null,
    massUnit?: MassUnit
  ) => {
    setProtocol((prev) => ({
      ...prev,
      reactants: prev.reactants.map((r) => {
        if (r.id === id) {
          return {
            ...r,
            isReference: true,
            massInput: massInput !== undefined ? massInput : r.massInput ?? null,
            massUnit: massUnit ?? r.massUnit,
          };
        }
        return { ...r, isReference: false };
      }),
    }));
  };

  const addReactant = () => {
    const next: ChemicalEntry = {
      id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'reactant',
      name: '',
      cas: '',
      smiles: '',
      molfile: '',
      formula: '',
      mw: null,
      mwManual: false,
      equiv: 1.0,
      isReference: protocol.reactants.length === 0,
      massInput: null,
      massUnit: 'mg',
      purity: 100,
      density: null,
      onArrow: false,
    };
    setProtocol((prev) => ({ ...prev, reactants: [...prev.reactants, next] }));
  };

  const deleteReactant = (id: string) => {
    setProtocol((prev) => {
      const remaining = prev.reactants.filter((r) => r.id !== id);
      if (remaining.length > 0 && !remaining.some((r) => r.isReference)) {
        remaining[0] = {
          ...remaining[0],
          isReference: true,
        };
      }
      return { ...prev, reactants: remaining };
    });
  };

  const updateProduct = (updated: ChemicalEntry) => {
    setProtocol((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === updated.id ? updated : p)),
    }));
  };

  const addProduct = () => {
    const next: ChemicalEntry = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'product',
      name: '',
      cas: '',
      smiles: '',
      molfile: '',
      formula: '',
      mw: null,
      mwManual: false,
      equiv: 1.0,
      isReference: false,
      massInput: null,
      massUnit: 'mg',
      purity: 100,
      density: null,
    };
    setProtocol((prev) => ({ ...prev, products: [...prev.products, next] }));
  };

  const deleteProduct = (id: string) => {
    setProtocol((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  };

  // Ketcher draw confirmation: immediately update structure/SMILES/MW, then reverse-lookup Name & CAS
  const handleKetcherConfirm = async (res: { molfile: string; smiles: string }) => {
    if (!drawingTarget) return;
    const targetId = drawingTarget.id;
    const targetRole = drawingTarget.role;
    const parsed = parseMolfile(res.molfile) ?? parseSmiles(res.smiles);
    const resolvedSmiles = parsed?.smiles || res.smiles;

    const patchItem = (patch: Partial<ChemicalEntry>) => {
      setProtocol((prev) => ({
        ...prev,
        reactants:
          targetRole === 'reactant'
            ? prev.reactants.map((r) => (r.id === targetId ? { ...r, ...patch } : r))
            : prev.reactants,
        products:
          targetRole === 'product'
            ? prev.products.map((p) => (p.id === targetId ? { ...p, ...patch } : p))
            : prev.products,
      }));
    };

    // 1. Immediate synchronous update from drawn structure (reset stale name/cas until lookup resolves)
    patchItem({
      molfile: res.molfile,
      smiles: resolvedSmiles,
      formula: parsed?.formula || '',
      mw: parsed?.mw ?? null,
      mwManual: false,
      name: '',
      cas: '',
    });
    showToast('ok', '已导入分子结构，正在自动映射名称与 CAS 号...');

    // 2. Async reverse-lookup Name & CAS (leave blank if novel compound)
    if (resolvedSmiles) {
      setResolvingIds((prev) => ({ ...prev, [targetId]: true }));
      try {
        const meta = await lookupChemicalBySmiles(resolvedSmiles);
        if (meta) {
          patchItem({
            name: meta.name || '',
            cas: meta.cas || '',
            density: meta.density ?? drawingTarget.density,
          });
          showToast(
            'ok',
            meta.name && meta.cas
              ? `已自动映射：${meta.name} (CAS: ${meta.cas})`
              : meta.name
              ? `已自动映射名称：${meta.name}（未确认 CAS 号，已留空）`
              : `已自动映射 CAS：${meta.cas}（未确认化学名称，已留空）`
          );
        } else {
          showToast('ok', '已解析结构与分子量（公开库无匹配记录，名称与 CAS 已留空）');
        }
      } finally {
        setResolvingIds((prev) => {
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
      }
    }
  };

  // Export handlers
  const handleExportDocx = async () => {
    setExportingType('docx');
    try {
      await exportProtocolAsDocx(protocol, summary, fileBaseName);
      showToast('ok', `已导出 Word 文件：${fileBaseName}.docx`);
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? `Word 导出失败：${err.message}` : 'Word 导出失败'
      );
    } finally {
      setExportingType(null);
    }
  };

  const handleExportPng = async () => {
    setExportingType('png');
    try {
      await exportProtocolAsPng('protocol-sheet', fileBaseName);
      showToast('ok', `已导出高清图片：${fileBaseName}.png`);
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? `PNG 导出失败：${err.message}` : 'PNG 导出失败'
      );
    } finally {
      setExportingType(null);
    }
  };

  const handleExportMarkdown = () => {
    exportProtocolAsMarkdown(protocol, summary, fileBaseName);
    showToast('ok', `已导出 Markdown：${fileBaseName}.md`);
  };

  const handleExportJson = () => {
    exportProtocolAsJson(protocol, fileBaseName);
    showToast('ok', `已保存方案存档：${fileBaseName}.eln.json`);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const loaded = parseImportedProtocolJson(text);
      setProtocol(loaded);
      showToast('ok', `已成功载入方案：${file.name}`);
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : '导入 JSON 失败，请检查文件格式'
      );
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Toolbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <FlaskConical className="w-4.5 h-4.5" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 leading-tight">
                ChemELN 实验方案生成器
              </h1>
              <p className="text-[11px] text-slate-500 leading-tight">
                化学合成当量计算 · 结构式 Scheme · 一键导出 Word / PDF / PNG
              </p>
            </div>
          </div>

          {/* Controls & Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {/* MW Precision Selector */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 rounded-lg text-xs text-slate-700">
              <span className="text-slate-500">分子量小数位</span>
              <select
                value={protocol.mwDecimals}
                onChange={(e) =>
                  setProtocol((prev) => ({
                    ...prev,
                    mwDecimals: Number(e.target.value),
                  }))
                }
                className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value={0}>0 位</option>
                <option value={1}>1 位</option>
                <option value={2}>2 位</option>
                <option value={3}>3 位</option>
                <option value={4}>4 位</option>
              </select>
            </div>

            {/* Preset / Reset / JSON */}
            <button
              type="button"
              onClick={() => {
                setProtocol(createSampleProtocol());
                showToast('ok', '已加载 Suzuki-Miyaura 偶联示例方案');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              title="加载示例实验方案"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              示例
            </button>

            <button
              type="button"
              onClick={() => {
                setProtocol(createBlankProtocol());
                showToast('ok', '已重置为空白实验方案');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              title="清空并新建空白方案"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              清空
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.eln.json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              title="导入已保存的 .eln.json 工程文件"
            >
              <Upload className="w-3.5 h-3.5" />
              导入
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              title="保存为 .eln.json 文件方便下次复用"
            >
              <FileJson className="w-3.5 h-3.5" />
              存档
            </button>

            <div className="h-5 w-px bg-slate-200 hidden sm:block" />

            {/* Export Buttons */}
            <button
              type="button"
              disabled={exportingType !== null}
              onClick={handleExportDocx}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs disabled:opacity-60 transition-colors"
            >
              {exportingType === 'docx' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              导出 Word (.docx)
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              title="矢量打印或另存为 PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              PDF / 打印
            </button>

            <button
              type="button"
              disabled={exportingType !== null}
              onClick={handleExportPng}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg disabled:opacity-60 transition-colors"
              title="导出高清实验方案卡片 PNG"
            >
              {exportingType === 'png' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileImage className="w-3.5 h-3.5" />
              )}
              PNG
            </button>

            <button
              type="button"
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              title="导出 Markdown 文本与 SMILES 存档"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              MD
            </button>
          </div>
        </div>
      </header>

      {/* Floating Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl shadow-lg border text-xs font-medium no-print transition-all ${
            toast.type === 'ok'
              ? 'bg-slate-900 text-white border-slate-700'
              : 'bg-rose-600 text-white border-rose-500'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 py-5 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Input Workbench */}
        <div className="xl:col-span-6 space-y-6 no-print">
          {/* Basic Info Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7">
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                实验编号 / 方案标题（选填）
              </label>
              <input
                type="text"
                value={protocol.title}
                onChange={(e) =>
                  setProtocol((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="如 ELN-2026-001 铃木偶联反应"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  实验日期
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setProtocol((prev) => ({ ...prev, date: getTodayISO() }))
                  }
                  className="text-indigo-600 hover:underline"
                >
                  设为今天
                </button>
              </label>
              <input
                type="date"
                value={protocol.date}
                onChange={(e) =>
                  setProtocol((prev) => ({ ...prev, date: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Section 1: Reactants */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-sm font-semibold text-slate-900">
                  1. 反应底物与试剂
                </h2>
                <span className="text-[11px] text-slate-400">
                  结构 / 名称 / CAS / SMILES 互通映射
                </span>
              </div>
              <button
                type="button"
                onClick={addReactant}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                添加底物
              </button>
            </div>

            <div className="space-y-3">
              {protocol.reactants.map((r, idx) => (
                <ChemicalRowEditor
                  key={r.id}
                  entry={r}
                  index={idx}
                  computed={summary.reactants[r.id]}
                  mwDecimals={protocol.mwDecimals}
                  isActiveReference={summary.referenceReactantId === r.id}
                  canDelete={protocol.reactants.length > 1}
                  isResolvingExternal={Boolean(resolvingIds[r.id])}
                  onChange={updateReactant}
                  onSetReference={setReferenceReactant}
                  onDelete={deleteReactant}
                  onOpenDraw={setDrawingTarget}
                />
              ))}
            </div>
          </section>

          {/* Section 2: Solvents */}
          <SolventSection
            solvents={protocol.solvents}
            computedSolvents={summary.solvents}
            mwDecimals={protocol.mwDecimals}
            reactionMolarityM={summary.reactionMolarityM}
            onChange={(solvents) => setProtocol((prev) => ({ ...prev, solvents }))}
          />

          {/* Section 3: Products */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Target className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-sm font-semibold text-slate-900">
                  3. 目标产物
                </h2>
                <span className="text-[11px] text-slate-400">
                  自动按基准底物计算 100% 理论产量
                </span>
              </div>
              <button
                type="button"
                onClick={addProduct}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                添加产物
              </button>
            </div>

            <div className="space-y-3">
              {protocol.products.map((p, idx) => (
                <ChemicalRowEditor
                  key={p.id}
                  entry={p}
                  index={idx}
                  computed={summary.products[p.id]}
                  mwDecimals={protocol.mwDecimals}
                  isActiveReference={false}
                  canDelete={protocol.products.length > 1}
                  isResolvingExternal={Boolean(resolvingIds[p.id])}
                  onChange={updateProduct}
                  onSetReference={() => {}}
                  onDelete={deleteProduct}
                  onOpenDraw={setDrawingTarget}
                />
              ))}
            </div>
          </section>

          {/* Section 4: Description */}
          <DescriptionSection
            arrowConditions={protocol.arrowConditions}
            description={protocol.description}
            onArrowConditionsChange={(arrowConditions) =>
              setProtocol((prev) => ({ ...prev, arrowConditions }))
            }
            onDescriptionChange={(description) =>
              setProtocol((prev) => ({ ...prev, description }))
            }
          />
        </div>

        {/* Right Column: Live Protocol Preview (also print target) */}
        <div className="xl:col-span-6 xl:sticky xl:top-16 space-y-3 print-only-container">
          <div className="flex items-center justify-between no-print">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-600" />
              <span className="text-sm font-semibold text-slate-800">
                实时实验方案预览
              </span>
              <span className="text-[11px] text-slate-400">
                所见即所得 · 支持 Word / PDF / PNG / Markdown 导出
              </span>
            </div>
          </div>

          <ProtocolPreview protocol={protocol} summary={summary} />
        </div>
      </main>

      {/* Ketcher Molecule Editor Modal */}
      <KetcherModal
        isOpen={drawingTarget !== null}
        title={
          drawingTarget
            ? drawingTarget.name.trim() ||
              (drawingTarget.role === 'reactant' ? '反应底物' : '目标产物')
            : ''
        }
        initialMolfile={drawingTarget?.molfile}
        initialSmiles={drawingTarget?.smiles}
        onClose={() => setDrawingTarget(null)}
        onConfirm={handleKetcherConfirm}
      />
    </div>
  );
}

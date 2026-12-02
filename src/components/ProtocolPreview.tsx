import React from 'react';
import { ReactionProtocol, StoichiometrySummary } from '../types/eln';
import { ReactionScheme } from './ReactionScheme';
import {
  formatNumber,
  formatSmartMass,
  formatSmartMoles,
  formatSmartVolume,
} from '../lib/stoichiometry';

interface ProtocolPreviewProps {
  protocol: ReactionProtocol;
  summary: StoichiometrySummary;
}

function formatSolventDisplayName(abbr: string, fullName: string, fallback: string) {
  const a = abbr.trim();
  const f = fullName.trim();
  if (!a && !f) return { primary: fallback, secondary: '' };
  if (!a) return { primary: f, secondary: '' };
  if (!f) return { primary: a, secondary: '' };
  if (f.toLowerCase().startsWith(a.toLowerCase())) {
    const rest = f.slice(a.length).trim();
    return { primary: a, secondary: rest };
  }
  return { primary: a, secondary: `(${f})` };
}

export const ProtocolPreview: React.FC<ProtocolPreviewProps> = ({
  protocol,
  summary,
}) => {
  const { mwDecimals } = protocol;

  return (
    <div
      id="protocol-sheet"
      className="bg-white border-2 border-slate-900 rounded-md p-3.5 sm:p-4 shadow-sm space-y-3 text-slate-900"
    >
      {/* Top Header: Experiment Date & Optional Title */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-slate-300">
        <div className="text-sm font-semibold tracking-tight text-slate-900">
          {protocol.title.trim() || '化学合成实验方案'}
        </div>
        <div className="text-xs sm:text-sm font-medium text-slate-800">
          实验日期：<span className="font-mono">{protocol.date || '—'}</span>
        </div>
      </div>

      {/* Box 1: Reaction Scheme */}
      <div className="border border-slate-800 rounded-xs p-2 bg-white">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-0.5">
          反应 Scheme
        </div>
        <ReactionScheme protocol={protocol} />
      </div>

      {/* Box 2: Stoichiometry Table (Reactants, Solvents, Products) */}
      <div className="border border-slate-800 rounded-xs overflow-hidden bg-white">
        <div className="flex items-center justify-between px-3 py-1.5 bg-slate-100 border-b border-slate-800">
          <span className="text-xs font-semibold text-slate-800">
            反应物、溶剂用量及理论产量表
          </span>
          {summary.reactionMolarityM !== null && (
            <span className="text-[11px] font-mono text-slate-600">
              反应浓度 ≈{' '}
              {summary.reactionMolarityM >= 1
                ? summary.reactionMolarityM.toFixed(2)
                : summary.reactionMolarityM.toFixed(3)}{' '}
              M
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-400 text-slate-700">
                <th className="py-1.5 px-2 text-left font-semibold border-r border-slate-200 whitespace-nowrap">
                  类别
                </th>
                <th className="py-1.5 px-2 text-left font-semibold border-r border-slate-200">
                  名称
                </th>
                <th className="py-1.5 px-2 text-left font-semibold border-r border-slate-200 whitespace-nowrap">
                  CAS 号
                </th>
                <th className="py-1.5 px-2 text-right font-semibold border-r border-slate-200 whitespace-nowrap">
                  分子量
                </th>
                <th className="py-1.5 px-2 text-right font-semibold border-r border-slate-200 whitespace-nowrap">
                  当量
                </th>
                <th className="py-1.5 px-2 text-right font-semibold border-r border-slate-200 whitespace-nowrap">
                  摩尔量
                </th>
                <th className="py-1.5 px-2 text-right font-semibold whitespace-nowrap">
                  使用量 / 产量
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {/* Reactants */}
              {protocol.reactants.map((r, idx) => {
                const comp = summary.reactants[r.id];
                const isRef = summary.referenceReactantId === r.id;
                const massStr =
                  comp?.massG !== null && comp?.massG !== undefined
                    ? formatSmartMass(comp.massG)
                    : '—';
                const volStr =
                  comp?.volumeMl !== null && comp?.volumeMl !== undefined
                    ? formatSmartVolume(comp.volumeMl)
                    : null;
                const purityNote = r.purity !== 100 ? ` [${r.purity}%]` : '';

                return (
                  <tr key={r.id} className={isRef ? 'bg-amber-50/40' : ''}>
                    <td className="py-1.5 px-2 border-r border-slate-200 whitespace-nowrap text-slate-600">
                      底物{isRef ? ' ★' : ''}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 font-medium text-slate-900 leading-snug">
                      {r.name.trim() || `底物 ${idx + 1}`}
                      {purityNote}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                      {r.cas.trim() || '—'}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                      {formatNumber(r.mw, mwDecimals)}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                      {r.equiv} eq
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                      {formatSmartMoles(comp?.molesMmol ?? null)}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono font-semibold whitespace-nowrap">
                      <div>{massStr}</div>
                      {volStr && (
                        <div className="text-[10px] font-normal text-slate-500">
                          ({volStr})
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {/* Solvents */}
              {protocol.solvents.map((s, idx) => {
                const comp = summary.solvents[s.id];
                const volStr =
                  comp?.volumeMl !== null && comp?.volumeMl !== undefined
                    ? formatSmartVolume(comp.volumeMl)
                    : null;
                const massStr =
                  comp?.massG !== null && comp?.massG !== undefined
                    ? formatSmartMass(comp.massG)
                    : null;
                const nameInfo = formatSolventDisplayName(
                  s.abbr,
                  s.name,
                  `溶剂 ${idx + 1}`
                );

                return (
                  <tr key={s.id} className="bg-sky-50/25">
                    <td className="py-1.5 px-2 border-r border-slate-200 whitespace-nowrap text-sky-800">
                      溶剂
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 leading-snug">
                      <span className="font-semibold text-slate-900">
                        {nameInfo.primary}
                      </span>
                      {nameInfo.secondary && (
                        <span className="text-slate-500 ml-1">
                          {nameInfo.secondary}
                        </span>
                      )}
                      {s.density !== null && (
                        <div className="text-[10px] font-mono text-slate-400">
                          ρ₂₅ = {s.density.toFixed(3)} g/mL
                        </div>
                      )}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                      {s.cas.trim() || '—'}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                      {formatNumber(s.mw, mwDecimals)}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono text-slate-400 whitespace-nowrap">
                      —
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                      {formatSmartMoles(comp?.molesMmol ?? null)}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono font-semibold whitespace-nowrap">
                      {volStr && <div>{volStr}</div>}
                      {massStr && (
                        <div className={volStr ? 'text-[10px] font-normal text-slate-500' : ''}>
                          {massStr}
                        </div>
                      )}
                      {!volStr && !massStr && '—'}
                    </td>
                  </tr>
                );
              })}

              {/* Products */}
              {protocol.products.map((p, idx) => {
                const comp = summary.products[p.id];
                return (
                  <tr key={p.id} className="bg-emerald-50/35">
                    <td className="py-1.5 px-2 border-r border-slate-200 whitespace-nowrap text-emerald-800 font-medium">
                      产物
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 font-medium text-slate-900 leading-snug">
                      {p.name.trim() || `产物 ${idx + 1}`}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                      {p.cas.trim() || '—'}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                      {formatNumber(p.mw, mwDecimals)}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                      {p.equiv} eq
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                      {formatSmartMoles(comp?.molesMmol ?? null)}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono font-semibold text-emerald-800 whitespace-nowrap">
                      {comp?.massG !== null && comp?.massG !== undefined ? (
                        <>
                          <div>{formatSmartMass(comp.massG)}</div>
                          <div className="text-[10px] font-normal text-emerald-700">
                            100% 理论
                          </div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Box 3: Reaction Description */}
      <div className="border border-slate-800 rounded-xs p-3 bg-white">
        <div className="text-xs font-semibold text-slate-800 mb-1.5">反应描述</div>
        {protocol.description.trim() ? (
          <div className="text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
            {protocol.description}
          </div>
        ) : (
          <div className="text-xs text-slate-400 italic">
            （可在左侧输入反应温度、无水无氧条件、操作步骤与后处理说明）
          </div>
        )}
      </div>
    </div>
  );
};

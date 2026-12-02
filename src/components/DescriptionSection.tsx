import React from 'react';
import { FileText } from 'lucide-react';

interface DescriptionSectionProps {
  arrowConditions: string;
  description: string;
  onArrowConditionsChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
}

const QUICK_TAGS = [
  'N₂ 保护',
  'Ar 保护',
  '无水无氧',
  '室温 (rt)',
  '0 °C → rt',
  '80 °C',
  '回流 (Reflux)',
  '过夜 (overnight)',
  '避光',
  '冰浴',
];

export const DescriptionSection: React.FC<DescriptionSectionProps> = ({
  arrowConditions,
  description,
  onArrowConditionsChange,
  onDescriptionChange,
}) => {
  const appendTag = (tag: string) => {
    const nextArrow = arrowConditions
      ? arrowConditions.includes(tag)
        ? arrowConditions
        : `${arrowConditions}, ${tag}`
      : tag;
    onArrowConditionsChange(nextArrow);
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
          <FileText className="w-3.5 h-3.5" />
        </div>
        <h2 className="text-sm font-semibold text-slate-900">4. 反应条件与描述</h2>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            箭头简明条件（无箭头底物时显示在箭头上方；有箭头底物时自动显示在箭头下方）
          </label>
          <input
            type="text"
            value={arrowConditions}
            onChange={(e) => onArrowConditionsChange(e.target.value)}
            placeholder="如 80 °C, 12 h, N₂"
            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => appendTag(tag)}
                className="px-2 py-0.5 text-[11px] text-slate-600 bg-slate-100 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200 border border-transparent rounded-md transition-colors"
              >
                + {tag}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            详细反应描述（操作步骤、温度、无水无氧条件、TLC监测、后处理等）
          </label>
          <textarea
            rows={5}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="例如：在氮气保护下，向干燥反应瓶中加入底物和无水溶剂，0 °C 下缓慢滴加试剂，随后升至室温搅拌过夜..."
            className="w-full px-3 py-2 text-xs leading-relaxed border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 resize-y"
          />
        </div>
      </div>
    </section>
  );
};

import { saveAs } from 'file-saver';
import { ReactionProtocol, StoichiometrySummary } from '../../types/eln';
import {
  formatNumber,
  formatSmartMass,
  formatSmartMoles,
  formatSmartVolume,
} from '../stoichiometry';

export function buildProtocolMarkdown(
  protocol: ReactionProtocol,
  summary: StoichiometrySummary
): string {
  const { mwDecimals } = protocol;
  const lines: string[] = [];

  lines.push(`# ${protocol.title.trim() || '化学合成实验方案'}`);
  lines.push('');
  lines.push(`- **实验日期**：${protocol.date || '—'}`);
  if (protocol.arrowConditions.trim()) {
    lines.push(`- **反应条件**：${protocol.arrowConditions.trim()}`);
  }
  if (protocol.solvents.length > 0) {
    lines.push(
      `- **反应溶剂**：${protocol.solvents
        .map((s) => s.abbr.trim() || s.name.trim())
        .filter(Boolean)
        .join(' / ')}`
    );
  }
  if (summary.reactionMolarityM !== null) {
    lines.push(
      `- **反应体系浓度**：${
        summary.reactionMolarityM >= 1
          ? summary.reactionMolarityM.toFixed(2)
          : summary.reactionMolarityM.toFixed(3)
      } M`
    );
  }
  lines.push('');

  lines.push('## 用量与理论产量表');
  lines.push('');
  lines.push('| 类别 | 名称 | CAS 号 | 分子量 | 当量 | 摩尔量 | 使用量 / 理论产量 |');
  lines.push('| --- | --- | --- | ---: | ---: | ---: | ---: |');

  protocol.reactants.forEach((r, idx) => {
    const comp = summary.reactants[r.id];
    const isRef = summary.referenceReactantId === r.id;
    const amt = [
      comp?.massG !== null && comp?.massG !== undefined ? formatSmartMass(comp.massG) : '',
      comp?.volumeMl !== null && comp?.volumeMl !== undefined
        ? `(${formatSmartVolume(comp.volumeMl)})`
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    lines.push(
      `| 反应底物${isRef ? ' (基准)' : ''} | ${r.name.trim() || `底物 ${idx + 1}`}${
        r.purity !== 100 ? ` [${r.purity}%]` : ''
      } | ${r.cas.trim() || '—'} | ${formatNumber(r.mw, mwDecimals)} | ${
        r.equiv
      } eq | ${formatSmartMoles(comp?.molesMmol ?? null)} | ${amt || '—'} |`
    );
  });

  protocol.solvents.forEach((s, idx) => {
    const comp = summary.solvents[s.id];
    const amt = [
      comp?.volumeMl !== null && comp?.volumeMl !== undefined
        ? formatSmartVolume(comp.volumeMl)
        : '',
      comp?.massG !== null && comp?.massG !== undefined ? formatSmartMass(comp.massG) : '',
    ]
      .filter(Boolean)
      .join(' / ');
    const abbr = s.abbr.trim() || `溶剂 ${idx + 1}`;
    const full = s.name.trim();
    const displayFull =
      full && full.toLowerCase().startsWith(abbr.toLowerCase())
        ? full
        : full
        ? `${abbr} (${full})`
        : abbr;
    const label = `${displayFull}${s.density !== null ? ` [ρ=${s.density.toFixed(3)} g/mL]` : ''}`;

    lines.push(
      `| 反应溶剂 | ${label} | ${s.cas.trim() || '—'} | ${formatNumber(
        s.mw,
        mwDecimals
      )} | — | ${formatSmartMoles(comp?.molesMmol ?? null)} | ${amt || '—'} |`
    );
  });

  protocol.products.forEach((p, idx) => {
    const comp = summary.products[p.id];
    const amt =
      comp?.massG !== null && comp?.massG !== undefined
        ? `理论 ${formatSmartMass(comp.massG)} (100%)`
        : '—';
    lines.push(
      `| 目标产物 | ${p.name.trim() || `产物 ${idx + 1}`} | ${
        p.cas.trim() || '—'
      } | ${formatNumber(p.mw, mwDecimals)} | ${p.equiv} eq | ${formatSmartMoles(
        comp?.molesMmol ?? null
      )} | ${amt} |`
    );
  });

  lines.push('');
  lines.push('## 反应描述');
  lines.push('');
  lines.push(protocol.description.trim() || '（无）');
  lines.push('');

  const smilesList = [
    ...protocol.reactants.map((r) => ({ label: `底物: ${r.name || r.id}`, smiles: r.smiles })),
    ...protocol.products.map((p) => ({ label: `产物: ${p.name || p.id}`, smiles: p.smiles })),
  ].filter((item) => item.smiles.trim());

  if (smilesList.length > 0) {
    lines.push('## 结构 SMILES 存档');
    lines.push('');
    smilesList.forEach((item) => {
      lines.push(`- **${item.label}**：\`${item.smiles.trim()}\``);
    });
    lines.push('');
  }

  return lines.join('\n');
}

export function exportProtocolAsMarkdown(
  protocol: ReactionProtocol,
  summary: StoichiometrySummary,
  fileBaseName: string
): void {
  const md = buildProtocolMarkdown(protocol, summary);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  saveAs(blob, `${fileBaseName}.md`);
}

export function exportProtocolAsJson(
  protocol: ReactionProtocol,
  fileBaseName: string
): void {
  const payload = {
    schema: 'chemelnsheet-v1',
    exportedAt: new Date().toISOString(),
    protocol,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  saveAs(blob, `${fileBaseName}.eln.json`);
}

export function parseImportedProtocolJson(text: string): ReactionProtocol {
  const parsed = JSON.parse(text);
  const proto: ReactionProtocol = parsed?.protocol ?? parsed;
  if (
    !proto ||
    !Array.isArray(proto.reactants) ||
    !Array.isArray(proto.solvents) ||
    !Array.isArray(proto.products)
  ) {
    throw new Error('JSON 文件格式不符合 ChemELN 方案规范');
  }
  return proto;
}

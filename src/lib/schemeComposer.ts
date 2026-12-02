import { ReactionProtocol } from '../types/eln';
import { formatFormulaSubscript, renderMoleculeSvg } from './chem';

export interface ComposedScheme {
  svg: string;
  width: number;
  height: number;
}

/** Fixed ACS-like bond length in px so ring sizes stay uniform across small and large molecules */
const FIXED_BOND_LENGTH_PX = 20;
/** Max width for single-row layout before wrapping to two rows */
const SINGLE_ROW_MAX_WIDTH = 760;
/** If any single molecule exceeds this width AND total exceeds 640px, wrap to two rows to preserve clarity */
const LARGE_MOLECULE_WIDTH = 240;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function estimateTextWidth(text: string, fontSize: number): number {
  let w = 0;
  for (const ch of text) {
    if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) {
      w += fontSize * 1.02;
    } else {
      w += fontSize * 0.6;
    }
  }
  return Math.max(w, fontSize);
}

interface SchemeNode {
  kind: 'svg' | 'text';
  innerSvg?: string;
  viewBox?: string;
  svgW?: number;
  svgH?: number;
  text?: string;
  subLabel?: string;
  width: number;
  height: number;
}

function extractNestedSvg(rawSvg: string, fallbackW: number, fallbackH: number): {
  inner: string;
  viewBox: string;
  w: number;
  h: number;
} {
  const vbMatch = rawSvg.match(/viewBox="([^"]+)"/);
  const wMatch = rawSvg.match(/width="([0-9.]+)(px)?"/);
  const hMatch = rawSvg.match(/height="([0-9.]+)(px)?"/);
  const w = wMatch ? parseFloat(wMatch[1]) : fallbackW;
  const h = hMatch ? parseFloat(hMatch[1]) : fallbackH;
  const viewBox = vbMatch ? vbMatch[1] : `0 0 ${w} ${h}`;
  const innerMatch = rawSvg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  const inner = innerMatch ? innerMatch[1] : rawSvg;
  return { inner, viewBox, w, h };
}

function buildChemicalNode(
  item: {
    id: string;
    name: string;
    smiles: string;
    molfile: string;
    formula: string;
    equiv?: number;
  },
  showEquivLabel: boolean
): SchemeNode {
  const rendered = renderMoleculeSvg(
    { smiles: item.smiles, molfile: item.molfile },
    1800,
    1200,
    `sch-${item.id}`,
    FIXED_BOND_LENGTH_PX
  );

  const equivText =
    showEquivLabel && item.equiv !== undefined && item.equiv > 0
      ? `${item.equiv} equiv`
      : '';

  if (rendered) {
    const parsed = extractNestedSvg(rendered.svg, rendered.width, rendered.height);
    const w = Math.max(40, parsed.w);
    const h = Math.max(32, parsed.h);
    return {
      kind: 'svg',
      innerSvg: parsed.inner,
      viewBox: parsed.viewBox,
      svgW: w,
      svgH: h,
      subLabel: equivText,
      width: Math.max(w, equivText ? estimateTextWidth(equivText, 10.5) + 6 : 0),
      height: h,
    };
  }

  const label = item.name.trim() || formatFormulaSubscript(item.formula) || '未命名组分';
  const shortLabel = label.length > 26 ? `${label.slice(0, 25)}…` : label;
  const w = Math.max(58, estimateTextWidth(shortLabel, 12.5) + 14);
  return {
    kind: 'text',
    text: shortLabel,
    subLabel: equivText,
    width: Math.max(w, equivText ? estimateTextWidth(equivText, 10.5) + 6 : 0),
    height: 32,
  };
}

/**
 * Compose a standalone publication-grade Reaction Scheme SVG from protocol data.
 * - Fixed bond length (20 px) keeps ring sizes uniform and crisp.
 * - Compact single-row layout for standard small/medium reactions (fits cleanly in one A4 page).
 * - Automatically wraps to 2 rows when large structures or many reactants would otherwise shrink or clip.
 * - Arrow label placement:
 *     * Has onArrow reactants -> reactants above arrow; solvents + conditions below.
 *     * No onArrow reactants  -> conditions above arrow; solvents below.
 */
export function composeReactionSchemeSvg(protocol: ReactionProtocol): ComposedScheme {
  const leftReactants = protocol.reactants.filter(
    (r) =>
      !r.onArrow &&
      (r.smiles.trim() || r.molfile.trim() || r.name.trim() || r.formula.trim())
  );
  const arrowReactants = protocol.reactants.filter(
    (r) =>
      r.onArrow &&
      (r.smiles.trim() || r.molfile.trim() || r.name.trim() || r.formula.trim())
  );
  const products = protocol.products.filter(
    (p) => p.smiles.trim() || p.molfile.trim() || p.name.trim() || p.formula.trim()
  );

  const leftNodes: SchemeNode[] = leftReactants.map((r) => buildChemicalNode(r, true));
  const rightNodes: SchemeNode[] = products.map((p) => buildChemicalNode(p, false));

  const topLines: { text: string; color: string; weight: string }[] = [];
  const bottomLines: { text: string; color: string; weight: string }[] = [];

  const solventAbbrs = protocol.solvents
    .map((s) => s.abbr.trim() || s.name.trim())
    .filter(Boolean);
  const condText = protocol.arrowConditions.trim();

  if (arrowReactants.length > 0) {
    for (const r of arrowReactants) {
      const label = r.name.trim() || formatFormulaSubscript(r.formula) || '试剂';
      const concise =
        label.replace(/\s*\([^)]*[\u4e00-\u9fff][^)]*\)\s*$/, '').trim() || label;
      const eq = r.equiv > 0 ? ` (${r.equiv} eq)` : '';
      topLines.push({ text: `${concise}${eq}`, color: '#1e293b', weight: '500' });
    }
    if (solventAbbrs.length > 0) {
      bottomLines.push({
        text: solventAbbrs.join(' / '),
        color: '#0369a1',
        weight: '600',
      });
    }
    if (condText) {
      bottomLines.push({ text: condText, color: '#334155', weight: '400' });
    }
  } else {
    if (condText) {
      topLines.push({ text: condText, color: '#1e293b', weight: '500' });
    }
    if (solventAbbrs.length > 0) {
      bottomLines.push({
        text: solventAbbrs.join(' / '),
        color: '#0369a1',
        weight: '600',
      });
    }
  }

  const allArrowLines = [...topLines, ...bottomLines];
  const longestArrowTextW = allArrowLines.reduce(
    (max, line) => Math.max(max, estimateTextWidth(line.text, 11.5)),
    0
  );
  const arrowWidth = Math.max(105, Math.min(240, longestArrowTextW + 26));

  const plusW = 20;
  const gap = 8;
  const padX = 14;
  const padY = 10;
  const fontFamily =
    'Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", Arial, sans-serif';

  const groupWidth = (nodes: SchemeNode[]) => {
    if (nodes.length === 0) return 70;
    return (
      nodes.reduce((sum, n) => sum + n.width, 0) +
      Math.max(0, nodes.length - 1) * (plusW + gap * 2)
    );
  };

  const groupHeight = (nodes: SchemeNode[]) => {
    if (nodes.length === 0) return 44;
    return Math.max(
      44,
      ...nodes.map((n) => n.height + (n.subLabel ? 15 : 0))
    );
  };

  const leftW = groupWidth(leftNodes);
  const rightW = groupWidth(rightNodes);
  const singleRowContentW = leftW + gap * 2 + arrowWidth + gap * 2 + rightW;
  const hasLargeMolecule = [...leftNodes, ...rightNodes].some(
    (n) => n.width > LARGE_MOLECULE_WIDTH
  );
  const useTwoRows =
    singleRowContentW + padX * 2 > SINGLE_ROW_MAX_WIDTH ||
    (hasLargeMolecule && singleRowContentW + padX * 2 > 640);

  const arrowTopNeed = topLines.length * 15 + 12;
  const arrowBottomNeed = bottomLines.length * 15 + 12;

  const parts: string[] = [];

  const renderNodeGroup = (
    nodes: SchemeNode[],
    startX: number,
    axisY: number,
    emptyLabel: string
  ) => {
    if (nodes.length === 0) {
      parts.push(
        `<text x="${(startX + 35).toFixed(1)}" y="${(axisY + 4).toFixed(1)}" text-anchor="middle" font-family='${fontFamily}' font-size="11.5" fill="#94a3b8">${escapeXml(emptyLabel)}</text>`
      );
      return;
    }

    let cx = startX;
    nodes.forEach((node, idx) => {
      if (idx > 0) {
        cx += gap;
        parts.push(
          `<text x="${(cx + plusW / 2).toFixed(1)}" y="${(axisY + 5).toFixed(1)}" text-anchor="middle" font-family='${fontFamily}' font-size="16" font-weight="500" fill="#334155">+</text>`
        );
        cx += plusW + gap;
      }

      const centerX = cx + node.width / 2;
      if (node.kind === 'svg' && node.innerSvg && node.viewBox) {
        const sw = node.svgW ?? node.width;
        const sh = node.svgH ?? node.height;
        const x = centerX - sw / 2;
        const y = axisY - sh / 2;
        parts.push(
          `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sw.toFixed(1)}" height="${sh.toFixed(1)}" viewBox="${node.viewBox}" preserveAspectRatio="xMidYMid meet">${node.innerSvg}</svg>`
        );
      } else if (node.text) {
        parts.push(
          `<text x="${centerX.toFixed(1)}" y="${(axisY + 4).toFixed(1)}" text-anchor="middle" font-family='${fontFamily}' font-size="12.5" font-weight="600" fill="#0f172a">${escapeXml(node.text)}</text>`
        );
      }

      if (node.subLabel) {
        const subY = axisY + node.height / 2 + 12;
        parts.push(
          `<text x="${centerX.toFixed(1)}" y="${subY.toFixed(1)}" text-anchor="middle" font-family='${fontFamily}' font-size="10" fill="#64748b">${escapeXml(node.subLabel)}</text>`
        );
      }

      cx += node.width;
    });
  };

  const renderArrow = (arrowStartX: number, axisY: number) => {
    const arrowEndX = arrowStartX + arrowWidth;
    const arrowMidX = (arrowStartX + arrowEndX) / 2;

    parts.push(
      `<line x1="${arrowStartX.toFixed(1)}" y1="${axisY.toFixed(1)}" x2="${(arrowEndX - 8).toFixed(1)}" y2="${axisY.toFixed(1)}" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round" />`
    );
    parts.push(
      `<polygon points="${arrowEndX.toFixed(1)},${axisY.toFixed(1)} ${(arrowEndX - 9.5).toFixed(1)},${(axisY - 4).toFixed(1)} ${(arrowEndX - 7).toFixed(1)},${axisY.toFixed(1)} ${(arrowEndX - 9.5).toFixed(1)},${(axisY + 4).toFixed(1)}" fill="#0f172a" />`
    );

    topLines.forEach((line, i) => {
      const lineFromBottom = topLines.length - 1 - i;
      const y = axisY - 9 - lineFromBottom * 14.5;
      parts.push(
        `<text x="${arrowMidX.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-family='${fontFamily}' font-size="11" font-weight="${line.weight}" fill="${line.color}">${escapeXml(line.text)}</text>`
      );
    });

    bottomLines.forEach((line, i) => {
      const y = axisY + 16 + i * 14.5;
      parts.push(
        `<text x="${arrowMidX.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-family='${fontFamily}' font-size="11" font-weight="${line.weight}" fill="${line.color}">${escapeXml(line.text)}</text>`
      );
    });
  };

  let totalWidth: number;
  let totalHeight: number;

  if (!useTwoRows) {
    totalWidth = Math.max(420, singleRowContentW + padX * 2);
    const maxNodeH = Math.max(groupHeight(leftNodes), groupHeight(rightNodes));
    const axisY = padY + Math.max(maxNodeH / 2, arrowTopNeed);
    totalHeight = Math.max(
      96,
      axisY + Math.max(maxNodeH / 2 + 8, arrowBottomNeed) + padY
    );

    const startX = (totalWidth - singleRowContentW) / 2;
    renderNodeGroup(leftNodes, startX, axisY, '反应底物');
    renderArrow(startX + leftW + gap * 2, axisY);
    renderNodeGroup(
      rightNodes,
      startX + leftW + gap * 2 + arrowWidth + gap * 2,
      axisY,
      '目标产物'
    );
  } else {
    const row1W = leftW;
    const row2W = arrowWidth + gap * 2 + rightW;
    totalWidth = Math.max(480, Math.max(row1W, row2W) + padX * 2);

    const row1H = groupHeight(leftNodes);
    const row1AxisY = padY + row1H / 2;

    const rowGap = 18;
    const row2Top = padY + row1H + rowGap;
    const row2NodeH = groupHeight(rightNodes);
    const row2AxisY = row2Top + Math.max(row2NodeH / 2, arrowTopNeed);
    totalHeight =
      row2AxisY + Math.max(row2NodeH / 2 + 8, arrowBottomNeed) + padY;

    const row1StartX = (totalWidth - row1W) / 2;
    const row2StartX = (totalWidth - row2W) / 2;

    renderNodeGroup(leftNodes, row1StartX, row1AxisY, '反应底物');
    renderArrow(row2StartX, row2AxisY);
    renderNodeGroup(
      rightNodes,
      row2StartX + arrowWidth + gap * 2,
      row2AxisY,
      '目标产物'
    );
  }

  const header = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(totalWidth)}" height="${Math.round(totalHeight)}" viewBox="0 0 ${Math.round(totalWidth)} ${Math.round(totalHeight)}"><rect x="0" y="0" width="100%" height="100%" fill="#ffffff" />`;

  return {
    svg: `${header}${parts.join('')}</svg>`,
    width: Math.round(totalWidth),
    height: Math.round(totalHeight),
  };
}

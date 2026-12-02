import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import { ReactionProtocol, StoichiometrySummary } from '../../types/eln';
import { composeReactionSchemeSvg } from '../schemeComposer';
import { svgToPngBytes } from './exportImage';
import {
  formatNumber,
  formatSmartMass,
  formatSmartMoles,
  formatSmartVolume,
} from '../stoichiometry';

const FONT_NAME = 'Microsoft YaHei';

// A4 width = 11906 DXA, compact 0.55" side margins (780 DXA) -> usable content width = 10346 DXA
const CONTENT_WIDTH_DXA = 10346;

const BLACK_BORDER = {
  style: BorderStyle.SINGLE,
  size: 8,
  color: '1E293B',
};

const LIGHT_BORDER = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: 'CBD5E1',
};

function makeSpacer(beforeDxa = 90): Paragraph {
  return new Paragraph({
    spacing: { before: beforeDxa, after: 0, line: 40 },
    children: [new TextRun({ text: '', size: 4 })],
  });
}

function makeCell(
  text: string,
  widthDxa: number,
  options?: {
    bold?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    fill?: string;
    color?: string;
    fontSize?: number;
  }
): TableCell {
  return new TableCell({
    width: { size: widthDxa, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    shading: options?.fill
      ? { type: ShadingType.CLEAR, color: 'auto', fill: options.fill }
      : undefined,
    margins: { top: 45, bottom: 45, left: 80, right: 80 },
    borders: {
      top: LIGHT_BORDER,
      bottom: LIGHT_BORDER,
      left: LIGHT_BORDER,
      right: LIGHT_BORDER,
    },
    children: [
      new Paragraph({
        alignment: options?.align ?? AlignmentType.LEFT,
        spacing: { before: 0, after: 0, line: 220 },
        children: [
          new TextRun({
            text,
            font: FONT_NAME,
            size: options?.fontSize ?? 17, // 8.5pt compact academic table
            bold: options?.bold ?? false,
            color: options?.color ?? '0F172A',
          }),
        ],
      }),
    ],
  });
}

function makeFramedSection(
  title: string,
  contentParagraphs: Paragraph[]
): Table {
  return new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    columnWidths: [CONTENT_WIDTH_DXA],
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
            margins: { top: 45, bottom: 45, left: 110, right: 110 },
            borders: {
              top: BLACK_BORDER,
              left: BLACK_BORDER,
              right: BLACK_BORDER,
              bottom: BLACK_BORDER,
            },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: title,
                    font: FONT_NAME,
                    size: 18,
                    bold: true,
                    color: '1E293B',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
            margins: { top: 70, bottom: 70, left: 110, right: 110 },
            borders: {
              top: BLACK_BORDER,
              left: BLACK_BORDER,
              right: BLACK_BORDER,
              bottom: BLACK_BORDER,
            },
            children: contentParagraphs,
          }),
        ],
      }),
    ],
  });
}

export async function exportProtocolAsDocx(
  protocol: ReactionProtocol,
  summary: StoichiometrySummary,
  fileBaseName: string
): Promise<void> {
  const { mwDecimals } = protocol;

  // 1. Render Reaction Scheme SVG -> 3x crisp PNG bytes
  const composed = composeReactionSchemeSvg(protocol);
  const png = await svgToPngBytes(composed.svg, composed.width, composed.height, 3);

  // Fit inside framed box (max width ~620px at 96dpi; height capped cleanly so single-page A4 fits comfortably)
  const maxImgW = 620;
  const maxImgH = 380;
  const imgScale = Math.min(1, maxImgW / png.pixelWidth, maxImgH / png.pixelHeight);
  const displayW = Math.round(png.pixelWidth * imgScale);
  const displayH = Math.round(png.pixelHeight * imgScale);

  const schemeBox = makeFramedSection('反应 Scheme', [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 10, after: 10 },
      children: [
        new ImageRun({
          type: 'png',
          data: png.bytes,
          transformation: {
            width: displayW,
            height: displayH,
          },
        }),
      ],
    }),
  ]);

  // 2. Stoichiometry Table (7 columns summing exactly to 10346 DXA)
  const colWidths = [980, 2766, 1280, 960, 820, 1220, 2320];
  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      makeCell('类别', colWidths[0], { bold: true, fill: 'F1F5F9' }),
      makeCell('名称', colWidths[1], { bold: true, fill: 'F1F5F9' }),
      makeCell('CAS 号', colWidths[2], { bold: true, fill: 'F1F5F9' }),
      makeCell('分子量', colWidths[3], { bold: true, fill: 'F1F5F9', align: AlignmentType.RIGHT }),
      makeCell('当量', colWidths[4], { bold: true, fill: 'F1F5F9', align: AlignmentType.RIGHT }),
      makeCell('摩尔量', colWidths[5], { bold: true, fill: 'F1F5F9', align: AlignmentType.RIGHT }),
      makeCell('使用量 / 理论产量', colWidths[6], {
        bold: true,
        fill: 'F1F5F9',
        align: AlignmentType.RIGHT,
      }),
    ],
  });

  const dataRows: TableRow[] = [];

  protocol.reactants.forEach((r, idx) => {
    const comp = summary.reactants[r.id];
    const isRef = summary.referenceReactantId === r.id;
    const parts: string[] = [];
    if (comp?.massG !== null && comp?.massG !== undefined) {
      parts.push(formatSmartMass(comp.massG));
    }
    if (comp?.volumeMl !== null && comp?.volumeMl !== undefined) {
      parts.push(`(${formatSmartVolume(comp.volumeMl)})`);
    }
    const nameLabel = `${r.name.trim() || `底物 ${idx + 1}`}${r.purity !== 100 ? ` [${r.purity}%]` : ''}`;
    const fill = isRef ? 'FFFBEB' : undefined;

    dataRows.push(
      new TableRow({
        children: [
          makeCell(isRef ? '底物 ★' : '底物', colWidths[0], { fill }),
          makeCell(nameLabel, colWidths[1], { bold: true, fill }),
          makeCell(r.cas.trim() || '—', colWidths[2], { fill }),
          makeCell(formatNumber(r.mw, mwDecimals), colWidths[3], {
            align: AlignmentType.RIGHT,
            fill,
          }),
          makeCell(`${r.equiv} eq`, colWidths[4], { align: AlignmentType.RIGHT, fill }),
          makeCell(formatSmartMoles(comp?.molesMmol ?? null), colWidths[5], {
            align: AlignmentType.RIGHT,
            fill,
          }),
          makeCell(parts.length > 0 ? parts.join(' ') : '—', colWidths[6], {
            bold: true,
            align: AlignmentType.RIGHT,
            fill,
          }),
        ],
      })
    );
  });

  protocol.solvents.forEach((s, idx) => {
    const comp = summary.solvents[s.id];
    const parts: string[] = [];
    if (comp?.volumeMl !== null && comp?.volumeMl !== undefined) {
      parts.push(formatSmartVolume(comp.volumeMl));
    }
    if (comp?.massG !== null && comp?.massG !== undefined) {
      parts.push(formatSmartMass(comp.massG));
    }
    const abbr = s.abbr.trim() || `溶剂 ${idx + 1}`;
    const full = s.name.trim();
    const displayFull =
      full && full.toLowerCase().startsWith(abbr.toLowerCase())
        ? full
        : full
        ? `${abbr} (${full})`
        : abbr;
    const label = [displayFull, s.density !== null ? `ρ=${s.density.toFixed(3)}` : '']
      .filter(Boolean)
      .join(' ');

    dataRows.push(
      new TableRow({
        children: [
          makeCell('溶剂', colWidths[0], { fill: 'F0F9FF', color: '075985' }),
          makeCell(label, colWidths[1], { fill: 'F0F9FF' }),
          makeCell(s.cas.trim() || '—', colWidths[2], { fill: 'F0F9FF' }),
          makeCell(formatNumber(s.mw, mwDecimals), colWidths[3], {
            align: AlignmentType.RIGHT,
            fill: 'F0F9FF',
          }),
          makeCell('—', colWidths[4], { align: AlignmentType.RIGHT, fill: 'F0F9FF' }),
          makeCell(formatSmartMoles(comp?.molesMmol ?? null), colWidths[5], {
            align: AlignmentType.RIGHT,
            fill: 'F0F9FF',
          }),
          makeCell(parts.length > 0 ? parts.join(' / ') : '—', colWidths[6], {
            bold: true,
            align: AlignmentType.RIGHT,
            fill: 'F0F9FF',
          }),
        ],
      })
    );
  });

  protocol.products.forEach((p, idx) => {
    const comp = summary.products[p.id];
    dataRows.push(
      new TableRow({
        children: [
          makeCell('产物', colWidths[0], { bold: true, fill: 'ECFDF5', color: '065F46' }),
          makeCell(p.name.trim() || `产物 ${idx + 1}`, colWidths[1], {
            bold: true,
            fill: 'ECFDF5',
          }),
          makeCell(p.cas.trim() || '—', colWidths[2], { fill: 'ECFDF5' }),
          makeCell(formatNumber(p.mw, mwDecimals), colWidths[3], {
            align: AlignmentType.RIGHT,
            fill: 'ECFDF5',
          }),
          makeCell(`${p.equiv} eq`, colWidths[4], {
            align: AlignmentType.RIGHT,
            fill: 'ECFDF5',
          }),
          makeCell(formatSmartMoles(comp?.molesMmol ?? null), colWidths[5], {
            align: AlignmentType.RIGHT,
            fill: 'ECFDF5',
          }),
          makeCell(
            comp?.massG !== null && comp?.massG !== undefined
              ? `理论 ${formatSmartMass(comp.massG)} (100%)`
              : '—',
            colWidths[6],
            { bold: true, align: AlignmentType.RIGHT, fill: 'ECFDF5', color: '065F46' }
          ),
        ],
      })
    );
  });

  const stoichTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    columnWidths: colWidths,
    borders: {
      top: BLACK_BORDER,
      bottom: BLACK_BORDER,
      left: BLACK_BORDER,
      right: BLACK_BORDER,
    },
    rows: [headerRow, ...dataRows],
  });

  // 3. Description Box (split lines into individual compact Paragraph nodes)
  const descLines = protocol.description.trim()
    ? protocol.description.split(/\r?\n/)
    : ['（无）'];

  const descParagraphs = descLines.map(
    (line) =>
      new Paragraph({
        spacing: { before: 20, after: 20, line: 260 },
        children: [
          new TextRun({
            text: line || ' ',
            font: FONT_NAME,
            size: 18, // 9pt
            color: '1E293B',
          }),
        ],
      })
  );

  const descBox = makeFramedSection('反应描述', descParagraphs);

  // 4. Compact Header row with Title & Date
  const headerTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    columnWidths: [7000, 3346],
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 7000, type: WidthType.DXA },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              bottom: BLACK_BORDER,
            },
            margins: { top: 20, bottom: 60, left: 0, right: 80 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: protocol.title.trim() || '化学合成实验方案',
                    font: FONT_NAME,
                    size: 23, // 11.5pt
                    bold: true,
                    color: '0F172A',
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 3346, type: WidthType.DXA },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              bottom: BLACK_BORDER,
            },
            margins: { top: 30, bottom: 60, left: 80, right: 0 },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: `实验日期：${protocol.date || '—'}`,
                    font: FONT_NAME,
                    size: 19,
                    bold: true,
                    color: '334155',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const molarityText =
    summary.reactionMolarityM !== null
      ? `（反应体系浓度 ≈ ${
          summary.reactionMolarityM >= 1
            ? summary.reactionMolarityM.toFixed(2)
            : summary.reactionMolarityM.toFixed(3)
        } M）`
      : '';

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in DXA
              height: 16838, // A4 height in DXA
            },
            margin: {
              top: 680,
              right: 780,
              bottom: 680,
              left: 780,
            },
          },
        },
        children: [
          headerTable,
          makeSpacer(90),
          schemeBox,
          new Paragraph({
            spacing: { before: 120, after: 50 },
            children: [
              new TextRun({
                text: `反应物、溶剂用量及理论产量表${molarityText}`,
                font: FONT_NAME,
                size: 18,
                bold: true,
                color: '0F172A',
              }),
            ],
          }),
          stoichTable,
          makeSpacer(120),
          descBox,
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `${fileBaseName}.docx`);
}

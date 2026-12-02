import { Molecule } from 'openchemlib';
import {
  REAGENT_DATABASE,
  SOLVENT_DATABASE,
  findReagentLocal,
  findSolventLocal,
} from '../data/solvents';

export interface ParsedStructure {
  smiles: string;
  molfile: string;
  mw: number;
  formula: string;
}

export interface LookupResult {
  name: string;
  abbr?: string;
  cas: string;
  smiles: string;
  mw: number | null;
  formula: string;
  density: number | null;
  source: 'local-solvent' | 'local-reagent' | 'pubchem';
}

const CAS_PATTERN = /^\d{2,7}-\d{2}-\d$/;

/**
 * Validate standard CAS Registry Number checksum digit.
 */
export function isValidCas(candidate: string): boolean {
  const s = candidate.trim();
  if (!CAS_PATTERN.test(s)) return false;
  const digits = s.replace(/-/g, '');
  const checkDigit = Number(digits[digits.length - 1]);
  let sum = 0;
  for (let i = digits.length - 2, weight = 1; i >= 0; i--, weight++) {
    sum += Number(digits[i]) * weight;
  }
  return sum % 10 === checkDigit;
}

/**
 * Detect PubChem titles that are vendor/assay/database/inhibitor catalog codes
 * (e.g. "Jnk-1-IN-2", "HY-155593", "CHEMBL5403766", "SCHEMBL...", "BDBM...", "AKOS...")
 * rather than genuine chemical names.
 */
export function isCatalogOrScreeningCode(raw: string): boolean {
  const s = raw.trim();
  if (!s) return true;
  if (isValidCas(s)) return true;
  // Must contain at least two letters to be a real chemical name
  if ((s.match(/[A-Za-z\u4e00-\u9fff]/g) ?? []).length < 2) return true;

  const codePatterns: RegExp[] = [
    // Known registry / vendor / database prefixes
    /^(S?CHEMBL|DTXSID|BDBM|ZINC|AKOS|MFCD|UNII|EINECS|CID|NCGC|MLS|STK|BAS|BRD|HY|CS|EN\d*|MolPort|orb|SMR|HMS|CCG|NSC|CAS|EC|PubChem|InChI|KS|SB|KB|SJ|SR|SY|T\d{3,})[-_ ]?\d+/i,
    // Biological screening / inhibitor / PROTAC / degrader codes (e.g. "Jnk-1-IN-2", "EGFR-IN-12")
    /-(IN|PROTAC|DEG|MOD|AGO|ANT)-\d+[a-z]?$/i,
    /^[A-Za-z0-9]+-IN-\d+[a-z]?$/i,
    // Generic "Compound 12", "Example 5", "Patent ..."
    /^(compound|example|intermediate|product|substance|sample|analog)\s*#?\d+[a-z]?$/i,
    // Short hyphenated alphanumeric codes like "AB-1234", "JNK-1-2", "XYZ-001"
    /^[A-Za-z]{1,6}[-_]\d+([-_][A-Za-z0-9]+)*$/,
    // Pure uppercase acronym + digits (e.g. "T212822", "A12345", "MK886")
    /^[A-Z]{1,4}\d{3,}[A-Z0-9-]*$/,
  ];

  return codePatterns.some((re) => re.test(s));
}

/**
 * Pick a strictly verified chemical name from PubChem Title and IUPACName.
 * Rejects vendor/assay/screening codes; falls back to systematic IUPACName
 * (computed directly from the exact structure); returns '' if uncertain.
 */
export function pickReliableChemicalName(
  title?: string,
  iupacName?: string
): string {
  const t = (title ?? '').trim();
  const iupac = (iupacName ?? '').trim();

  if (t && !isCatalogOrScreeningCode(t)) {
    return t;
  }
  if (iupac && !isCatalogOrScreeningCode(iupac)) {
    return iupac;
  }
  return '';
}

/**
 * Parse a SMILES string using OpenChemLib and compute IUPAC MW & formula.
 */
export function parseSmiles(smiles: string): ParsedStructure | null {
  const trimmed = smiles.trim();
  if (!trimmed) return null;
  try {
    const mol = Molecule.fromSmiles(trimmed);
    if (!mol || mol.getAllAtoms() === 0) return null;
    const mf = mol.getMolecularFormula();
    return {
      smiles: mol.toSmiles(),
      molfile: '',
      mw: mf.relativeWeight,
      formula: mf.formula,
    };
  } catch {
    return null;
  }
}

/**
 * Parse a V2000/V3000 Molfile (e.g., from Ketcher) preserving 2D coordinates.
 * IMPORTANT: Never strip leading newlines from a V2000 Molfile — line 1 is part of the mandatory 3-line header.
 */
export function parseMolfile(molfile: string): ParsedStructure | null {
  if (!molfile || !molfile.trim()) return null;
  try {
    const mol = Molecule.fromMolfile(molfile);
    if (!mol || mol.getAllAtoms() === 0) return null;
    const mf = mol.getMolecularFormula();
    return {
      smiles: mol.toSmiles(),
      molfile,
      mw: mf.relativeWeight,
      formula: mf.formula,
    };
  } catch {
    return null;
  }
}

/**
 * Canonicalize a SMILES string via OpenChemLib.
 */
function canonicalizeSmiles(smiles: string): string | null {
  const trimmed = smiles.trim();
  if (!trimmed) return null;
  try {
    const mol = Molecule.fromSmiles(trimmed);
    if (!mol || mol.getAllAtoms() === 0) return null;
    return mol.toSmiles();
  } catch {
    return null;
  }
}

/**
 * Compute OpenChemLib's canonical structure IDCode (stereochemistry-aware)
 * for exact chemical graph identity comparison.
 */
function getStructureIdCode(smiles: string): { idCode: string; formula: string } | null {
  const trimmed = smiles.trim();
  if (!trimmed) return null;
  try {
    const mol = Molecule.fromSmiles(trimmed);
    if (!mol || mol.getAllAtoms() === 0) return null;
    return {
      idCode: mol.getIDCode(),
      formula: mol.getMolecularFormula().formula,
    };
  } catch {
    return null;
  }
}

/**
 * Render a molecule into a clean SVG string.
 * When `fixedBondLength` is provided (default for reaction schemes), OpenChemLib renders
 * on a generous virtual canvas with constant average bond length and auto-crops,
 * so ring sizes remain strictly uniform between small and large molecules.
 */
export function renderMoleculeSvg(
  opts: { smiles?: string; molfile?: string },
  width = 200,
  height = 130,
  idPrefix = 'mol',
  fixedBondLength?: number
): { svg: string; width: number; height: number } | null {
  try {
    let mol: Molecule | null = null;
    // Do NOT trim leading newlines off V2000 Molfile
    if (opts.molfile && opts.molfile.trim().length > 0) {
      const m = Molecule.fromMolfile(opts.molfile);
      if (m && m.getAllAtoms() > 0) {
        mol = m;
      }
    }
    if (!mol && opts.smiles && opts.smiles.trim().length > 0) {
      const m = Molecule.fromSmiles(opts.smiles.trim());
      if (m && m.getAllAtoms() > 0) {
        mol = m;
      }
    }
    if (!mol) return null;

    const canvasW = fixedBondLength ? 2000 : width;
    const canvasH = fixedBondLength ? 1400 : height;

    const svg = mol.toSVG(canvasW, canvasH, idPrefix, {
      autoCrop: true,
      autoCropMargin: 10,
      maxAVBL: fixedBondLength ?? 24,
      inflateToMaxAVBL: true,
      fontWeight: '600',
      strokeWidth: 1.55,
      suppressChiralText: false,
      suppressCIPParity: true,
      suppressESR: true,
      noStereoProblem: true,
      factorTextSize: 1.02,
    });

    const wMatch = svg.match(/width="([0-9.]+)(px)?"/);
    const hMatch = svg.match(/height="([0-9.]+)(px)?"/);
    const parsedW = wMatch ? parseFloat(wMatch[1]) : width;
    const parsedH = hMatch ? parseFloat(hMatch[1]) : height;

    return {
      svg,
      width: Number.isFinite(parsedW) && parsedW > 0 ? parsedW : width,
      height: Number.isFinite(parsedH) && parsedH > 0 ? parsedH : height,
    };
  } catch {
    return null;
  }
}

/**
 * Fetch PubChem synonyms list for a CID.
 */
async function fetchSynonymsByCid(cid: number, signal?: AbortSignal): Promise<string[]> {
  try {
    const res = await fetch(
      `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/synonyms/JSON`,
      { signal }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data?.InformationList?.Information?.[0]?.Synonym ?? [];
  } catch {
    return [];
  }
}

/**
 * Fetch an unambiguous, strictly verified CAS number for a PubChem CID.
 * Prefers PubChem's curated PUG-View CAS heading; if absent, accepts a synonym CAS
 * ONLY when there is a single unique checksum-valid CAS (leaving blank if ambiguous).
 */
async function fetchVerifiedCasByCid(
  cid: number,
  signal?: AbortSignal
): Promise<string> {
  // 1. Try curated PubChem PUG-View CAS section first
  try {
    const viewRes = await fetch(
      `https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/compound/${cid}/JSON?heading=CAS`,
      { signal }
    );
    if (viewRes.ok) {
      const txt = await viewRes.text();
      const rawMatches = txt.match(/\b\d{2,7}-\d{2}-\d\b/g) ?? [];
      const uniqueValid = Array.from(new Set(rawMatches.filter(isValidCas)));
      if (uniqueValid.length === 1) {
        return uniqueValid[0];
      }
      // If PUG-View lists primary + deprecated CAS numbers, the first curated CAS is authoritative
      if (uniqueValid.length > 1) {
        return uniqueValid[0];
      }
    }
  } catch {
    // fall through to synonyms check
  }

  // 2. Fallback to PubChem synonyms: ONLY accept if there is a single unambiguous valid CAS
  const synonyms = await fetchSynonymsByCid(cid, signal);
  const uniqueSynCas = Array.from(
    new Set(synonyms.map((s) => s.trim()).filter(isValidCas))
  );
  if (uniqueSynCas.length === 1) {
    return uniqueSynCas[0];
  }

  // Multiple conflicting uncurated CAS numbers or none -> leave blank rather than guessing
  return '';
}

/**
 * Look up a chemical by CAS number or Name/Abbreviation.
 * Checks curated local solvent & reagent databases first, then PubChem PUG REST API
 * with strict verification (unambiguous CID, CAS confirmation, and clean chemical name selection).
 */
export async function lookupChemicalByCasOrName(query: string): Promise<LookupResult> {
  const q = query.trim();
  if (!q) {
    throw new Error('请输入名称或 CAS 号');
  }

  // 1. Local solvent database
  const localSolvent = findSolventLocal(q);
  if (localSolvent) {
    return {
      name: `${localSolvent.nameEn} (${localSolvent.nameZh})`,
      abbr: localSolvent.abbr,
      cas: localSolvent.cas,
      smiles: localSolvent.smiles,
      mw: localSolvent.mw,
      formula: parseSmiles(localSolvent.smiles)?.formula ?? '',
      density: localSolvent.density,
      source: 'local-solvent',
    };
  }

  // 2. Local reagent database
  const localReagent = findReagentLocal(q);
  if (localReagent) {
    return {
      name: `${localReagent.abbr} (${localReagent.nameZh})`,
      abbr: localReagent.abbr,
      cas: localReagent.cas,
      smiles: localReagent.smiles,
      mw: localReagent.mw,
      formula: localReagent.formula,
      density: localReagent.density ?? null,
      source: 'local-reagent',
    };
  }

  // 3. Online PubChem PUG REST API
  const encoded = encodeURIComponent(q);
  const propUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encoded}/property/Title,IUPACName,MolecularFormula,MolecularWeight,IsomericSMILES,CanonicalSMILES,SMILES,ConnectivitySMILES/JSON`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(propUrl, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`未在数据库中找到 "${q}"，其余字段已留空`);
    }
    const data = await res.json();
    const list = data?.PropertyTable?.Properties;
    if (!Array.isArray(list) || list.length === 0) {
      throw new Error(`未查到 "${q}" 的结构数据`);
    }

    const props = list[0];
    const queryIsCas = isValidCas(q);

    // If querying by CAS, strictly verify the returned CID actually owns this exact CAS
    if (queryIsCas && typeof props.CID === 'number') {
      const synonyms = await fetchSynonymsByCid(props.CID, controller.signal);
      const hasExactCas = synonyms.some((s) => s.trim() === q);
      if (!hasExactCas) {
        throw new Error(`未确认 CAS "${q}" 的精确归属，其余字段已留空`);
      }
    }

    const rawSmiles: string =
      props.IsomericSMILES ||
      props.CanonicalSMILES ||
      props.SMILES ||
      props.ConnectivitySMILES ||
      '';
    const parsed = rawSmiles ? parseSmiles(rawSmiles) : null;
    const pubchemMw = props.MolecularWeight
      ? parseFloat(String(props.MolecularWeight))
      : null;

    // Resolve verified CAS
    let resolvedCas = queryIsCas ? q : '';
    if (!resolvedCas && typeof props.CID === 'number') {
      resolvedCas = await fetchVerifiedCasByCid(props.CID, controller.signal);
    }

    // Pick strictly verified chemical name (never a vendor/screening code like "Jnk-1-IN-2")
    const resolvedName = pickReliableChemicalName(props.Title, props.IUPACName);

    return {
      name: resolvedName,
      cas: resolvedCas,
      smiles: parsed?.smiles || rawSmiles,
      mw: parsed?.mw ?? (Number.isFinite(pubchemMw) ? pubchemMw : null),
      formula: parsed?.formula || props.MolecularFormula || '',
      density: null,
      source: 'pubchem',
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('PubChem 查询超时，请检查网络或手动填写');
    }
    throw err instanceof Error ? err : new Error('查询失败');
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Reverse-lookup Name and CAS number (and local density if solvent/reagent) from SMILES.
 * Strictly verifies exact chemical graph identity (IDCode + Formula) against PubChem's
 * returned structure, and rejects vendor/assay codes — leaving any uncertain field blank.
 */
export async function lookupChemicalBySmiles(smiles: string): Promise<LookupResult | null> {
  const inputIdentity = getStructureIdCode(smiles);
  const canonical = canonicalizeSmiles(smiles);
  if (!canonical || !inputIdentity) return null;

  // 1. Check local solvent database by exact structure IDCode
  for (const s of SOLVENT_DATABASE) {
    if (s.smiles && getStructureIdCode(s.smiles)?.idCode === inputIdentity.idCode) {
      return {
        name: `${s.nameEn} (${s.nameZh})`,
        abbr: s.abbr,
        cas: s.cas,
        smiles: canonical,
        mw: s.mw,
        formula: inputIdentity.formula,
        density: s.density,
        source: 'local-solvent',
      };
    }
  }

  // 2. Check local reagent database by exact structure IDCode
  for (const r of REAGENT_DATABASE) {
    if (r.smiles && getStructureIdCode(r.smiles)?.idCode === inputIdentity.idCode) {
      return {
        name: `${r.abbr} (${r.nameZh})`,
        abbr: r.abbr,
        cas: r.cas,
        smiles: canonical,
        mw: r.mw,
        formula: r.formula,
        density: r.density ?? null,
        source: 'local-reagent',
      };
    }
  }

  // 3. Query PubChem via POST (safe for SMILES containing '/', '#', '\', etc.)
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const body = new URLSearchParams({ smiles: canonical });
    const res = await fetch(
      'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/property/Title,IUPACName,MolecularFormula,MolecularWeight,IsomericSMILES,CanonicalSMILES,SMILES,ConnectivitySMILES/JSON',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const list = data?.PropertyTable?.Properties;
    if (!Array.isArray(list) || list.length === 0) return null;

    const props = list[0];
    const returnedSmiles: string =
      props.IsomericSMILES ||
      props.CanonicalSMILES ||
      props.SMILES ||
      props.ConnectivitySMILES ||
      '';
    const returnedIdentity = returnedSmiles ? getStructureIdCode(returnedSmiles) : null;

    // Strict exact-structure verification: reject if formula or canonical graph/stereochemistry differs
    if (
      !returnedIdentity ||
      returnedIdentity.formula !== inputIdentity.formula ||
      returnedIdentity.idCode !== inputIdentity.idCode
    ) {
      return null;
    }

    const parsed = parseSmiles(canonical);
    const cas =
      typeof props.CID === 'number'
        ? await fetchVerifiedCasByCid(props.CID, controller.signal)
        : '';
    const name = pickReliableChemicalName(props.Title, props.IUPACName);

    if (!name && !cas) {
      return null;
    }

    return {
      name,
      cas,
      smiles: canonical,
      mw: parsed?.mw ?? null,
      formula: parsed?.formula || inputIdentity.formula,
      density: null,
      source: 'pubchem',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Format chemical formula with Unicode subscripts for display/Word export (e.g. C7H7BrO -> C₇H₇BrO)
 */
export function formatFormulaSubscript(formula: string): string {
  const map: Record<string, string> = {
    '0': '₀',
    '1': '₁',
    '2': '₂',
    '3': '₃',
    '4': '₄',
    '5': '₅',
    '6': '₆',
    '7': '₇',
    '8': '₈',
    '9': '₉',
  };
  return formula.replace(/\d/g, (d) => map[d] ?? d);
}

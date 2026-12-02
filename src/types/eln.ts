export type MassUnit = 'mg' | 'g';
export type VolumeUnit = 'mL' | 'L';

export interface ChemicalEntry {
  id: string;
  role: 'reactant' | 'product';
  name: string;
  cas: string;
  smiles: string;
  molfile: string;
  formula: string;
  mw: number | null;
  mwManual: boolean;
  /** Stoichiometric equivalents (reactants) or molar ratio (products, default 1.0) */
  equiv: number;
  /** Whether this reactant provides the reference mass driving all calculations */
  isReference: boolean;
  /** User-entered mass (used when isReference is true) */
  massInput: number | null;
  massUnit: MassUnit;
  /** Purity / assay percentage (0-100, default 100) */
  purity: number;
  /** Optional density in g/mL for liquid reactants */
  density: number | null;
  /** Optional: place reactant above arrow (e.g. catalyst/base) instead of left of arrow */
  onArrow?: boolean;
}

export interface SolventEntry {
  id: string;
  abbr: string;
  name: string;
  cas: string;
  smiles: string;
  mw: number | null;
  /** Density at room temperature / 25 °C in g/mL */
  density: number | null;
  inputMode: 'volume' | 'mass';
  volumeValue: number | null;
  volumeUnit: VolumeUnit;
  massValue: number | null;
  massUnit: MassUnit;
}

export interface ReactionProtocol {
  title: string;
  date: string;
  mwDecimals: number;
  reactants: ChemicalEntry[];
  solvents: SolventEntry[];
  products: ChemicalEntry[];
  arrowConditions: string;
  description: string;
}

export interface ComputedChemical {
  id: string;
  molesMol: number | null;
  molesMmol: number | null;
  massG: number | null;
  massMg: number | null;
  volumeMl: number | null;
}

export interface ComputedSolvent {
  id: string;
  volumeMl: number | null;
  massG: number | null;
  molesMol: number | null;
  molesMmol: number | null;
}

export interface StoichiometrySummary {
  referenceReactantId: string | null;
  baseMolesMol: number | null; // moles corresponding to 1.0 equiv
  baseMolesMmol: number | null;
  reactants: Record<string, ComputedChemical>;
  solvents: Record<string, ComputedSolvent>;
  products: Record<string, ComputedChemical>;
  totalSolventVolumeMl: number;
  reactionMolarityM: number | null;
}

export interface SolventRecord {
  abbr: string;
  aliases: string[];
  nameEn: string;
  nameZh: string;
  cas: string;
  mw: number;
  density: number; // g/mL at 25 °C
  bp?: number; // °C
  smiles: string;
}

export interface ReagentRecord {
  abbr: string;
  aliases: string[];
  nameEn: string;
  nameZh: string;
  cas: string;
  mw: number;
  formula: string;
  smiles: string;
  density?: number;
}

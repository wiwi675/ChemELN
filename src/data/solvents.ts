import { ReagentRecord, SolventRecord } from '../types/eln';

/**
 * Curated laboratory solvents with IUPAC molecular weight and density at 25 °C (g/mL).
 * Covers >50 commonly used organic & aqueous synthesis solvents.
 */
export const SOLVENT_DATABASE: SolventRecord[] = [
  { abbr: 'THF', aliases: ['thf', 'tetrahydrofuran', '四氢呋喃'], nameEn: 'Tetrahydrofuran', nameZh: '四氢呋喃', cas: '109-99-9', mw: 72.106, density: 0.883, bp: 66, smiles: 'C1CCOC1' },
  { abbr: 'DCM', aliases: ['dcm', 'ch2cl2', 'dichloromethane', 'methylene chloride', '二氯甲烷'], nameEn: 'Dichloromethane', nameZh: '二氯甲烷', cas: '75-09-2', mw: 84.933, density: 1.325, bp: 40, smiles: 'ClCCl' },
  { abbr: 'DMF', aliases: ['dmf', 'n,n-dimethylformamide', 'dimethylformamide', '二甲基甲酰胺'], nameEn: 'N,N-Dimethylformamide', nameZh: 'N,N-二甲基甲酰胺', cas: '68-12-2', mw: 73.095, density: 0.944, bp: 153, smiles: 'CN(C)C=O' },
  { abbr: 'EtOAc', aliases: ['etoac', 'ea', 'acoet', 'ethyl acetate', '乙酸乙酯'], nameEn: 'Ethyl acetate', nameZh: '乙酸乙酯', cas: '141-78-6', mw: 88.106, density: 0.902, bp: 77, smiles: 'CCOC(C)=O' },
  { abbr: 'MeOH', aliases: ['meoh', 'ch3oh', 'methanol', '甲醇'], nameEn: 'Methanol', nameZh: '甲醇', cas: '67-56-1', mw: 32.042, density: 0.791, bp: 65, smiles: 'CO' },
  { abbr: 'EtOH', aliases: ['etoh', 'c2h5oh', 'ethanol', '乙醇'], nameEn: 'Ethanol', nameZh: '乙醇', cas: '64-17-5', mw: 46.069, density: 0.789, bp: 78, smiles: 'CCO' },
  { abbr: 'MeCN', aliases: ['mecn', 'acn', 'ch3cn', 'acetonitrile', '乙腈'], nameEn: 'Acetonitrile', nameZh: '乙腈', cas: '75-05-8', mw: 41.053, density: 0.786, bp: 82, smiles: 'CC#N' },
  { abbr: 'Tol', aliases: ['tol', 'toluene', 'phme', '甲苯'], nameEn: 'Toluene', nameZh: '甲苯', cas: '108-88-3', mw: 92.141, density: 0.865, bp: 111, smiles: 'Cc1ccccc1' },
  { abbr: 'DMSO', aliases: ['dmso', 'dimethyl sulfoxide', '二甲基亚砜'], nameEn: 'Dimethyl sulfoxide', nameZh: '二甲基亚砜', cas: '67-68-5', mw: 78.133, density: 1.100, bp: 189, smiles: 'CS(C)=O' },
  { abbr: 'H2O', aliases: ['h2o', 'water', '水', '纯水', '去离子水'], nameEn: 'Water', nameZh: '水', cas: '7732-18-5', mw: 18.015, density: 0.997, bp: 100, smiles: 'O' },
  { abbr: '1,4-Dioxane', aliases: ['dioxane', '1,4-dioxane', '二氧六环', '1,4-二氧六环'], nameEn: '1,4-Dioxane', nameZh: '1,4-二氧六环', cas: '123-91-1', mw: 88.106, density: 1.033, bp: 101, smiles: 'C1COCCO1' },
  { abbr: 'Et2O', aliases: ['et2o', 'ether', 'diethyl ether', '乙醚'], nameEn: 'Diethyl ether', nameZh: '乙醚', cas: '60-29-7', mw: 74.123, density: 0.713, bp: 35, smiles: 'CCOCC' },
  { abbr: 'CHCl3', aliases: ['chcl3', 'chloroform', '氯仿', '三氯甲烷'], nameEn: 'Chloroform', nameZh: '氯仿', cas: '67-66-3', mw: 119.378, density: 1.483, bp: 61, smiles: 'ClC(Cl)Cl' },
  { abbr: 'Acetone', aliases: ['acetone', 'me2co', '丙酮'], nameEn: 'Acetone', nameZh: '丙酮', cas: '67-64-1', mw: 58.080, density: 0.784, bp: 56, smiles: 'CC(C)=O' },
  { abbr: 'DCE', aliases: ['dce', '1,2-dce', '1,2-dichloroethane', '二氯乙烷', '1,2-二氯乙烷'], nameEn: '1,2-Dichloroethane', nameZh: '1,2-二氯乙烷', cas: '107-06-2', mw: 98.960, density: 1.253, bp: 84, smiles: 'ClCCCl' },
  { abbr: 'Hexane', aliases: ['hexane', 'hex', 'n-hexane', '正己烷', '己烷'], nameEn: 'n-Hexane', nameZh: '正己烷', cas: '110-54-3', mw: 86.178, density: 0.655, bp: 69, smiles: 'CCCCCC' },
  { abbr: 'Heptane', aliases: ['heptane', 'n-heptane', '正庚烷'], nameEn: 'n-Heptane', nameZh: '正庚烷', cas: '142-82-5', mw: 100.205, density: 0.684, bp: 98, smiles: 'CCCCCCC' },
  { abbr: 'Pentane', aliases: ['pentane', 'n-pentane', '正戊烷'], nameEn: 'n-Pentane', nameZh: '正戊烷', cas: '109-66-0', mw: 72.151, density: 0.626, bp: 36, smiles: 'CCCCC' },
  { abbr: 'CyH', aliases: ['cyh', 'cyclohexane', '环己烷'], nameEn: 'Cyclohexane', nameZh: '环己烷', cas: '110-82-7', mw: 84.162, density: 0.779, bp: 81, smiles: 'C1CCCCC1' },
  { abbr: 'MTBE', aliases: ['mtbe', 'tbme', 'methyl tert-butyl ether', '甲基叔丁基醚'], nameEn: 'Methyl tert-butyl ether', nameZh: '甲基叔丁基醚', cas: '1634-04-4', mw: 88.150, density: 0.740, bp: 55, smiles: 'COC(C)(C)C' },
  { abbr: '2-MeTHF', aliases: ['2-methf', 'methf', '2-methyltetrahydrofuran', '2-甲基四氢呋喃'], nameEn: '2-Methyltetrahydrofuran', nameZh: '2-甲基四氢呋喃', cas: '96-47-9', mw: 86.134, density: 0.854, bp: 80, smiles: 'CC1CCCO1' },
  { abbr: 'DME', aliases: ['dme', '1,2-dimethoxyethane', 'glyme', '乙二醇二甲醚'], nameEn: '1,2-Dimethoxyethane', nameZh: '乙二醇二甲醚', cas: '110-71-4', mw: 90.122, density: 0.867, bp: 85, smiles: 'COCCOC' },
  { abbr: 'CPME', aliases: ['cpme', 'cyclopentyl methyl ether', '环戊基甲醚'], nameEn: 'Cyclopentyl methyl ether', nameZh: '环戊基甲醚', cas: '5614-37-9', mw: 100.161, density: 0.860, bp: 106, smiles: 'COC1CCCC1' },
  { abbr: 'NMP', aliases: ['nmp', 'n-methyl-2-pyrrolidone', 'n-甲基吡咯烷酮'], nameEn: 'N-Methyl-2-pyrrolidone', nameZh: 'N-甲基吡咯烷酮', cas: '872-50-4', mw: 99.133, density: 1.028, bp: 202, smiles: 'CN1CCCC1=O' },
  { abbr: 'DMAc', aliases: ['dmac', 'dma', 'n,n-dimethylacetamide', '二甲基乙酰胺'], nameEn: 'N,N-Dimethylacetamide', nameZh: 'N,N-二甲基乙酰胺', cas: '127-19-5', mw: 87.122, density: 0.937, bp: 165, smiles: 'CC(=O)N(C)C' },
  { abbr: 'iPrOH', aliases: ['iproh', 'ipa', 'isopropanol', '2-propanol', '异丙醇'], nameEn: 'Isopropanol', nameZh: '异丙醇', cas: '67-63-0', mw: 60.096, density: 0.785, bp: 82, smiles: 'CC(C)O' },
  { abbr: 'tBuOH', aliases: ['tbuoh', 'tert-butanol', '叔丁醇'], nameEn: 'tert-Butanol', nameZh: '叔丁醇', cas: '75-65-0', mw: 74.123, density: 0.781, bp: 82, smiles: 'CC(C)(C)O' },
  { abbr: 'nBuOH', aliases: ['nbuoh', '1-butanol', '正丁醇'], nameEn: '1-Butanol', nameZh: '正丁醇', cas: '71-36-3', mw: 74.123, density: 0.810, bp: 118, smiles: 'CCCCO' },
  { abbr: 'HFIP', aliases: ['hfip', 'hexafluoroisopropanol', '六氟异丙醇'], nameEn: '1,1,1,3,3,3-Hexafluoro-2-propanol', nameZh: '六氟异丙醇', cas: '920-66-1', mw: 168.038, density: 1.596, bp: 58, smiles: 'OC(C(F)(F)F)C(F)(F)F' },
  { abbr: 'TFE', aliases: ['tfe', '2,2,2-trifluoroethanol', '三氟乙醇'], nameEn: '2,2,2-Trifluoroethanol', nameZh: '三氟乙醇', cas: '75-89-8', mw: 100.040, density: 1.382, bp: 74, smiles: 'OCC(F)(F)F' },
  { abbr: 'AcOH', aliases: ['acoh', 'hoac', 'acetic acid', '乙酸', '冰醋酸'], nameEn: 'Acetic acid', nameZh: '乙酸', cas: '64-19-7', mw: 60.052, density: 1.049, bp: 118, smiles: 'CC(=O)O' },
  { abbr: 'TFA', aliases: ['tfa', 'trifluoroacetic acid', '三氟乙酸'], nameEn: 'Trifluoroacetic acid', nameZh: '三氟乙酸', cas: '76-05-1', mw: 114.023, density: 1.489, bp: 72, smiles: 'OC(=O)C(F)(F)F' },
  { abbr: 'HCOOH', aliases: ['hcooh', 'formic acid', '甲酸'], nameEn: 'Formic acid', nameZh: '甲酸', cas: '64-18-6', mw: 46.025, density: 1.220, bp: 101, smiles: 'OC=O' },
  { abbr: 'Py', aliases: ['py', 'pyridine', '吡啶'], nameEn: 'Pyridine', nameZh: '吡啶', cas: '110-86-1', mw: 79.101, density: 0.982, bp: 115, smiles: 'c1ccncc1' },
  { abbr: 'PhH', aliases: ['phh', 'benzene', '苯'], nameEn: 'Benzene', nameZh: '苯', cas: '71-43-2', mw: 78.114, density: 0.876, bp: 80, smiles: 'c1ccccc1' },
  { abbr: 'PhCl', aliases: ['phcl', 'chlorobenzene', '氯苯'], nameEn: 'Chlorobenzene', nameZh: '氯苯', cas: '108-90-7', mw: 112.556, density: 1.106, bp: 131, smiles: 'Clc1ccccc1' },
  { abbr: 'o-DCB', aliases: ['o-dcb', '1,2-dichlorobenzene', '邻二氯苯'], nameEn: '1,2-Dichlorobenzene', nameZh: '邻二氯苯', cas: '95-50-1', mw: 147.001, density: 1.306, bp: 180, smiles: 'Clc1ccccc1Cl' },
  { abbr: 'PhCF3', aliases: ['phcf3', 'btf', 'trifluorotoluene', 'benzotrifluoride', '三氟甲苯'], nameEn: 'α,α,α-Trifluorotoluene', nameZh: '三氟甲苯', cas: '98-08-8', mw: 146.112, density: 1.188, bp: 102, smiles: 'FC(F)(F)c1ccccc1' },
  { abbr: 'Xylene', aliases: ['xylene', 'o-xylene', '二甲苯', '邻二甲苯'], nameEn: 'o-Xylene', nameZh: '邻二甲苯', cas: '95-47-6', mw: 106.168, density: 0.880, bp: 144, smiles: 'Cc1ccccc1C' },
  { abbr: 'Anisole', aliases: ['anisole', 'phome', '苯甲醚'], nameEn: 'Anisole', nameZh: '苯甲醚', cas: '100-66-3', mw: 108.140, density: 0.995, bp: 154, smiles: 'COc1ccccc1' },
  { abbr: 'CCl4', aliases: ['ccl4', 'carbon tetrachloride', '四氯化碳'], nameEn: 'Carbon tetrachloride', nameZh: '四氯化碳', cas: '56-23-5', mw: 153.822, density: 1.594, bp: 77, smiles: 'ClC(Cl)(Cl)Cl' },
  { abbr: 'MeNO2', aliases: ['meno2', 'nitromethane', '硝基甲烷'], nameEn: 'Nitromethane', nameZh: '硝基甲烷', cas: '75-52-5', mw: 61.040, density: 1.137, bp: 101, smiles: 'C[N+]([O-])=O' },
  { abbr: 'MEK', aliases: ['mek', '2-butanone', '丁酮'], nameEn: '2-Butanone', nameZh: '丁酮', cas: '78-93-3', mw: 72.107, density: 0.805, bp: 80, smiles: 'CCC(C)=O' },
  { abbr: 'iPrOAc', aliases: ['iproac', 'isopropyl acetate', '乙酸异丙酯'], nameEn: 'Isopropyl acetate', nameZh: '乙酸异丙酯', cas: '108-21-4', mw: 102.133, density: 0.872, bp: 89, smiles: 'CC(C)OC(C)=O' },
  { abbr: 'DMC', aliases: ['dmc', 'dimethyl carbonate', '碳酸二甲酯'], nameEn: 'Dimethyl carbonate', nameZh: '碳酸二甲酯', cas: '616-38-6', mw: 90.078, density: 1.070, bp: 90, smiles: 'COC(=O)OC' },
  { abbr: 'EG', aliases: ['eg', 'ethylene glycol', '乙二醇'], nameEn: 'Ethylene glycol', nameZh: '乙二醇', cas: '107-21-1', mw: 62.068, density: 1.113, bp: 197, smiles: 'OCCO' },
  { abbr: 'HMPA', aliases: ['hmpa', 'hexamethylphosphoramide', '六甲基磷酰三胺'], nameEn: 'Hexamethylphosphoramide', nameZh: '六甲基磷酰三胺', cas: '680-31-9', mw: 179.203, density: 1.030, bp: 233, smiles: 'CN(C)P(=O)(N(C)C)N(C)C' },
  { abbr: 'DMPU', aliases: ['dmpu', '1,3-dimethyl-3,4,5,6-tetrahydro-2(1h)-pyrimidinone'], nameEn: 'DMPU', nameZh: 'DMPU', cas: '7226-23-5', mw: 128.175, density: 1.064, bp: 246, smiles: 'CN1CCCN(C)C1=O' },
  { abbr: 'Sulfolane', aliases: ['sulfolane', '环丁砜'], nameEn: 'Sulfolane', nameZh: '环丁砜', cas: '126-33-0', mw: 120.171, density: 1.261, bp: 285, smiles: 'O=S1(=O)CCCC1' },
  { abbr: 'CS2', aliases: ['cs2', 'carbon disulfide', '二硫化碳'], nameEn: 'Carbon disulfide', nameZh: '二硫化碳', cas: '75-15-0', mw: 76.140, density: 1.263, bp: 46, smiles: 'S=C=S' },
  { abbr: 'Et3N', aliases: ['et3n', 'tea', 'triethylamine', '三乙胺'], nameEn: 'Triethylamine', nameZh: '三乙胺', cas: '121-44-8', mw: 101.193, density: 0.726, bp: 89, smiles: 'CCN(CC)CC' },
  { abbr: 'CDCl3', aliases: ['cdcl3', 'chloroform-d', '氘代氯仿'], nameEn: 'Chloroform-d', nameZh: '氘代氯仿', cas: '865-49-6', mw: 120.384, density: 1.500, bp: 61, smiles: '[2H]C(Cl)(Cl)Cl' },
  { abbr: 'DMSO-d6', aliases: ['dmso-d6', '氘代二甲基亚砜'], nameEn: 'Dimethyl sulfoxide-d6', nameZh: '氘代DMSO', cas: '2206-27-1', mw: 84.170, density: 1.190, bp: 189, smiles: '[2H]C([2H])([2H])S(=O)C([2H])([2H])[2H]' },
];

/**
 * Curated common lab reagents (especially inorganic salts, bases, catalysts, coupling reagents)
 * for instant offline CAS / abbreviation lookup.
 */
export const REAGENT_DATABASE: ReagentRecord[] = [
  { abbr: 'K2CO3', aliases: ['k2co3', 'potassium carbonate', '碳酸钾'], nameEn: 'Potassium carbonate', nameZh: '碳酸钾', cas: '584-08-7', mw: 138.205, formula: 'K2CO3', smiles: '[K+].[K+].[O-]C([O-])=O' },
  { abbr: 'Cs2CO3', aliases: ['cs2co3', 'cesium carbonate', '碳酸铯'], nameEn: 'Cesium carbonate', nameZh: '碳酸铯', cas: '534-17-8', mw: 325.820, formula: 'Cs2CO3', smiles: '[Cs+].[Cs+].[O-]C([O-])=O' },
  { abbr: 'Na2CO3', aliases: ['na2co3', 'sodium carbonate', '碳酸钠'], nameEn: 'Sodium carbonate', nameZh: '碳酸钠', cas: '497-19-8', mw: 105.988, formula: 'Na2CO3', smiles: '[Na+].[Na+].[O-]C([O-])=O' },
  { abbr: 'NaHCO3', aliases: ['nahco3', 'sodium bicarbonate', '碳酸氢钠'], nameEn: 'Sodium bicarbonate', nameZh: '碳酸氢钠', cas: '144-55-8', mw: 84.007, formula: 'NaHCO3', smiles: '[Na+].OC([O-])=O' },
  { abbr: 'K3PO4', aliases: ['k3po4', 'potassium phosphate', '磷酸钾'], nameEn: 'Potassium phosphate tribasic', nameZh: '磷酸钾', cas: '7778-53-2', mw: 212.266, formula: 'K3PO4', smiles: '[K+].[K+].[K+].[O-]P([O-])([O-])=O' },
  { abbr: 'NaOH', aliases: ['naoh', 'sodium hydroxide', '氢氧化钠'], nameEn: 'Sodium hydroxide', nameZh: '氢氧化钠', cas: '1310-73-2', mw: 39.997, formula: 'NaOH', smiles: '[Na+].[OH-]' },
  { abbr: 'KOH', aliases: ['koh', 'potassium hydroxide', '氢氧化钾'], nameEn: 'Potassium hydroxide', nameZh: '氢氧化钾', cas: '1310-58-3', mw: 56.106, formula: 'KOH', smiles: '[K+].[OH-]' },
  { abbr: 'LiOH', aliases: ['lioh', 'lithium hydroxide', '氢氧化锂'], nameEn: 'Lithium hydroxide', nameZh: '氢氧化锂', cas: '1310-65-2', mw: 23.948, formula: 'LiOH', smiles: '[Li+].[OH-]' },
  { abbr: 'NaH', aliases: ['nah', 'sodium hydride', '氢化钠'], nameEn: 'Sodium hydride', nameZh: '氢化钠', cas: '7646-69-7', mw: 23.998, formula: 'NaH', smiles: '[Na+].[H-]' },
  { abbr: 'KOtBu', aliases: ['kotbu', 't-buok', 'potassium tert-butoxide', '叔丁醇钾'], nameEn: 'Potassium tert-butoxide', nameZh: '叔丁醇钾', cas: '865-47-4', mw: 112.212, formula: 'C4H9KO', smiles: '[K+].CC(C)(C)[O-]' },
  { abbr: 'NaOtBu', aliases: ['naotbu', 't-buona', 'sodium tert-butoxide', '叔丁醇钠'], nameEn: 'Sodium tert-butoxide', nameZh: '叔丁醇钠', cas: '865-48-5', mw: 96.103, formula: 'C4H9NaO', smiles: '[Na+].CC(C)(C)[O-]' },
  { abbr: 'Et3N', aliases: ['et3n', 'tea', 'triethylamine', '三乙胺'], nameEn: 'Triethylamine', nameZh: '三乙胺', cas: '121-44-8', mw: 101.193, formula: 'C6H15N', smiles: 'CCN(CC)CC', density: 0.726 },
  { abbr: 'DIPEA', aliases: ['dipea', 'diea', 'hunig base', '二异丙基乙胺'], nameEn: 'N,N-Diisopropylethylamine', nameZh: 'N,N-二异丙基乙胺', cas: '7087-68-5', mw: 129.247, formula: 'C8H19N', smiles: 'CCN(C(C)C)C(C)C', density: 0.742 },
  { abbr: 'DMAP', aliases: ['dmap', '4-dimethylaminopyridine', '4-二甲氨基吡啶'], nameEn: '4-Dimethylaminopyridine', nameZh: '4-二甲氨基吡啶', cas: '1122-58-3', mw: 122.171, formula: 'C7H10N2', smiles: 'CN(C)c1ccncc1' },
  { abbr: 'DBU', aliases: ['dbu', '1,8-diazabicyclo[5.4.0]undec-7-ene'], nameEn: 'DBU', nameZh: 'DBU', cas: '6674-22-2', mw: 152.241, formula: 'C9H16N2', smiles: 'C1CCC2=NCCCN2CC1', density: 1.018 },
  { abbr: 'NaBH4', aliases: ['nabh4', 'sodium borohydride', '硼氢化钠'], nameEn: 'Sodium borohydride', nameZh: '硼氢化钠', cas: '16940-66-2', mw: 37.833, formula: 'NaBH4', smiles: '[Na+].[BH4-]' },
  { abbr: 'LiAlH4', aliases: ['lialh4', 'lah', 'lithium aluminum hydride', '四氢铝锂'], nameEn: 'Lithium aluminum hydride', nameZh: '四氢铝锂', cas: '16853-85-3', mw: 37.954, formula: 'LiAlH4', smiles: '[Li+].[AlH4-]' },
  { abbr: 'Pd(PPh3)4', aliases: ['pd(pph3)4', 'tetrakis', '四(三苯基膦)钯'], nameEn: 'Tetrakis(triphenylphosphine)palladium(0)', nameZh: '四(三苯基膦)钯', cas: '14221-01-3', mw: 1155.56, formula: 'C72H60P4Pd', smiles: '' },
  { abbr: 'Pd(OAc)2', aliases: ['pd(oac)2', 'palladium acetate', '醋酸钯'], nameEn: 'Palladium(II) acetate', nameZh: '醋酸钯', cas: '3375-31-3', mw: 224.51, formula: 'C4H6O4Pd', smiles: '' },
  { abbr: 'Pd(dppf)Cl2', aliases: ['pd(dppf)cl2', 'dppfpdcl2'], nameEn: '[1,1\'-Bis(diphenylphosphino)ferrocene]dichloropalladium(II)', nameZh: 'Pd(dppf)Cl2', cas: '72287-26-4', mw: 731.70, formula: 'C34H28Cl2FeP2Pd', smiles: '' },
  { abbr: 'CuI', aliases: ['cui', 'copper(i) iodide', '碘化亚铜'], nameEn: 'Copper(I) iodide', nameZh: '碘化亚铜', cas: '7681-65-4', mw: 190.45, formula: 'CuI', smiles: '[Cu]I' },
  { abbr: 'EDC·HCl', aliases: ['edc', 'edci', 'edc·hcl', 'edc.hcl'], nameEn: '1-Ethyl-3-(3-dimethylaminopropyl)carbodiimide HCl', nameZh: 'EDC盐酸盐', cas: '25952-53-8', mw: 191.703, formula: 'C8H18ClN3', smiles: 'CCN=C=NCCCN(C)C.Cl' },
  { abbr: 'HOBt', aliases: ['hobt', '1-hydroxybenzotriazole', '1-羟基苯并三唑'], nameEn: '1-Hydroxybenzotriazole', nameZh: '1-羟基苯并三唑', cas: '2592-95-2', mw: 135.126, formula: 'C6H5N3O', smiles: 'On1nnc2ccccc12' },
  { abbr: 'HATU', aliases: ['hatu'], nameEn: 'HATU', nameZh: 'HATU', cas: '148893-10-1', mw: 380.23, formula: 'C10H15F6N6OP', smiles: '' },
  { abbr: 'NBS', aliases: ['nbs', 'n-bromosuccinimide', 'n-溴代丁二酰亚胺'], nameEn: 'N-Bromosuccinimide', nameZh: 'N-溴代丁二酰亚胺', cas: '128-08-5', mw: 177.984, formula: 'C4H4BrNO2', smiles: 'O=C1CCC(=O)N1Br' },
  { abbr: 'Boc2O', aliases: ['boc2o', 'di-tert-butyl dicarbonate', '二碳酸二叔丁酯'], nameEn: 'Di-tert-butyl dicarbonate', nameZh: '二碳酸二叔丁酯', cas: '24424-99-5', mw: 218.249, formula: 'C10H18O5', smiles: 'CC(C)(C)OC(=O)OC(=O)OC(C)(C)C' },
  { abbr: 'm-CPBA', aliases: ['mcpba', 'm-cpba', '间氯过氧苯甲酸'], nameEn: '3-Chloroperbenzoic acid', nameZh: '间氯过氧苯甲酸', cas: '937-14-4', mw: 172.566, formula: 'C7H5ClO3', smiles: 'OOC(=O)c1cccc(Cl)c1' },
  { abbr: 'TsCl', aliases: ['tscl', 'tosyl chloride', '对甲苯磺酰氯'], nameEn: '4-Toluenesulfonyl chloride', nameZh: '对甲苯磺酰氯', cas: '98-59-9', mw: 190.644, formula: 'C7H7ClO2S', smiles: 'Cc1ccc(S(Cl)(=O)=O)cc1' },
  { abbr: 'MsCl', aliases: ['mscl', 'methanesulfonyl chloride', '甲基磺酰氯'], nameEn: 'Methanesulfonyl chloride', nameZh: '甲基磺酰氯', cas: '124-63-0', mw: 114.547, formula: 'CH3ClO2S', smiles: 'CS(Cl)(=O)=O', density: 1.480 },
  { abbr: 'SOCl2', aliases: ['socl2', 'thionyl chloride', '氯化亚砜'], nameEn: 'Thionyl chloride', nameZh: '氯化亚砜', cas: '7719-09-7', mw: 118.965, formula: 'Cl2OS', smiles: 'O=S(Cl)Cl', density: 1.638 },
];

export function findSolventLocal(query: string): SolventRecord | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  // Exact CAS or abbreviation match first
  const exact = SOLVENT_DATABASE.find(
    (s) =>
      s.cas.toLowerCase() === q ||
      s.abbr.toLowerCase() === q ||
      s.aliases.some((a) => a.toLowerCase() === q)
  );
  if (exact) return exact;
  return null;
}

export function searchSolventsLocal(query: string, limit = 10): SolventRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return SOLVENT_DATABASE.slice(0, limit);
  return SOLVENT_DATABASE.filter(
    (s) =>
      s.abbr.toLowerCase().includes(q) ||
      s.cas.toLowerCase().includes(q) ||
      s.nameEn.toLowerCase().includes(q) ||
      s.nameZh.toLowerCase().includes(q) ||
      s.aliases.some((a) => a.toLowerCase().includes(q))
  ).slice(0, limit);
}

export function findReagentLocal(query: string): ReagentRecord | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  return (
    REAGENT_DATABASE.find(
      (r) =>
        r.cas.toLowerCase() === q ||
        r.abbr.toLowerCase() === q ||
        r.aliases.some((a) => a.toLowerCase() === q)
    ) ?? null
  );
}

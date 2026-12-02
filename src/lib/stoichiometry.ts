import {
  ComputedChemical,
  ComputedSolvent,
  MassUnit,
  ReactionProtocol,
  StoichiometrySummary,
} from '../types/eln';

export function toGrams(value: number, unit: MassUnit): number {
  return unit === 'mg' ? value / 1000 : value;
}

export function toMilliliters(value: number, unit: 'mL' | 'L'): number {
  return unit === 'L' ? value * 1000 : value;
}

/**
 * Compute stoichiometry across all reactants, solvents, and products.
 * Uses full floating-point precision internally; rounding happens at presentation time.
 */
export function calculateStoichiometry(protocol: ReactionProtocol): StoichiometrySummary {
  const reactantsOut: Record<string, ComputedChemical> = {};
  const solventsOut: Record<string, ComputedSolvent> = {};
  const productsOut: Record<string, ComputedChemical> = {};

  // Find active reference reactant (must have isReference, valid massInput > 0, valid mw > 0, valid equiv > 0)
  let ref = protocol.reactants.find(
    (r) =>
      r.isReference &&
      r.massInput !== null &&
      r.massInput > 0 &&
      r.mw !== null &&
      r.mw > 0 &&
      r.equiv > 0
  );

  // Fallback: if designated reference has no mass, pick first reactant that has a valid massInput
  if (!ref) {
    ref = protocol.reactants.find(
      (r) =>
        r.massInput !== null &&
        r.massInput > 0 &&
        r.mw !== null &&
        r.mw > 0 &&
        r.equiv > 0
    );
  }

  let baseMolesMol: number | null = null;
  if (ref && ref.massInput !== null && ref.mw !== null) {
    const purityFactor = ref.purity > 0 && ref.purity <= 100 ? ref.purity / 100 : 1;
    const refMassG = toGrams(ref.massInput, ref.massUnit);
    const refMolesMol = (refMassG * purityFactor) / ref.mw;
    baseMolesMol = refMolesMol / ref.equiv;
  }

  // Compute all reactants
  for (const r of protocol.reactants) {
    if (baseMolesMol !== null && r.equiv > 0) {
      const molesMol = baseMolesMol * r.equiv;
      const molesMmol = molesMol * 1000;
      const purityFactor = r.purity > 0 && r.purity <= 100 ? r.purity / 100 : 1;
      const massG = r.mw !== null && r.mw > 0 ? (molesMol * r.mw) / purityFactor : null;
      const massMg = massG !== null ? massG * 1000 : null;
      const volumeMl =
        massG !== null && r.density !== null && r.density > 0 ? massG / r.density : null;

      reactantsOut[r.id] = {
        id: r.id,
        molesMol,
        molesMmol,
        massG,
        massMg,
        volumeMl,
      };
    } else {
      reactantsOut[r.id] = {
        id: r.id,
        molesMol: null,
        molesMmol: null,
        massG: null,
        massMg: null,
        volumeMl: null,
      };
    }
  }

  // Compute all solvents
  let totalSolventVolumeMl = 0;
  for (const s of protocol.solvents) {
    let volumeMl: number | null = null;
    let massG: number | null = null;
    let molesMol: number | null = null;

    if (s.inputMode === 'volume' && s.volumeValue !== null && s.volumeValue > 0) {
      volumeMl = toMilliliters(s.volumeValue, s.volumeUnit);
      if (s.density !== null && s.density > 0) {
        massG = volumeMl * s.density;
      }
    } else if (s.inputMode === 'mass' && s.massValue !== null && s.massValue > 0) {
      massG = toGrams(s.massValue, s.massUnit);
      if (s.density !== null && s.density > 0) {
        volumeMl = massG / s.density;
      }
    }

    if (massG !== null && s.mw !== null && s.mw > 0) {
      molesMol = massG / s.mw;
    }

    if (volumeMl !== null) {
      totalSolventVolumeMl += volumeMl;
    }

    solventsOut[s.id] = {
      id: s.id,
      volumeMl,
      massG,
      molesMol,
      molesMmol: molesMol !== null ? molesMol * 1000 : null,
    };
  }

  // Compute all products (100% theoretical yield)
  for (const p of protocol.products) {
    const ratio = p.equiv > 0 ? p.equiv : 1;
    if (baseMolesMol !== null) {
      const molesMol = baseMolesMol * ratio;
      const molesMmol = molesMol * 1000;
      const massG = p.mw !== null && p.mw > 0 ? molesMol * p.mw : null;
      const massMg = massG !== null ? massG * 1000 : null;
      productsOut[p.id] = {
        id: p.id,
        molesMol,
        molesMmol,
        massG,
        massMg,
        volumeMl: null,
      };
    } else {
      productsOut[p.id] = {
        id: p.id,
        molesMol: null,
        molesMmol: null,
        massG: null,
        massMg: null,
        volumeMl: null,
      };
    }
  }

  const reactionMolarityM =
    baseMolesMol !== null && totalSolventVolumeMl > 0
      ? baseMolesMol / (totalSolventVolumeMl / 1000)
      : null;

  return {
    referenceReactantId: ref?.id ?? null,
    baseMolesMol,
    baseMolesMmol: baseMolesMol !== null ? baseMolesMol * 1000 : null,
    reactants: reactantsOut,
    solvents: solventsOut,
    products: productsOut,
    totalSolventVolumeMl,
    reactionMolarityM,
  };
}

export function formatNumber(val: number | null, decimals = 2): string {
  if (val === null || !Number.isFinite(val)) return '—';
  return val.toFixed(decimals);
}

/**
 * Format mass intelligently: >= 1 g -> g (3 decimals or 2), < 1 g -> mg (1-2 decimals)
 */
export function formatSmartMass(massG: number | null, preferredUnit?: MassUnit): string {
  if (massG === null || !Number.isFinite(massG)) return '—';
  if (preferredUnit === 'g') {
    return `${massG >= 10 ? massG.toFixed(2) : massG.toFixed(3)} g`;
  }
  if (preferredUnit === 'mg') {
    const mg = massG * 1000;
    return `${mg >= 100 ? mg.toFixed(1) : mg.toFixed(2)} mg`;
  }
  if (massG >= 1) {
    return `${massG >= 10 ? massG.toFixed(2) : massG.toFixed(3)} g`;
  }
  const mg = massG * 1000;
  return `${mg >= 100 ? mg.toFixed(1) : mg.toFixed(2)} mg`;
}

export function formatSmartVolume(volumeMl: number | null): string {
  if (volumeMl === null || !Number.isFinite(volumeMl)) return '—';
  if (volumeMl >= 1000) {
    return `${(volumeMl / 1000).toFixed(2)} L`;
  }
  if (volumeMl < 0.1) {
    return `${(volumeMl * 1000).toFixed(1)} µL`;
  }
  return `${volumeMl >= 10 ? volumeMl.toFixed(1) : volumeMl.toFixed(2)} mL`;
}

export function formatSmartMoles(molesMmol: number | null): string {
  if (molesMmol === null || !Number.isFinite(molesMmol)) return '—';
  if (molesMmol >= 1000) {
    return `${(molesMmol / 1000).toFixed(3)} mol`;
  }
  if (molesMmol < 0.01) {
    return `${(molesMmol * 1000).toFixed(1)} µmol`;
  }
  return `${molesMmol >= 10 ? molesMmol.toFixed(2) : molesMmol.toFixed(3)} mmol`;
}

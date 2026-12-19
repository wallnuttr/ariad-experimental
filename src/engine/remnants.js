import { INITIAL_REMNANTS } from '../data/presets.js';

const STORAGE_KEY = 'ariad_experimental_remnants_v2';
const SAVED_PLANS_KEY = 'ariad_experimental_saved_plans_v2';

export function loadRemnants() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...INITIAL_REMNANTS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore storage errors
  }
  return [...INITIAL_REMNANTS];
}

export function saveRemnants(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function loadSavedPlanSignatures() {
  try {
    const raw = window.localStorage.getItem(SAVED_PLANS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore storage errors
  }
  return [];
}

export function savePlanSignatures(list) {
  try {
    window.localStorage.setItem(SAVED_PLANS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function resetRemnants() {
  saveRemnants(INITIAL_REMNANTS);
  savePlanSignatures([]);
  return [...INITIAL_REMNANTS];
}

export function nextRemnantCode(existingList) {
  const nums = existingList
    .map((r) => {
      const m = String(r.id).match(/(\d+)$/);
      return m ? parseInt(m[1], 10) : 100;
    })
    .filter((n) => !Number.isNaN(n));
  const maxNum = nums.length > 0 ? Math.max(...nums) : 400;
  return `ART-${maxNum + 1}`;
}

export function buildOrderSignature({ materialId, plateId, kerfCm, trimCm, enablePooling, enableRemnants, parts }) {
  const partSig = parts
    .map((p) => `${p.customer}|${p.name}|${p.widthCm}x${p.heightCm}|${p.qty}|${p.grainLock ? 1 : 0}`)
    .sort()
    .join(';');
  return `${materialId}|${plateId}|${kerfCm}|${trimCm}|${enablePooling ? 1 : 0}|${enableRemnants ? 1 : 0}|${partSig}`;
}

export function commitGeneratedRemnants({
  existingRemnants,
  savedPlanSignatures,
  planSignature,
  orderSignature,
  material,
  generatedRemnants,
  verifiedOverrides = null,
}) {
  if (!generatedRemnants || generatedRemnants.length === 0) {
    return { added: [], nextRemnants: existingRemnants, nextSignatures: savedPlanSignatures, alreadySaved: false };
  }
  if (savedPlanSignatures.includes(planSignature)) {
    return { added: [], nextRemnants: existingRemnants, nextSignatures: savedPlanSignatures, alreadySaved: true };
  }

  const nextRemnants = [...existingRemnants];
  const added = [];
  generatedRemnants.forEach((rem, idx) => {
    const ov = verifiedOverrides?.[idx] || null;
    if (ov?.discardAsScrap) return;

    const finalW = Math.max(10, Number(ov?.widthCm ?? rem.w) || rem.w);
    const finalH = Math.max(10, Number(ov?.heightCm ?? rem.h) || rem.h);
    const rackSlot = (ov?.rackSlot || `Dikey Raf D-0${idx + 1}`).trim();
    const code = nextRemnantCode(nextRemnants);
    const entry = {
      id: code,
      materialId: material.id,
      label: `${rackSlot} · ${material.name}`,
      rackSlot,
      stackDepth: 1,
      batchLot: rem.batchLot || material.defaultLot || 'LOT-2026-A1',
      widthCm: +finalW.toFixed(1),
      heightCm: +finalH.toFixed(1),
      daysInShelf: 0,
      sourceJob: rem.fromSheetLabel,
      plannedUseNote: (ov?.plannedUseNote || 'Sonraki uyumlu siparişte Best-Fit öncelikli').trim(),
      verifiedByOperator: Boolean(ov),
      createdFromOrderSignature: orderSignature,
    };
    nextRemnants.unshift(entry);
    added.push(entry);
  });

  return {
    added,
    nextRemnants,
    nextSignatures: [...savedPlanSignatures, planSignature],
    alreadySaved: false,
  };
}

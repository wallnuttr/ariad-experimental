/**
 * Arka planda çalışan depo kapasite & kenar sıfırlama politikası.
 * Doluluk %70 -> DRAIN, %85 -> CRITICAL (minimum artık eşiği büyütülür).
 */

export const DEFAULT_WAREHOUSE_SETTINGS = {
  maxRemnantCount: 16,
  maxRemnantAreaM2: 18,
  drainThresholdPct: 70,
  criticalThresholdPct: 85,
  remnantTrimBufferCm: 0.3, // 3 mm artık kenar sıfırlama payı
};

export function evaluateWarehousePolicy(remnants = [], settings = DEFAULT_WAREHOUSE_SETTINGS, baseMinCm = 40) {
  const cfg = { ...DEFAULT_WAREHOUSE_SETTINGS, ...settings };
  const activeCount = remnants.length;
  const activeAreaM2 = +(remnants.reduce((s, r) => s + (r.widthCm * r.heightCm) / 10000, 0)).toFixed(2);
  const agedCount = remnants.filter((r) => (Number(r.daysInShelf) || 0) >= 30).length;
  const occupancyPct = +Math.max(
    (activeCount / cfg.maxRemnantCount) * 100,
    (activeAreaM2 / cfg.maxRemnantAreaM2) * 100
  ).toFixed(1);

  const isCritical = occupancyPct >= cfg.criticalThresholdPct;
  const isDrain = !isCritical && occupancyPct >= cfg.drainThresholdPct;
  const regime = isCritical ? 'CRITICAL' : isDrain ? 'DRAIN' : 'NORMAL';
  const multiplier = isCritical ? 1.4 : isDrain ? 1.15 : 1.0;

  return {
    regime,
    activeCount,
    activeAreaM2,
    occupancyPct,
    agedCount,
    remnantTrimBufferCm: cfg.remnantTrimBufferCm,
    effectiveMinRemnantCm: Math.round(baseMinCm * multiplier),
  };
}

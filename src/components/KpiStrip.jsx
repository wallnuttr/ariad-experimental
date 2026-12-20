import React from 'react';
import { DEMO_SCENARIOS, IRREGULAR_DEMO_SCENARIOS } from '../data/presets.js';

const TL_FMT = new Intl.NumberFormat('tr-TR');

const CLEAN_MATERIAL_LABELS = {
  'mdflam-18': 'MDFLAM',
  'acp-4': 'Kompozit',
  'dkp-15': 'DKP Sac',
};

export default function KpiStrip({
  result,
  hasCalculated,
  calculationVersion = 0,
  cuttingMode = 'guillotine',
  activeScenarioId,
  onSelectScenario,
}) {
  const { baseline, active, savings, bboxComparison } = result;
  const isIrregular = cuttingMode === 'irregular';
  const scenarios = isIrregular ? IRREGULAR_DEMO_SCENARIOS : DEMO_SCENARIOS;
  const scrapWidth = hasCalculated ? Math.max(4, Math.min(100, active.trueScrapPct)) : 0;
  const baseWidth = hasCalculated ? Math.max(4, Math.min(100, baseline.wastePct)) : 0;

  return (
    <section className="no-print command-band border-b border-[#081529] text-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Clean horizontal metric rail with hairline dividers (no nested boxes) */}
        <div
          key={hasCalculated ? `kpi-${calculationVersion}` : 'kpi-empty'}
          className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-white/12 lg:max-w-[740px]"
        >
          {/* Metric 1: Net Savings */}
          <div className={`sm:pr-6 ${hasCalculated ? 'kpi-reveal' : ''}`}>
            <div className="text-[11px] font-medium text-[#8FAECB]">
              {isIrregular ? 'Net Tasarruf · Düzensiz' : 'Net Tasarruf'}
            </div>
            {hasCalculated ? (
              <div className="mt-0.5 flex items-baseline gap-2 whitespace-nowrap">
                <span className="font-mono-num text-[23px] font-extrabold leading-none tracking-[-0.02em] text-[#2EE6D6]">
                  {TL_FMT.format(Math.round(savings.netSavedTl))}&nbsp;TL
                </span>
                <span className="font-mono-num text-[11.5px] font-semibold text-[#A7F6EE]">
                  {baseline.plates} → {active.newPlatesCount} plaka
                </span>
              </div>
            ) : (
              <div className="mt-0.5 font-mono-num text-[20px] font-semibold text-white/30">—</div>
            )}
          </div>

          {/* Metric 2: Net Scrap */}
          <div
            style={hasCalculated ? { animationDelay: '85ms' } : undefined}
            className={`sm:px-6 ${hasCalculated ? 'kpi-reveal' : ''}`}
          >
            <div className="text-[11px] font-medium text-[#8FAECB]">
              {isIrregular ? 'Poligon Hurdası' : 'Net Hurda'}
            </div>
            {hasCalculated ? (
              <div>
                <div className="mt-0.5 flex items-baseline gap-2 whitespace-nowrap">
                  <span className="font-mono-num text-[23px] font-extrabold leading-none tracking-[-0.02em] text-white">
                    %{active.trueScrapPct.toFixed(1)}
                  </span>
                  <span className="font-mono-num text-[11.5px] text-[#8FAECB]">
                    {isIrregular ? `kutu %${baseline.wastePct.toFixed(1)}` : `klasik %${baseline.wastePct.toFixed(1)}`}
                  </span>
                </div>
                <div className="mt-1.5 h-[3px] w-full max-w-[160px] overflow-hidden rounded-full bg-white/10">
                  <div className="relative h-full w-full">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-white/25"
                      style={{ width: `${baseWidth}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-[#2EE6D6]"
                      style={{ width: `${scrapWidth}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-0.5 font-mono-num text-[20px] font-semibold text-white/30">—</div>
            )}
          </div>

          {/* Metric 3: Remnant Shelf / Interlocking */}
          <div
            style={hasCalculated ? { animationDelay: '170ms' } : undefined}
            className={`sm:pl-6 ${hasCalculated ? 'kpi-reveal' : ''}`}
          >
            <div className="text-[11px] font-medium text-[#8FAECB]">
              {isIrregular ? 'Kenetlenme & Artık' : 'Raf Artığı Kullanımı'}
            </div>
            {hasCalculated ? (
              <div className="mt-0.5 flex items-baseline gap-2 whitespace-nowrap">
                <span className="font-mono-num text-[23px] font-extrabold leading-none tracking-[-0.02em] text-white">
                  {isIrregular ? (
                    <>
                      {bboxComparison?.interlockedCount || 0}&nbsp;
                      <span className="text-[13px] font-semibold text-[#C6D8EC]">parça</span>
                    </>
                  ) : (
                    <>
                      {active.remnantsUsedCount}&nbsp;
                      <span className="text-[13px] font-semibold text-[#C6D8EC]">adet</span>
                    </>
                  )}
                </span>
                <span className="font-mono-num text-[11.5px] text-[#8FAECB]">
                  {isIrregular
                    ? `${active.remnantsUsedCount} raf artığı`
                    : `${active.generatedRemnants.length} temiz artık`}
                </span>
              </div>
            ) : (
              <div className="mt-0.5 font-mono-num text-[20px] font-semibold text-white/30">—</div>
            )}
          </div>
        </div>

        {/* Single source of truth for material & scenario switching */}
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg bg-white/[0.06] p-1 ring-1 ring-white/12"
          role="group"
          aria-label="Malzeme ve demo senaryosu"
        >
          {scenarios.map((sc) => {
            const isActive = sc.id === activeScenarioId;
            const cleanLabel = CLEAN_MATERIAL_LABELS[sc.materialId] || sc.shortLabel;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] ${
                  isActive
                    ? 'bg-[#00B5AD] text-[#07202D] shadow-xs'
                    : 'text-[#C6D8EC] hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {cleanLabel}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

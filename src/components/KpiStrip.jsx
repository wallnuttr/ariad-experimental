import React from 'react';
import { TrendingDown, Layers, Sparkles } from 'lucide-react';
import { DEMO_SCENARIOS, IRREGULAR_DEMO_SCENARIOS } from '../data/presets.js';

const TL_FMT = new Intl.NumberFormat('tr-TR');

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
    <section className="no-print command-band border-b border-[#0B1B33] text-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        {/* Executive glassmorphic KPI tiles */}
        <div
          key={hasCalculated ? `kpi-${calculationVersion}` : 'kpi-empty'}
          className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3 lg:max-w-[780px]"
        >
          {/* Tile 1: Net Savings */}
          <div
            className={`rounded-xl border border-[#2EE6D6]/25 bg-white/[0.06] px-4 py-3 backdrop-blur-xs ${
              hasCalculated ? 'kpi-reveal' : ''
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#9EC0DF]">
              <span>{isIrregular ? 'Net Tasarruf (Düzensiz)' : 'Net Tasarruf'}</span>
              <Sparkles className="h-3.5 w-3.5 text-[#2EE6D6]" aria-hidden="true" />
            </div>
            {hasCalculated ? (
              <div className="mt-1 flex items-baseline gap-2 whitespace-nowrap">
                <span className="font-mono-num text-[22px] font-extrabold leading-none text-[#2EE6D6]">
                  {TL_FMT.format(Math.round(savings.netSavedTl))}&nbsp;TL
                </span>
                <span className="rounded-full bg-[#2EE6D6]/15 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#A7F6EE]">
                  {baseline.plates} → {active.newPlatesCount} plaka
                </span>
              </div>
            ) : (
              <div className="mt-1 font-mono-num text-[20px] font-semibold text-white/35">—</div>
            )}
          </div>

          {/* Tile 2: Net Scrap Drop with instant visual bar */}
          <div
            style={hasCalculated ? { animationDelay: '90ms' } : undefined}
            className={`rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 backdrop-blur-xs ${
              hasCalculated ? 'kpi-reveal' : ''
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#9EC0DF]">
              <span>{isIrregular ? 'Gerçek Poligon Hurdası' : 'Net Hurda'}</span>
              <TrendingDown className="h-3.5 w-3.5 text-[#2EE6D6]" aria-hidden="true" />
            </div>
            {hasCalculated ? (
              <>
                <div className="mt-1 flex items-baseline gap-2 whitespace-nowrap">
                  <span className="font-mono-num text-[22px] font-extrabold leading-none text-white">
                    %{active.trueScrapPct.toFixed(1)}
                  </span>
                  <span className="font-mono-num text-[11px] text-[#9EC0DF]">
                    {isIrregular ? `kutu %${baseline.wastePct.toFixed(1)}` : `klasik %${baseline.wastePct.toFixed(1)}`}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="relative h-full w-full">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-white/20"
                      style={{ width: `${baseWidth}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-[#2EE6D6]"
                      style={{ width: `${scrapWidth}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-1 font-mono-num text-[20px] font-semibold text-white/35">—</div>
            )}
          </div>

          {/* Tile 3: Remnant Shelf / Interlocking Efficiency */}
          <div
            style={hasCalculated ? { animationDelay: '180ms' } : undefined}
            className={`rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 backdrop-blur-xs ${
              hasCalculated ? 'kpi-reveal' : ''
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#9EC0DF]">
              <span>{isIrregular ? 'Kenetlenme & Raf Artığı' : 'Raf Artığı Kullanımı'}</span>
              <Layers className="h-3.5 w-3.5 text-[#2EE6D6]" aria-hidden="true" />
            </div>
            {hasCalculated ? (
              <div className="mt-1 flex items-baseline gap-2 whitespace-nowrap">
                <span className="font-mono-num text-[22px] font-extrabold leading-none text-white">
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
                <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#9EC0DF]">
                  {isIrregular
                    ? `${active.remnantsUsedCount} raf artığı`
                    : `${active.generatedRemnants.length} temiz artık`}
                </span>
              </div>
            ) : (
              <div className="mt-1 font-mono-num text-[20px] font-semibold text-white/35">—</div>
            )}
          </div>
        </div>

        {/* Sector scenario pills */}
        <div
          className="flex flex-wrap items-center gap-1 rounded-xl border border-white/12 bg-white/[0.06] p-1"
          role="group"
          aria-label="Hazır demo senaryoları"
        >
          {scenarios.map((sc) => {
            const isActive = sc.id === activeScenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`rounded-lg px-3 py-2 text-[12px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] ${
                  isActive
                    ? 'bg-[#00B5AD] text-[#07202D] shadow-xs'
                    : 'text-[#C6D8EC] hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {sc.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

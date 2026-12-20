import React from 'react';
import { DEMO_SCENARIOS } from '../data/presets.js';

const TL_FMT = new Intl.NumberFormat('tr-TR');

export default function KpiStrip({ result, hasCalculated, calculationVersion, activeScenarioId, onSelectScenario }) {
  const { baseline, active, savings } = result;

  return (
    <section className="no-print border-b border-[#E5E4DE] bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-3.5 sm:px-6">
        {/* Strictly 3 spacious, high-signal metrics */}
        <div
          key={hasCalculated ? `kpi-${calculationVersion}` : 'kpi-empty'}
          className={`flex flex-wrap items-baseline gap-x-8 gap-y-2 ${hasCalculated ? 'kpi-reveal' : ''}`}
        >
          <div>
            <span className="text-[12px] text-[#5E6066]">Net tasarruf </span>
            {hasCalculated ? (
              <>
                <span className="font-mono-num text-[18px] font-semibold text-[#1E6B4C]">
                  {TL_FMT.format(Math.round(savings.netSavedTl))}&nbsp;TL
                </span>
                <span className="ml-1.5 font-mono-num text-[12px] text-[#5E6066]">
                  {baseline.plates} → {active.newPlatesCount} plaka
                </span>
              </>
            ) : (
              <span className="font-mono-num text-[18px] font-semibold text-[#9A9CA3]">—</span>
            )}
          </div>

          <div>
            <span className="text-[12px] text-[#5E6066]">Net hurda </span>
            {hasCalculated ? (
              <>
                <span className="font-mono-num text-[18px] font-semibold text-[#141517]">
                  %{active.trueScrapPct.toFixed(1)}
                </span>
                <span className="ml-1.5 text-[12px] text-[#5E6066]">
                  klasik %{baseline.wastePct.toFixed(1)}
                </span>
              </>
            ) : (
              <span className="font-mono-num text-[18px] font-semibold text-[#9A9CA3]">—</span>
            )}
          </div>

          <div>
            <span className="text-[12px] text-[#5E6066]">Raf artığı </span>
            {hasCalculated ? (
              <>
                <span className="font-mono-num text-[18px] font-semibold text-[#141517]">
                  {active.remnantsUsedCount}
                </span>
                <span className="ml-1.5 text-[12px] text-[#5E6066]">adet kullanıldı</span>
              </>
            ) : (
              <span className="font-mono-num text-[18px] font-semibold text-[#9A9CA3]">—</span>
            )}
          </div>
        </div>

        {/* 3 balanced sector scenario pills */}
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Hazır demo senaryoları">
          {DEMO_SCENARIOS.map((sc) => {
            const isActive = sc.id === activeScenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
                  isActive
                    ? 'bg-[#141517] text-white'
                    : 'text-[#5E6066] hover:bg-[#F3F2EE] hover:text-[#141517]'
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

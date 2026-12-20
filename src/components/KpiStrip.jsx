import React from 'react';
import { DEMO_SCENARIOS } from '../data/presets.js';

const TL_FMT = new Intl.NumberFormat('tr-TR');

export default function KpiStrip({ result, hasCalculated, activeScenarioId, onSelectScenario }) {
  const { baseline, active, savings } = result;

  return (
    <section className="no-print border-b border-[#D8E4EE] bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-3.5 sm:px-6">
        {/* Strictly 3 spacious, high-signal metrics */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="rounded-lg border border-[#B4E6E2] bg-[#E7F8F7]/60 px-3.5 py-1.5">
            <span className="text-[12px] font-medium text-[#3E5269]">Net tasarruf </span>
            {hasCalculated ? (
              <>
                <span className="font-mono-num text-[18px] font-bold text-[#0B7A75]">
                  {TL_FMT.format(Math.round(savings.netSavedTl))}&nbsp;TL
                </span>
                <span className="ml-1.5 font-mono-num text-[12px] font-medium text-[#3E5269]">
                  ({baseline.plates} → {active.newPlatesCount} plaka)
                </span>
              </>
            ) : (
              <span className="font-mono-num text-[18px] font-semibold text-[#8EA2B8]">—</span>
            )}
          </div>

          <div className="px-1">
            <span className="text-[12px] font-medium text-[#52667D]">Net hurda </span>
            {hasCalculated ? (
              <>
                <span className="font-mono-num text-[18px] font-bold text-[#0F2544]">
                  %{active.trueScrapPct.toFixed(1)}
                </span>
                <span className="ml-1.5 text-[12px] text-[#52667D]">
                  (klasik %{baseline.wastePct.toFixed(1)})
                </span>
              </>
            ) : (
              <span className="font-mono-num text-[18px] font-semibold text-[#8EA2B8]">—</span>
            )}
          </div>

          <div className="px-1">
            <span className="text-[12px] font-medium text-[#52667D]">Önlenen karbon </span>
            {hasCalculated ? (
              <span className="font-mono-num text-[18px] font-bold text-[#0F2544]">
                {savings.savedCo2Kg}&nbsp;kg CO₂
              </span>
            ) : (
              <span className="font-mono-num text-[18px] font-semibold text-[#8EA2B8]">—</span>
            )}
          </div>
        </div>

        {/* 3 balanced sector scenario pills */}
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F6FA] p-1"
          role="group"
          aria-label="Hazır demo senaryoları"
        >
          {DEMO_SCENARIOS.map((sc) => {
            const isActive = sc.id === activeScenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`rounded-md px-3 py-1.5 text-[12px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                  isActive
                    ? 'bg-[#0F2544] text-white shadow-2xs'
                    : 'text-[#52667D] hover:bg-white hover:text-[#0F2544]'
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

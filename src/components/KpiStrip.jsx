import React from 'react';
import { DEMO_SCENARIOS } from '../data/presets.js';

const TL_FMT = new Intl.NumberFormat('tr-TR');

export default function KpiStrip({ result, activeScenarioId, onSelectScenario, onOpenRemnantsTab }) {
  const { baseline, active, savings, warehousePolicy } = result;
  const depotTone =
    warehousePolicy?.regime === 'CRITICAL'
      ? 'text-[#A33622]'
      : warehousePolicy?.regime === 'DRAIN'
        ? 'text-[#B8501A]'
        : 'text-[#1E6B4C]';

  return (
    <section className="no-print border-b border-[#E5E4DE] bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-3 sm:px-6">
        {/* Quiet inline metrics at comfortable reading size */}
        <div className="flex flex-wrap items-baseline gap-x-7 gap-y-2">
          <div>
            <span className="text-[12px] text-[#5E6066]">Net tasarruf </span>
            <span className="font-mono-num text-[17px] font-semibold text-[#1E6B4C]">
              {TL_FMT.format(Math.round(savings.netSavedTl))}&nbsp;TL
            </span>
            <span className="ml-1.5 font-mono-num text-[12px] text-[#5E6066]">
              ({baseline.plates} → {active.newPlatesCount} plaka)
            </span>
          </div>

          <div>
            <span className="text-[12px] text-[#5E6066]">Net hurda </span>
            <span className="font-mono-num text-[17px] font-semibold text-[#141517]">
              %{active.trueScrapPct.toFixed(1)}
            </span>
            <span className="ml-1.5 text-[12px] text-[#5E6066]">
              (klasik %{baseline.wastePct.toFixed(1)})
            </span>
          </div>

          <div>
            <span className="text-[12px] text-[#5E6066]">Raf artığı </span>
            <span className="font-mono-num text-[17px] font-semibold text-[#141517]">
              {active.remnantsUsedCount}
            </span>
            <span className="ml-1 text-[12px] text-[#5E6066]">kullanıldı</span>
          </div>

          {warehousePolicy && (
            <button
              type="button"
              onClick={onOpenRemnantsTab}
              className="text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
              title={warehousePolicy.regimeLabel}
            >
              <span className="text-[12px] text-[#5E6066]">Depo </span>
              <span className={`font-mono-num text-[17px] font-semibold ${depotTone}`}>
                %{warehousePolicy.occupancyPct}
              </span>
              <span className="ml-1 text-[12px] text-[#5E6066]">
                {warehousePolicy.regime === 'CRITICAL'
                  ? '· Kritik'
                  : warehousePolicy.regime === 'DRAIN'
                    ? '· Eritme'
                    : '· Normal'}
              </span>
            </button>
          )}

          <div>
            <span className="text-[12px] text-[#5E6066]">Önlenen karbon </span>
            <span className="font-mono-num text-[17px] font-semibold text-[#141517]">
              {savings.savedCo2Kg}&nbsp;kg CO₂
            </span>
          </div>
        </div>

        {/* Clean scenario switcher — tucked neatly on the right instead of crowding the navbar */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Hazır demo senaryoları">
          {DEMO_SCENARIOS.map((sc) => {
            const isActive = sc.id === activeScenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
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

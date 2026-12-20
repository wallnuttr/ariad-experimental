import React from 'react';
import { Printer, RotateCcw } from 'lucide-react';
import { BRAND_NAME, MATERIALS } from '../data/presets.js';

export default function Header({
  view,
  onChangeView,
  cuttingMode = 'guillotine',
  onChangeCuttingMode,
  materialId,
  onSelectMaterial,
  health,
  onOpenReport,
  onResetAll,
}) {
  const aiOnline = Boolean(health?.eachlabsConfigured || health?.geminiConfigured);
  const aiLabel = health?.eachlabsConfigured
    ? 'Eachlabs Canlı'
    : health?.geminiConfigured
      ? 'Gemini Canlı'
      : 'Yerel Mod';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#0B1B33]/95 text-white backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-md focus:bg-[#00B5AD] focus:px-3 focus:py-1.5 focus:text-[13px] focus:font-bold focus:text-[#07202D]"
      >
        İçeriğe geç
      </a>

      <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Geometric Brand Mark + Seamless Navigation */}
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onChangeView('home')}
            className="group inline-flex items-center gap-2.5 text-left text-[15px] font-bold tracking-[-0.02em] text-white transition-colors hover:text-[#2EE6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B33]"
            translate="no"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2EE6D6]/35 bg-[#122D52] shadow-inner transition-colors group-hover:border-[#2EE6D6]"
            >
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
                <rect x="3" y="3" width="18" height="18" rx="2.5" stroke="#2EE6D6" strokeWidth="1.8" />
                <line x1="12" y1="3" x2="12" y2="21" stroke="#2EE6D6" strokeWidth="1.6" />
                <line x1="12" y1="13" x2="21" y2="13" stroke="#E06D1F" strokeWidth="1.8" />
                <rect x="5" y="5" width="5" height="14" rx="0.8" fill="#2EE6D6" fillOpacity="0.28" />
              </svg>
            </span>
            <span>{BRAND_NAME}</span>
          </button>

          <nav aria-label="Ana gezinme" className="flex items-center gap-1 rounded-lg bg-white/[0.06] p-1 ring-1 ring-white/10">
            {[
              { id: 'home', label: 'Ana Sayfa' },
              { id: 'app', label: 'Çalışma Alanı' },
            ].map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  className={`rounded-md px-3.5 py-1.5 text-[13px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] ${
                    active
                      ? 'bg-white text-[#0F2544] shadow-xs'
                      : 'text-[#B9CCE2] hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Contextual dark-glass controls */}
        {view === 'home' ? (
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[12px] font-medium text-[#D5E4F4] sm:inline-flex">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${aiOnline ? 'bg-[#2EE6D6]' : 'bg-[#F59E56]'}`}
              />
              {aiLabel}
            </span>
            <button
              type="button"
              onClick={() => onChangeView('app')}
              className="rounded-lg bg-[#00B5AD] px-4 py-2 text-[13px] font-bold text-[#07202D] shadow-xs transition-colors hover:bg-[#2EE6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B33]"
            >
              Kokpiti Aç
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {onChangeCuttingMode && (
              <div
                role="group"
                aria-label="Kesim motoru modu"
                className="hidden items-center gap-0.5 rounded-lg bg-white/[0.07] p-0.5 ring-1 ring-white/15 sm:inline-flex"
              >
                {[
                  { id: 'guillotine', label: 'Giyotin (Düz)' },
                  { id: 'irregular', label: 'Kıvrımlı CNC / Lazer' },
                ].map((m) => {
                  const active = cuttingMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeCuttingMode(m.id)}
                      className={`rounded-md px-2.5 py-1 text-[12px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] ${
                        active
                          ? 'bg-[#00B5AD] text-[#07202D] shadow-xs'
                          : 'text-[#C6D8EC] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            )}

            <label htmlFor="header-material" className="sr-only">
              Malzeme seçimi
            </label>
            <select
              id="header-material"
              name="material"
              value={materialId}
              onChange={(e) => onSelectMaterial(e.target.value)}
              className="min-h-[38px] rounded-lg border border-white/20 bg-[#143056] px-3 py-1.5 text-[13px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6]"
            >
              {MATERIALS.map((m) => (
                <option key={m.id} value={m.id} className="bg-[#0F2544] text-white">
                  {m.name}
                </option>
              ))}
            </select>

            <span
              title={
                health?.eachlabsConfigured
                  ? 'Eachlabs API anahtarı aktif'
                  : health?.geminiConfigured
                    ? `Gemini API (${health.geminiModel || 'gemini-3.5-flash-lite'}) aktif`
                    : 'Yerel ayrıştırıcı aktif'
              }
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium md:inline-flex ${
                aiOnline
                  ? 'border-[#2EE6D6]/35 bg-[#2EE6D6]/12 text-[#7CF3E8]'
                  : 'border-[#F59E56]/35 bg-[#F59E56]/12 text-[#FBC08D]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${aiOnline ? 'bg-[#2EE6D6]' : 'bg-[#F59E56]'}`}
              />
              {aiLabel}
            </span>

            <button
              type="button"
              onClick={onResetAll}
              aria-label="Senaryo ve artık rafını sıfırla"
              title="Senaryo ve artık rafını sıfırla"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-[#C6D8EC] transition-colors hover:border-[#2EE6D6]/50 hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#00B5AD] px-3.5 py-1.5 text-[13px] font-bold text-[#07202D] shadow-xs transition-colors hover:bg-[#2EE6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B33]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Teklif &amp; PDF</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

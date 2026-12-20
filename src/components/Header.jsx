import React from 'react';
import { Printer, RotateCcw } from 'lucide-react';
import { BRAND_NAME, BRAND_MAKER } from '../data/presets.js';

export default function Header({
  view,
  onChangeView,
  cuttingMode = 'guillotine',
  onChangeCuttingMode,
  health,
  onOpenReport,
  onResetAll,
}) {
  const aiOnline = Boolean(health?.eachlabsConfigured || health?.geminiConfigured);
  const aiLabel = health?.eachlabsConfigured
    ? 'Eachlabs'
    : health?.geminiConfigured
      ? 'Gemini'
      : 'Yerel';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-white/[0.08] bg-[#09182E]/95 text-white backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-md focus:bg-[#00B5AD] focus:px-3 py-1.5 text-[13px] font-bold text-[#07202D]"
      >
        İçeriğe geç
      </a>

      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Crisp geometric brand + clean text navigation */}
        <div className="flex items-center gap-7">
          <button
            type="button"
            onClick={() => onChangeView('home')}
            className="group inline-flex items-center gap-2.5 text-left text-[15px] font-bold tracking-[-0.02em] text-white transition-colors hover:text-[#2EE6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09182E]"
            translate="no"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-xs ring-1 ring-[#2EE6D6]/40 transition-transform group-hover:scale-105 group-hover:ring-[#2EE6D6]">
              <img
                src="./ariad-logo.png"
                alt="Cutmaxxer by Ariad logosu"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[15.5px] font-extrabold tracking-[-0.025em] text-white transition-colors group-hover:text-[#2EE6D6]">
                {BRAND_NAME}
              </span>
              <span className="mt-0.5 text-[10px] font-medium tracking-[0.03em] text-[#8FAECB]">
                {BRAND_MAKER}
              </span>
            </span>
          </button>

          <nav aria-label="Ana gezinme" className="flex items-center gap-5">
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
                  className={`relative py-1 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] ${
                    active ? 'text-white' : 'text-[#8EA9C8] hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[15px] h-[2px] rounded-full bg-[#2EE6D6]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Center (Workspace only): Single unmistakable Cutting Mode switcher */}
        {view === 'app' && onChangeCuttingMode && (
          <div
            role="group"
            aria-label="Kesim geometrisi modu"
            className="hidden items-center gap-0.5 rounded-lg bg-white/[0.07] p-0.5 ring-1 ring-white/12 sm:inline-flex"
          >
            {[
              { id: 'guillotine', label: 'Düzenli Şekil' },
              { id: 'irregular', label: 'Düzensiz Şekil' },
            ].map((m) => {
              const active = cuttingMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeCuttingMode(m.id)}
                  className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] ${
                    active
                      ? 'bg-[#00B5AD] text-[#07202D] shadow-xs'
                      : 'text-[#B9CCE2] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Right: Quiet status + single primary action */}
        {view === 'home' ? (
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 text-[12px] font-medium text-[#9EC0DF] sm:inline-flex">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${aiOnline ? 'bg-[#2EE6D6]' : 'bg-[#F59E56]'}`}
              />
              {aiLabel}
            </span>
            <button
              type="button"
              onClick={() => onChangeView('app')}
              className="rounded-lg bg-[#00B5AD] px-4 py-2 text-[13px] font-bold text-[#07202D] transition-colors hover:bg-[#2EE6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09182E]"
            >
              Kokpiti Aç
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <span
              title={
                health?.eachlabsConfigured
                  ? 'Eachlabs API aktif'
                  : health?.geminiConfigured
                    ? `Gemini API (${health.geminiModel || 'gemini-3.5-flash-lite'}) aktif`
                    : 'Yerel ayrıştırıcı aktif'
              }
              className="hidden items-center gap-1.5 px-1 text-[12px] font-medium text-[#9EC0DF] md:inline-flex"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${aiOnline ? 'bg-[#2EE6D6]' : 'bg-[#F59E56]'}`}
              />
              {aiLabel}
            </span>

            <button
              type="button"
              onClick={onResetAll}
              aria-label="Senaryo ve artık rafını sıfırla"
              title="Sıfırla"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9EC0DF] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#00B5AD] px-3.5 text-[12.5px] font-bold text-[#07202D] transition-colors hover:bg-[#2EE6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09182E]"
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

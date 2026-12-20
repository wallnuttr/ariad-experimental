import React from 'react';
import { Printer, RotateCcw } from 'lucide-react';
import { BRAND_NAME } from '../data/presets.js';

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
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2EE6D6]/35 bg-[#122D52] transition-colors group-hover:border-[#2EE6D6]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                <rect x="3" y="3" width="18" height="18" rx="2.5" stroke="#2EE6D6" strokeWidth="1.8" />
                <line x1="12" y1="3" x2="12" y2="21" stroke="#2EE6D6" strokeWidth="1.6" />
                <line x1="12" y1="13" x2="21" y2="13" stroke="#E06D1F" strokeWidth="1.8" />
                <rect x="5" y="5" width="5" height="14" rx="0.8" fill="#2EE6D6" fillOpacity="0.28" />
              </svg>
            </span>
            <span>{BRAND_NAME}</span>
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

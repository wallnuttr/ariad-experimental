import React from 'react';
import { Printer, RotateCcw } from 'lucide-react';
import { BRAND_NAME, MATERIALS } from '../data/presets.js';

export default function Header({
  view,
  onChangeView,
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
    <header className="no-print sticky top-0 z-30 border-b border-[#D8E4EE] bg-white/95 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-md focus:bg-[#0F2544] focus:px-3 py-1.5 focus:text-[13px] focus:text-white"
      >
        İçeriğe geç
      </a>

      <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Brand mark + primary view switcher */}
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onChangeView('home')}
            className="inline-flex items-center gap-2.5 text-left text-[15px] font-bold tracking-[-0.02em] text-[#0F2544] transition-colors hover:text-[#0B7A75] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2"
            translate="no"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F2544] text-[12px] font-extrabold text-[#2EE6D6] shadow-2xs"
            >
              A
            </span>
            <span>{BRAND_NAME}</span>
          </button>

          <nav aria-label="Ana gezinme" className="flex items-center gap-1 rounded-lg bg-[#F1F6FA] p-1">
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
                  className={`rounded-md px-3.5 py-1.5 text-[13px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                    active
                      ? 'bg-white text-[#0F2544] shadow-2xs ring-1 ring-[#D8E4EE]'
                      : 'text-[#52667D] hover:text-[#0F2544]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Contextual controls */}
        {view === 'home' ? (
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#D8E4EE] bg-[#F4F8FB] px-3 py-1 text-[12px] font-medium text-[#3E5269] sm:inline-flex">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${aiOnline ? 'bg-[#00B5AD]' : 'bg-[#E06D1F]'}`}
              />
              {aiLabel}
            </span>
            <button
              type="button"
              onClick={() => onChangeView('app')}
              className="rounded-lg bg-[#0F2544] px-4 py-2 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#193A68] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2"
            >
              Kokpiti Aç
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <label htmlFor="header-material" className="sr-only">
              Malzeme seçimi
            </label>
            <select
              id="header-material"
              name="material"
              value={materialId}
              onChange={(e) => onSelectMaterial(e.target.value)}
              className="min-h-[38px] rounded-lg border border-[#C8D9E8] bg-[#F7FBFE] px-3 py-1.5 text-[13px] font-semibold text-[#0F2544] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
            >
              {MATERIALS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <span
              title={
                health?.eachlabsConfigured
                  ? 'Eachlabs API anahtarı aktif'
                  : health?.geminiConfigured
                    ? `Gemini API (${health.geminiModel || 'gemini-2.5-flash-lite'}) aktif`
                    : 'Yerel ayrıştırıcı aktif'
              }
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium md:inline-flex ${
                aiOnline
                  ? 'border-[#B4E6E2] bg-[#E7F8F7] text-[#0B7A75]'
                  : 'border-[#F2C9A8] bg-[#FFF6EE] text-[#B8501A]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${aiOnline ? 'bg-[#00B5AD]' : 'bg-[#E06D1F]'}`}
              />
              {aiLabel}
            </span>

            <button
              type="button"
              onClick={onResetAll}
              aria-label="Senaryo ve artık rafını sıfırla"
              title="Senaryo ve artık rafını sıfırla"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#C8D9E8] bg-white text-[#52667D] transition-colors hover:border-[#0F2544] hover:text-[#0F2544] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F2544] px-3.5 py-1.5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#193A68] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2"
            >
              <Printer className="h-3.5 w-3.5 text-[#2EE6D6]" aria-hidden="true" />
              <span>Teklif & PDF</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

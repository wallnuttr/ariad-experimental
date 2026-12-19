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
    <header className="no-print sticky top-0 z-30 border-b border-[#E5E4DE] bg-[#F7F6F2]/95 backdrop-blur-sm">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded focus:bg-[#141517] focus:px-3 focus:py-1.5 focus:text-[13px] focus:text-white"
      >
        İçeriğe geç
      </a>

      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Brand outside navigation + primary view switcher */}
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onChangeView('home')}
            className="text-left text-[15px] font-semibold tracking-[-0.02em] text-[#141517] transition-colors hover:text-[#B8501A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F6F2]"
            translate="no"
          >
            {BRAND_NAME}
          </button>

          <nav aria-label="Ana gezinme" className="flex items-center gap-1">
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
                  className={`rounded-md px-3 py-1.5 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
                    active ? 'bg-white text-[#141517] shadow-2xs ring-1 ring-[#E2E1DB]' : 'text-[#5E6066] hover:text-[#141517]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Contextual controls (minimal on Home, practical in Workspace) */}
        {view === 'home' ? (
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-[13px] text-[#5E6066] sm:inline-flex">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${aiOnline ? 'bg-[#1E6B4C]' : 'bg-[#B8501A]'}`}
              />
              {aiLabel}
            </span>
            <button
              type="button"
              onClick={() => onChangeView('app')}
              className="rounded-md bg-[#141517] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#2A2C30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F6F2]"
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
              className="rounded-md border border-[#D8D7D0] bg-white px-2.5 py-1.5 text-[13px] font-medium text-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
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
                    ? `Gemini API (${health.geminiModel || 'gemini-3.5-flash-lite'}) aktif`
                    : 'Yerel ayrıştırıcı aktif'
              }
              className="hidden items-center gap-1.5 px-2 text-[12px] text-[#5E6066] md:inline-flex"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${aiOnline ? 'bg-[#1E6B4C]' : 'bg-[#B8501A]'}`}
              />
              {aiLabel}
            </span>

            <button
              type="button"
              onClick={onResetAll}
              aria-label="Senaryo ve artık rafını sıfırla"
              title="Senaryo ve artık rafını sıfırla"
              className="rounded-md border border-[#D8D7D0] bg-white p-1.5 text-[#5E6066] transition-colors hover:border-[#141517] hover:text-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#141517] px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#2A2C30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F6F2]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Teklif & PDF</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

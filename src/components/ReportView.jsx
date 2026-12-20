import React, { useState } from 'react';
import { Printer, Sparkles, Loader2, TrendingDown } from 'lucide-react';
import { BRAND_NAME, BRAND_MAKER } from '../data/presets.js';
import { generateConceptPreview } from '../services/aiClient.js';

function fmtTl(val) {
  return `${Math.round(val).toLocaleString('tr-TR')} TL`;
}

export default function ReportView({ result, parts }) {
  const [marginPct, setMarginPct] = useState(28);
  const [laborPerSheetTl, setLaborPerSheetTl] = useState(420);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewNote, setPreviewNote] = useState('');

  const { material, plate, baseline, active, savings, customerBreakdown } = result;
  const materialCost = active.newPlatesCostTl;
  const cuttingLaborCost = active.sheets.length * laborPerSheetTl;
  const totalDirectCost = materialCost + cuttingLaborCost;
  const quotePriceExVat = Math.round(totalDirectCost * (1 + marginPct / 100));
  const netProfitTl = quotePriceExVat - totalDirectCost;

  async function handleGeneratePreview() {
    setPreviewBusy(true);
    setPreviewNote('');
    try {
      const partSummary = parts
        .slice(0, 4)
        .map((p) => `${p.qty}x ${p.name} (${p.widthCm}x${p.heightCm}cm)`)
        .join(', ');
      const res = await generateConceptPreview({
        materialName: material.name,
        finish: material.finish,
        partSummary,
      });
      if (res.imageUrl) {
        setPreviewUrl(res.imageUrl);
        setPreviewNote(`Eachlabs ${res.model || 'flux-2-flash'} ile üretildi.`);
      } else {
        setPreviewNote(
          res.note || 'Eachlabs API anahtarı henüz .env içinde değil — teknik izometrik önizleme gösteriliyor.'
        );
      }
    } finally {
      setPreviewBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8E4EE] bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-4 text-[12px]">
          <label className="flex items-center gap-2">
            <span className="font-medium text-[#52667D]">Kâr Marjı:</span>
            <input
              type="range"
              min="10"
              max="60"
              value={marginPct}
              onChange={(e) => setMarginPct(Number(e.target.value))}
              className="w-24 accent-[#00B5AD]"
            />
            <span className="font-mono-num font-bold text-[#0F2544]">%{marginPct}</span>
          </label>

          <label className="flex items-center gap-2">
            <span className="font-medium text-[#52667D]">Plaka İşçilik (TL):</span>
            <input
              type="number"
              step="50"
              min="0"
              value={laborPerSheetTl}
              onChange={(e) => setLaborPerSheetTl(Math.max(0, Number(e.target.value)))}
              className="w-20 rounded-md border border-[#D8E4EE] bg-[#F7FBFE] px-2 py-1 font-mono-num text-[12px] text-[#0F2544]"
            />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={previewBusy}
            onClick={handleGeneratePreview}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#C8D9E8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0F2544] hover:border-[#00B5AD] hover:text-[#0B7A75] disabled:opacity-50"
          >
            {previewBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00B5AD]" /> : <Sparkles className="h-3.5 w-3.5 text-[#00B5AD]" />}
            <span>Eachlabs Flux-2 Konsept Görseli</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F2544] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#193A68]"
          >
            <Printer className="h-3.5 w-3.5 text-[#2EE6D6]" />
            <span>PDF / Yazdır</span>
          </button>
        </div>
      </div>

      {/* Printable 1-Page Executive Sheet */}
      <div className="print-break-inside-avoid rounded-xl border border-[#D8E4EE] bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D8E4EE] pb-4">
          <div className="flex items-start gap-3">
            <img
              src="./ariad-logo.png"
              alt="Cutmaxxer by Ariad logosu"
              className="mt-0.5 h-10 w-10 shrink-0 rounded-lg border border-[#D8E4EE] bg-white p-0.5 object-contain"
            />
            <div>
              <div className="flex flex-wrap items-baseline gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#0B7A75]">
                <span translate="no">{BRAND_NAME}</span>
                <span translate="no" className="text-[10px] font-medium normal-case tracking-normal text-[#52667D]">
                  {BRAND_MAKER}
                </span>
                <span>· Hammadde Verimlilik &amp; Teklif Raporu</span>
              </div>
              <h2 className="mt-1 text-[20px] font-bold tracking-tight text-[#0F2544]">
                {material.name} — {plate.label}
              </h2>
              <p className="mt-0.5 text-[12px] text-[#52667D]">
                {material.category} · {material.finish} · Tarih:{' '}
                {new Intl.DateTimeFormat('tr-TR').format(new Date())}
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#52667D]">Önerilen Teklif (KDV Hariç)</div>
            <div className="mt-0.5 font-mono-num text-[24px] font-bold text-[#0F2544]">
              {fmtTl(quotePriceExVat)}
            </div>
            <div className="font-mono-num text-[11px] font-semibold text-[#0B7A75]">
              Net İş Kârı: {fmtTl(netProfitTl)} + Optimizasyon Kazancı: {fmtTl(savings.netSavedTl)}
            </div>
          </div>
        </div>

        {/* Concept Visual + Financial & Efficiency Summary */}
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Concept Render / Architectural Fallback */}
          <div className="md:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#D8E4EE] bg-[#F7FBFE]">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Eachlabs Flux-2 Ürün Önizleme"
                  width={640}
                  height={360}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div className="cad-grid flex aspect-video flex-col items-center justify-center p-4 text-center">
                  <svg viewBox="0 0 220 110" className="h-24 w-48" aria-hidden="true">
                    <polygon points="45,88 110,104 175,88 175,26 110,12 45,26" fill="#FFFFFF" stroke="#0F2544" strokeWidth="1.4" />
                    <line x1="110" y1="104" x2="110" y2="42" stroke="#0F2544" strokeWidth="1.2" />
                    <line x1="45" y1="26" x2="110" y2="42" stroke="#0F2544" strokeWidth="1.2" />
                    <line x1="175" y1="26" x2="110" y2="42" stroke="#0F2544" strokeWidth="1.2" />
                    <line x1="45" y1="56" x2="110" y2="72" stroke="#00B5AD" strokeWidth="1.4" strokeDasharray="3 2" />
                    <line x1="110" y1="72" x2="175" y2="56" stroke="#00B5AD" strokeWidth="1.4" strokeDasharray="3 2" />
                  </svg>
                  <div className="mt-1 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#52667D]">
                    {material.name} · Teknik Konsept Şeması
                  </div>
                </div>
              )}
            </div>
            {previewNote && <p className="mt-1.5 text-[11px] text-[#52667D]">{previewNote}</p>}
          </div>

          {/* Financial + Material Efficiency Summary */}
          <div className="space-y-3 md:col-span-7">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-[#D8E4EE] bg-[#F7FBFE] p-3">
                <div className="text-[11px] text-[#52667D]">Hammadde Maliyeti ({active.newPlatesCount} yeni plaka)</div>
                <div className="mt-1 font-mono-num text-[16px] font-bold text-[#0F2544]">{fmtTl(materialCost)}</div>
              </div>
              <div className="rounded-lg border border-[#D8E4EE] bg-[#F7FBFE] p-3">
                <div className="text-[11px] text-[#52667D]">Kesim &amp; İşçilik ({active.sheets.length} plaka/artık)</div>
                <div className="mt-1 font-mono-num text-[16px] font-bold text-[#0F2544]">{fmtTl(cuttingLaborCost)}</div>
              </div>
            </div>

            <div className="rounded-lg border border-[#B4E6E2] bg-[#E7F8F7] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B7A75]">
                <TrendingDown className="h-3.5 w-3.5" />
                <span>Hammadde Verimlilik &amp; Fire Özeti</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 font-mono-num text-[12px]">
                <div>
                  <div className="text-[10px] text-[#3E5269]">Kurtarılan Plaka</div>
                  <div className="font-bold text-[#0F2544]">{savings.savedPlates} adet</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#3E5269]">Net Tasarruf</div>
                  <div className="font-bold text-[#0B7A75]">{fmtTl(savings.netSavedTl)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#3E5269]">Kullanılan Artık</div>
                  <div className="font-bold text-[#0F2544]">{active.remnantsUsedCount} raf artığı</div>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-[#3E5269]">
                Klasik kesime ({baseline.plates} plaka, %{baseline.wastePct} fire) kıyasla net hurda %{active.trueScrapPct} seviyesine
                indirilmiş ve {active.remnantsUsedCount} adet raf artığı üretime geri kazandırılmıştır.
              </p>
            </div>
          </div>
        </div>

        {/* Customer summary table */}
        <div className="mt-5 border-t border-[#D8E4EE] pt-4">
          <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#0F2544]">
            Sipariş Bazlı Maliyet &amp; Tasarruf Özeti
          </h4>
          <table className="mt-2 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#D8E4EE] text-[11px] font-semibold text-[#52667D]">
                <th className="py-2">Müşteri</th>
                <th className="py-2 text-right">Alan</th>
                <th className="py-2 text-right">Tekil Hammadde</th>
                <th className="py-2 text-right">Optimize Pay</th>
                <th className="py-2 text-right">Tasarruf</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EFF6]">
              {customerBreakdown.map((c) => (
                <tr key={c.customer}>
                  <td className="py-2 font-semibold text-[#0F2544]">{c.customer}</td>
                  <td className="py-2 text-right font-mono-num text-[#3E5269]">{c.usedAreaM2} m²</td>
                  <td className="py-2 text-right font-mono-num text-[#52667D]">{fmtTl(c.baselineCostTl)}</td>
                  <td className="py-2 text-right font-mono-num font-bold text-[#0F2544]">{fmtTl(c.allocatedCostTl)}</td>
                  <td className="py-2 text-right font-mono-num font-bold text-[#0B7A75]">+{fmtTl(c.savedTl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

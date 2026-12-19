import React, { useState } from 'react';
import { Printer, Sparkles, Loader2, Leaf } from 'lucide-react';
import { BRAND_NAME } from '../data/presets.js';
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

  const { material, plate, baseline, active, savings, customerBreakdown, warehousePolicy } = result;
  const materialCost = active.newPlatesCostTl;
  const handlingCost = active.totalHandlingCostTl || 0;
  const cuttingLaborCost = active.sheets.length * laborPerSheetTl;
  const totalDirectCost = materialCost + cuttingLaborCost + handlingCost;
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
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E5E0] bg-white p-4">
        <div className="flex flex-wrap items-center gap-4 text-[12px]">
          <label className="flex items-center gap-2">
            <span className="text-[#5E6066]">Kâr Marjı:</span>
            <input
              type="range"
              min="10"
              max="60"
              value={marginPct}
              onChange={(e) => setMarginPct(Number(e.target.value))}
              className="w-24 accent-[#141517]"
            />
            <span className="font-mono-num font-semibold text-[#141517]">%{marginPct}</span>
          </label>

          <label className="flex items-center gap-2">
            <span className="text-[#5E6066]">Plaka İşçilik (TL):</span>
            <input
              type="number"
              step="50"
              min="0"
              value={laborPerSheetTl}
              onChange={(e) => setLaborPerSheetTl(Math.max(0, Number(e.target.value)))}
              className="w-20 rounded border border-[#E5E5E0] bg-[#FAF9F6] px-2 py-1 font-mono-num text-[12px]"
            />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={previewBusy}
            onClick={handleGeneratePreview}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#141517] hover:bg-[#F6F6F3] disabled:opacity-50"
          >
            {previewBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-[#C2571A]" />}
            <span>Eachlabs Flux-2 Konsept Görseli</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#141517] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#2A2C30]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>PDF / Yazdır</span>
          </button>
        </div>
      </div>

      {/* Printable 1-Page Executive Sheet */}
      <div className="print-break-inside-avoid rounded-lg border border-[#E5E5E0] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E5E0] pb-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[#6B6D73]">
              {BRAND_NAME} · Hammadde Verimlilik & Teklif Raporu
            </div>
            <h2 className="mt-1 text-[20px] font-semibold tracking-tight text-[#141517]">
              {material.name} — {plate.label}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#6B6D73]">
              {material.category} · {material.finish} · Tarih:{' '}
              {new Intl.DateTimeFormat('tr-TR').format(new Date())}
            </p>
          </div>

          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wider text-[#6B6D73]">Önerilen Teklif (KDV Hariç)</div>
            <div className="mt-0.5 font-mono-num text-[24px] font-semibold text-[#141517]">
              {fmtTl(quotePriceExVat)}
            </div>
            <div className="font-mono-num text-[11px] text-[#1E6B4C]">
              Net İş Kârı: {fmtTl(netProfitTl)} + Optimizasyon Kazancı: {fmtTl(savings.netSavedTl)}
            </div>
          </div>
        </div>

        {/* Concept Visual + Financial & Carbon Summary */}
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Concept Render / Architectural Fallback */}
          <div className="md:col-span-5">
            <div className="overflow-hidden rounded-md border border-[#E5E5E0] bg-[#FAF9F6]">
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
                    <polygon points="45,88 110,104 175,88 175,26 110,12 45,26" fill="#FFFFFF" stroke="#141517" strokeWidth="1.4" />
                    <line x1="110" y1="104" x2="110" y2="42" stroke="#141517" strokeWidth="1.2" />
                    <line x1="45" y1="26" x2="110" y2="42" stroke="#141517" strokeWidth="1.2" />
                    <line x1="175" y1="26" x2="110" y2="42" stroke="#141517" strokeWidth="1.2" />
                    <line x1="45" y1="56" x2="110" y2="72" stroke="#C2571A" strokeWidth="1.2" strokeDasharray="3 2" />
                    <line x1="110" y1="72" x2="175" y2="56" stroke="#C2571A" strokeWidth="1.2" strokeDasharray="3 2" />
                  </svg>
                  <div className="mt-1 font-mono-num text-[10px] uppercase tracking-wider text-[#6B6D73]">
                    {material.name} · Teknik Konsept Şeması
                  </div>
                </div>
              )}
            </div>
            {previewNote && <p className="mt-1.5 text-[11px] text-[#6B6D73]">{previewNote}</p>}
          </div>

          {/* Financial + Scope 3 Carbon */}
          <div className="space-y-3 md:col-span-7">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border border-[#E5E5E0] bg-[#FAF9F6] p-3">
                <div className="text-[11px] text-[#6B6D73]">Hammadde Maliyeti ({active.newPlatesCount} yeni plaka)</div>
                <div className="mt-1 font-mono-num text-[16px] font-semibold text-[#141517]">{fmtTl(materialCost)}</div>
              </div>
              <div className="rounded-md border border-[#E5E5E0] bg-[#FAF9F6] p-3">
                <div className="text-[11px] text-[#6B6D73]">
                  Kesim & İşçilik ({active.sheets.length} plaka{handlingCost > 0 ? ` + ${fmtTl(handlingCost)} istif` : ''})
                </div>
                <div className="mt-1 font-mono-num text-[16px] font-semibold text-[#141517]">
                  {fmtTl(cuttingLaborCost + handlingCost)}
                </div>
              </div>
            </div>

            <div className="rounded-md border border-[#1E6B4C]/30 bg-[#F5FAF7] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1E6B4C]">
                <Leaf className="h-3.5 w-3.5" />
                <span>Scope 3 Gömülü Karbon & Sürdürülebilirlik Karnesi</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 font-mono-num text-[12px]">
                <div>
                  <div className="text-[10px] text-[#5E6066]">Kurtarılan Plaka</div>
                  <div className="font-semibold text-[#141517]">{savings.savedPlates} adet</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#5E6066]">Önlenen Emisyon</div>
                  <div className="font-semibold text-[#1E6B4C]">{savings.savedCo2Kg} kg CO₂</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#5E6066]">Ağaç Eşdeğeri</div>
                  <div className="font-semibold text-[#141517]">{savings.equivalentTrees} ağaç/yıl</div>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-[#4A4C52]">
                Klasik kesime ({baseline.plates} plaka, %{baseline.wastePct} fire) kıyasla net hurda %{active.trueScrapPct} seviyesine
                indirilmiş ve {active.remnantsUsedCount} adet raf artığı üretime geri kazandırılmıştır.
              </p>
              {warehousePolicy && (
                <p className="mt-1.5 border-t border-[#1E6B4C]/15 pt-1.5 font-mono-num text-[11px] text-[#4A4C52]">
                  Depo %{warehousePolicy.occupancyPct} ({warehousePolicy.regimeLabel}) · {active.totalPiecesCount} parça QR izlenebilirlik kodu ve 6-katmanlı CAM DXF hazır.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Customer summary table */}
        <div className="mt-5 border-t border-[#E5E5E0] pt-4">
          <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#141517]">
            Sipariş Bazlı Maliyet & Tasarruf Özeti
          </h4>
          <table className="mt-2 w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#E5E5E0] text-[11px] text-[#6B6D73]">
                <th className="py-2">Müşteri</th>
                <th className="py-2 text-right">Alan</th>
                <th className="py-2 text-right">Tekil Hammadde</th>
                <th className="py-2 text-right">Optimize Pay</th>
                <th className="py-2 text-right">Tasarruf</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEA]">
              {customerBreakdown.map((c) => (
                <tr key={c.customer}>
                  <td className="py-2 font-medium text-[#141517]">{c.customer}</td>
                  <td className="py-2 text-right font-mono-num">{c.usedAreaM2} m²</td>
                  <td className="py-2 text-right font-mono-num text-[#6B6D73]">{fmtTl(c.baselineCostTl)}</td>
                  <td className="py-2 text-right font-mono-num font-semibold">{fmtTl(c.allocatedCostTl)}</td>
                  <td className="py-2 text-right font-mono-num font-semibold text-[#1E6B4C]">+{fmtTl(c.savedTl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

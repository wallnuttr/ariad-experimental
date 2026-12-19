import React from 'react';
import { Award, Check } from 'lucide-react';
import { getCustomerColor } from './SheetSvg.jsx';

function fmtTl(val) {
  return `${Math.round(val).toLocaleString('tr-TR')} TL`;
}

export default function PurchasingView({
  plateComparison,
  activePlateId,
  onSelectPlate,
  result,
}) {
  const { customerBreakdown, customerNames, material, active, warehousePolicy } = result;

  return (
    <div className="space-y-4">
      {(active.totalHandlingCostTl > 0 || warehousePolicy?.regime !== 'NORMAL') && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E1DB] bg-[#FAF9F6] px-4 py-2.5 text-[12px] text-[#4A4C52]">
          <span>
            Depo durumu:{' '}
            <strong className="font-mono-num text-[#141517]">%{warehousePolicy?.occupancyPct}</strong>{' '}
            ({warehousePolicy?.regimeLabel})
          </span>
          {active.totalHandlingCostTl > 0 && (
            <span className="font-mono-num text-[#B8501A]">
              Yatay istif elleçleme maliyeti: +{fmtTl(active.totalHandlingCostTl)}
            </span>
          )}
        </div>
      )}
      {/* 1. Smart Purchasing: Standard Plate Size Race */}
      <div className="rounded-lg border border-[#E5E5E0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-semibold text-[#141517]">
              Akıllı Satın Alma — Standart Plaka Ebat Yarıştırıcısı
            </h3>
            <p className="mt-0.5 text-[12px] text-[#6B6D73]">
              Aynı kesim listesi {material.name} için piyasadaki tüm standart plaka ebatlarında paralel yarıştırıldı.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#E5E5E0] text-[11px] font-medium uppercase tracking-wider text-[#6B6D73]">
                <th className="py-2.5 pr-4">Plaka Ebadı</th>
                <th className="px-3 py-2.5 text-right">Birim Fiyat</th>
                <th className="px-3 py-2.5 text-right">Yeni Plaka</th>
                <th className="px-3 py-2.5 text-right">Net Hurda</th>
                <th className="px-3 py-2.5 text-right">Net Hammadde Maliyeti</th>
                <th className="py-2.5 pl-4 text-right">Aksiyon</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEA]">
              {plateComparison.map((row) => {
                const isSelected = row.plate.id === activePlateId;
                return (
                  <tr key={row.plate.id} className={row.isBest ? 'bg-[#F5FAF7]' : ''}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#141517]">{row.plate.label}</span>
                        {row.isBest && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#1E6B4C] px-1.5 py-0.5 text-[10px] font-medium text-white">
                            <Award className="h-3 w-3" />
                            En Kârlı Satın Alma
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#4A4C52]">
                      {fmtTl(row.plate.priceTl)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num font-medium text-[#141517]">
                      {row.feasible ? `${row.newPlatesCount} adet` : `${row.unplacedCount} sığmadı`}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#4A4C52]">
                      {row.feasible ? `%${row.trueScrapPct.toFixed(1)}` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num">
                      {row.feasible ? (
                        <div>
                          <span className="font-semibold text-[#141517]">{fmtTl(row.netMaterialCostTl)}</span>
                          {row.deltaFromBestTl > 0 && (
                            <span className="ml-1.5 text-[11px] text-[#B4533C]">
                              (+{fmtTl(row.deltaFromBestTl)})
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#86888F]">Uygun değil</span>
                      )}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#1E6B4C]">
                          <Check className="h-3.5 w-3.5" />
                          Aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!row.feasible}
                          onClick={() => onSelectPlate(row.plate.id)}
                          className="rounded-md border border-[#E5E5E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141517] hover:bg-[#141517] hover:text-white disabled:opacity-40"
                        >
                          Bu Ebadı Seç
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Multi-Customer Fair Cost Allocation */}
      <div className="rounded-lg border border-[#E5E5E0] bg-white p-5">
        <div>
          <h3 className="text-[14px] font-semibold text-[#141517]">
            Çoklu Müşteri Havuzlama — Adil Maliyet Bölüştürme
          </h3>
          <p className="mt-0.5 text-[12px] text-[#6B6D73]">
            Fason kesim merkezleri ve çoklu proje yöneten atölyeler için alan payına göre şeffaf maliyet paylaşımı.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#E5E5E0] text-[11px] font-medium uppercase tracking-wider text-[#6B6D73]">
                <th className="py-2.5 pr-4">Müşteri / Proje</th>
                <th className="px-3 py-2.5 text-right">Kullanılan Alan</th>
                <th className="px-3 py-2.5 text-right">Havuz Payı</th>
                <th className="px-3 py-2.5 text-right">Tekil Maliyet</th>
                <th className="px-3 py-2.5 text-right">Havuzlu Pay</th>
                <th className="py-2.5 pl-4 text-right">Müşteri Kazancı</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEA]">
              {customerBreakdown.map((row) => {
                const c = getCustomerColor(row.customer, customerNames);
                return (
                  <tr key={row.customer}>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center gap-2 font-medium text-[#141517]">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.dot }} />
                        {row.customer}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#4A4C52]">
                      {row.usedAreaM2} m²
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#4A4C52]">
                      %{row.areaSharePct}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#6B6D73]">
                      {fmtTl(row.baselineCostTl)} ({row.baselinePlates} pl.)
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num font-semibold text-[#141517]">
                      {fmtTl(row.allocatedCostTl)}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono-num font-semibold text-[#1E6B4C]">
                      {row.savedTl > 0 ? `+${fmtTl(row.savedTl)}` : '0 TL'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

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
  const { customerBreakdown, customerNames, material } = result;

  return (
    <div className="space-y-4">
      {/* 1. Smart Purchasing: Standard Plate Size Race */}
      <div className="rounded-xl border border-[#D8E4EE] bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-bold text-[#0F2544]">
              Akıllı Satın Alma — Standart Plaka Ebat Yarıştırıcısı
            </h3>
            <p className="mt-0.5 text-[12px] text-[#52667D]">
              Aynı kesim listesi {material.name} için piyasadaki tüm standart plaka ebatlarında paralel yarıştırıldı.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#D8E4EE] text-[11px] font-bold uppercase tracking-wider text-[#52667D]">
                <th className="py-2.5 pr-4">Plaka Ebadı</th>
                <th className="px-3 py-2.5 text-right">Birim Fiyat</th>
                <th className="px-3 py-2.5 text-right">Yeni Plaka</th>
                <th className="px-3 py-2.5 text-right">Net Hurda</th>
                <th className="px-3 py-2.5 text-right">Net Hammadde Maliyeti</th>
                <th className="py-2.5 pl-4 text-right">Aksiyon</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EFF6]">
              {plateComparison.map((row) => {
                const isSelected = row.plate.id === activePlateId;
                return (
                  <tr key={row.plate.id} className={row.isBest ? 'bg-[#E7F8F7]/55' : ''}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0F2544]">{row.plate.label}</span>
                        {row.isBest && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#0B7A75] px-2 py-0.5 text-[10px] font-bold text-white">
                            <Award className="h-3 w-3" />
                            En Kârlı Satın Alma
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#3E5269]">
                      {fmtTl(row.plate.priceTl)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num font-semibold text-[#0F2544]">
                      {row.feasible ? `${row.newPlatesCount} adet` : `${row.unplacedCount} sığmadı`}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#3E5269]">
                      {row.feasible ? `%${row.trueScrapPct.toFixed(1)}` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num">
                      {row.feasible ? (
                        <div>
                          <span className="font-bold text-[#0F2544]">{fmtTl(row.netMaterialCostTl)}</span>
                          {row.deltaFromBestTl > 0 && (
                            <span className="ml-1.5 text-[11px] text-[#C85A14]">
                              (+{fmtTl(row.deltaFromBestTl)})
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#8EA2B8]">Uygun değil</span>
                      )}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#0B7A75]">
                          <Check className="h-3.5 w-3.5" />
                          Aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!row.feasible}
                          onClick={() => onSelectPlate(row.plate.id)}
                          className="rounded-lg border border-[#C8D9E8] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2544] transition-colors hover:border-[#0F2544] hover:bg-[#0F2544] hover:text-white disabled:opacity-40"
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
      <div className="rounded-xl border border-[#D8E4EE] bg-white p-5 shadow-2xs">
        <div>
          <h3 className="text-[14px] font-bold text-[#0F2544]">
            Çoklu Müşteri Havuzlama — Adil Maliyet Bölüştürme
          </h3>
          <p className="mt-0.5 text-[12px] text-[#52667D]">
            Fason kesim merkezleri ve çoklu proje yöneten atölyeler için alan payına göre şeffaf maliyet paylaşımı.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#D8E4EE] text-[11px] font-bold uppercase tracking-wider text-[#52667D]">
                <th className="py-2.5 pr-4">Müşteri / Proje</th>
                <th className="px-3 py-2.5 text-right">Kullanılan Alan</th>
                <th className="px-3 py-2.5 text-right">Havuz Payı</th>
                <th className="px-3 py-2.5 text-right">Tekil Maliyet</th>
                <th className="px-3 py-2.5 text-right">Havuzlu Pay</th>
                <th className="py-2.5 pl-4 text-right">Müşteri Kazancı</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EFF6]">
              {customerBreakdown.map((row) => {
                const c = getCustomerColor(row.customer, customerNames);
                return (
                  <tr key={row.customer}>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center gap-2 font-semibold text-[#0F2544]">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.dot }} />
                        {row.customer}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#3E5269]">
                      {row.usedAreaM2} m²
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#3E5269]">
                      %{row.areaSharePct}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num text-[#52667D]">
                      {fmtTl(row.baselineCostTl)} ({row.baselinePlates} pl.)
                    </td>
                    <td className="px-3 py-3 text-right font-mono-num font-bold text-[#0F2544]">
                      {fmtTl(row.allocatedCostTl)}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono-num font-bold text-[#0B7A75]">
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

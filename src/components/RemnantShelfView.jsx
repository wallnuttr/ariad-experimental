import React, { useState } from 'react';
import { BookmarkPlus, QrCode, Trash2, Check } from 'lucide-react';
import QrModal from './QrModal.jsx';

export default function RemnantShelfView({
  remnants,
  material,
  result,
  onSaveGeneratedRemnants,
  remnantsAlreadySaved,
  onDeleteRemnant,
}) {
  const [qrItem, setQrItem] = useState(null);

  const matchingRemnants = remnants.filter((r) => r.materialId === material.id);
  const usedIds = new Set(result.active.usedRemnantIds || []);
  const generated = result.active.generatedRemnants || [];
  const policy = result.warehousePolicy;

  return (
    <div className="space-y-5">
      {/* Calm 1-click zero-measurement capture bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#B4E6E2] bg-[#E7F8F7] px-5 py-4 shadow-2xs sm:flex-row sm:items-center">
        <p className="text-[14px] text-[#0F2544]">
          Mevcut kesim planından{' '}
          <strong className="font-mono-num text-[#0B7A75]">
            {generated.length} adet (≥{policy.effectiveMinRemnantCm}×{policy.effectiveMinRemnantCm}&nbsp;cm)
          </strong>{' '}
          temiz artık otomatik çıkarıldı.
        </p>

        <button
          type="button"
          disabled={generated.length === 0 || remnantsAlreadySaved}
          onClick={onSaveGeneratedRemnants}
          className={`inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2 ${
            remnantsAlreadySaved
              ? 'border border-[#00B5AD]/40 bg-white text-[#0B7A75] opacity-85'
              : 'bg-[#00B5AD] text-[#07202D] hover:bg-[#00A29A] disabled:opacity-40'
          }`}
        >
          {remnantsAlreadySaved ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Rafa Eklendi</span>
            </>
          ) : (
            <>
              <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
              <span>Temiz Artıkları Rafa Ekle ({generated.length})</span>
            </>
          )}
        </button>
      </div>

      {/* Clean shelf grid */}
      <div className="rounded-xl border border-[#D8E4EE] bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[15px] font-bold text-[#0F2544]">
            Dijital Artık Rafı — {material.name} ({matchingRemnants.length} parça)
          </h3>
          <span className="text-[12px] text-[#52667D]">
            Yeni siparişlerde sıfır plaka açmadan önce otomatik taranır.
          </span>
        </div>

        {matchingRemnants.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-[#BFD4E4] bg-[#F7FBFE] p-6 text-center text-[13px] text-[#52667D]">
            Bu malzeme için rafta kayıtlı artık yok.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {matchingRemnants.map((rem) => {
              const isUsedInCurrent = usedIds.has(rem.id);
              const areaM2 = ((rem.widthCm * rem.heightCm) / 10000).toFixed(2);
              return (
                <div
                  key={rem.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    isUsedInCurrent
                      ? 'border-[#00B5AD] bg-[#E7F8F7]/65'
                      : 'border-[#D8E4EE] bg-[#F7FBFE] hover:border-[#BFD4E4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-[14px] font-bold text-[#0F2544]">
                          {rem.id}
                        </span>
                        {isUsedInCurrent && (
                          <span className="rounded-full bg-[#00B5AD]/20 px-2 py-0.5 text-[11px] font-bold text-[#0B7A75]">
                            Kullanıldı
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-[12px] text-[#52667D]">{rem.sourceJob}</div>
                    </div>

                    <button
                      type="button"
                      aria-label={`${rem.id} artığını raftan kaldır`}
                      title="Raftan kaldır"
                      onClick={() => onDeleteRemnant(rem.id)}
                      className="rounded-md p-1.5 text-[#8EA2B8] transition-colors hover:text-[#C0392B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-[#E0EAF2] pt-3">
                    <div className="min-w-0">
                      <span className="font-mono-num text-[15px] font-bold text-[#0F2544]">
                        {rem.widthCm} × {rem.heightCm}&nbsp;cm
                      </span>
                      <span className="ml-1.5 font-mono-num text-[12px] text-[#52667D]">
                        ({areaM2}&nbsp;m²)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setQrItem({
                          title: 'Yazdırılabilir Raf QR Etiketi',
                          code: rem.id,
                          dimensions: `${rem.widthCm} × ${rem.heightCm} cm`,
                          subtitle: `${material.name} · ${rem.sourceJob}`,
                          payload: { id: rem.id, material: material.name, size: `${rem.widthCm}x${rem.heightCm}` },
                        })
                      }
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#C8D9E8] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#0F2544] transition-colors hover:border-[#0F2544] hover:bg-[#0F2544] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                    >
                      <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>QR Etiket</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <QrModal item={qrItem} onClose={() => setQrItem(null)} />
    </div>
  );
}

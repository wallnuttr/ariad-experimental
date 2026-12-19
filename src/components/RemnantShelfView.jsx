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
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#D5E6DD] bg-[#F5FAF7] px-4 py-3.5 sm:flex-row sm:items-center">
        <p className="text-[14px] text-[#141517]">
          Mevcut kesim planından{' '}
          <strong className="font-mono-num">
            {generated.length} adet (≥{policy.effectiveMinRemnantCm}×{policy.effectiveMinRemnantCm}&nbsp;cm)
          </strong>{' '}
          temiz artık otomatik çıkarıldı.
        </p>

        <button
          type="button"
          disabled={generated.length === 0 || remnantsAlreadySaved}
          onClick={onSaveGeneratedRemnants}
          className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B4C] focus-visible:ring-offset-2 ${
            remnantsAlreadySaved
              ? 'border border-[#1E6B4C]/30 bg-white text-[#1E6B4C] opacity-80'
              : 'bg-[#1E6B4C] text-white hover:bg-[#17543B] disabled:opacity-40'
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
      <div className="rounded-lg border border-[#E2E1DB] bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[#141517]">
            Dijital Artık Rafı — {material.name} ({matchingRemnants.length} parça)
          </h3>
          <span className="text-[12px] text-[#5E6066]">
            Yeni siparişlerde sıfır plaka açmadan önce otomatik taranır.
          </span>
        </div>

        {matchingRemnants.length === 0 ? (
          <div className="mt-4 rounded-md border border-dashed border-[#D8D7D0] p-6 text-center text-[13px] text-[#5E6066]">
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
                  className={`rounded-lg border p-4 transition-colors ${
                    isUsedInCurrent
                      ? 'border-[#1E6B4C] bg-[#F5FAF7]'
                      : 'border-[#E2E1DB] bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-[14px] font-semibold text-[#141517]">
                          {rem.id}
                        </span>
                        {isUsedInCurrent && (
                          <span className="text-[12px] font-medium text-[#1E6B4C]">Kullanıldı</span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-[12px] text-[#5E6066]">{rem.sourceJob}</div>
                    </div>

                    <button
                      type="button"
                      aria-label={`${rem.id} artığını raftan kaldır`}
                      title="Raftan kaldır"
                      onClick={() => onDeleteRemnant(rem.id)}
                      className="rounded p-1.5 text-[#86888F] transition-colors hover:text-[#A33622] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-[#E8E7E1] pt-3">
                    <div className="min-w-0">
                      <span className="font-mono-num text-[15px] font-semibold text-[#141517]">
                        {rem.widthCm} × {rem.heightCm}&nbsp;cm
                      </span>
                      <span className="ml-1.5 font-mono-num text-[12px] text-[#5E6066]">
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
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[#D8D7D0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#141517] transition-colors hover:bg-[#141517] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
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

import React, { useState } from 'react';
import { BookmarkPlus, QrCode, Trash2, Check, SlidersHorizontal, Flame } from 'lucide-react';
import QrModal from './QrModal.jsx';

export default function RemnantShelfView({
  remnants,
  material,
  result,
  warehouseSettings,
  onChangeWarehouseSettings,
  onSaveGeneratedRemnants,
  remnantsAlreadySaved,
  onDeleteRemnant,
  onLiquidateAgedRemnant,
}) {
  const [qrItem, setQrItem] = useState(null);
  const [showPolicyControls, setShowPolicyControls] = useState(false);

  const matchingRemnants = remnants.filter((r) => r.materialId === material.id);
  const usedIds = new Set(result.active.usedRemnantIds || []);
  const generated = result.active.generatedRemnants || [];
  const policy = result.warehousePolicy;

  return (
    <div className="space-y-4">
      {/* Zero-measurement one-shot capture bar */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#D5E6DD] bg-[#F5FAF7] px-4 py-3.5 sm:flex-row sm:items-center">
        <p className="text-[14px] text-[#141517]">
          Mevcut kesim planından{' '}
          <strong className="font-mono-num">
            {generated.length} adet (≥{policy.effectiveMinRemnantCm}×{policy.effectiveMinRemnantCm}&nbsp;cm)
          </strong>{' '}
          temiz artık otomatik çıkarıldı.
          {remnantsAlreadySaved && (
            <span className="ml-1.5 text-[#1E6B4C]">Bu planın artıkları zaten rafa eklendi.</span>
          )}
        </p>

        <button
          type="button"
          disabled={generated.length === 0 || remnantsAlreadySaved}
          onClick={() => onSaveGeneratedRemnants()}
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

      {/* Quiet warehouse capacity bar + collapsible full capacity limits */}
      <div className="rounded-lg border border-[#E2E1DB] bg-white px-4 py-3 text-[13px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-medium text-[#141517]">
              Depo doluluğu:{' '}
              <strong
                className={`font-mono-num ${
                  policy.regime === 'CRITICAL'
                    ? 'text-[#A33622]'
                    : policy.regime === 'DRAIN'
                      ? 'text-[#B8501A]'
                      : 'text-[#1E6B4C]'
                }`}
              >
                %{policy.occupancyPct}
              </strong>
            </span>
            <span className="text-[#5E6066]">{policy.regimeLabel}</span>
            <span className="font-mono-num text-[12px] text-[#5E6066]">
              {policy.activeCount}/{policy.maxCount} adet · {policy.activeAreaM2}/{policy.maxAreaM2}&nbsp;m² · +
              {(policy.remnantTrimBufferCm * 10).toFixed(0)}&nbsp;mm kenar payı
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onChangeWarehouseSettings({
                  ...warehouseSettings,
                  maxRemnantCount: policy.regime === 'CRITICAL' ? 16 : Math.max(4, remnants.length - 1),
                  maxRemnantAreaM2: policy.regime === 'CRITICAL' ? 18 : 6,
                })
              }
              className={`rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                policy.regime === 'CRITICAL'
                  ? 'border-[#A33622]/40 bg-[#FCF2F0] text-[#A33622]'
                  : 'border-[#D8D7D0] bg-[#FAF9F6] text-[#3F4147] hover:border-[#141517]'
              }`}
            >
              {policy.regime === 'CRITICAL' ? 'Normal Limite Dön' : '%85+ Dolu Test'}
            </button>
            <button
              type="button"
              onClick={() => setShowPolicyControls((v) => !v)}
              aria-expanded={showPolicyControls}
              className="inline-flex items-center gap-1 rounded-md border border-[#D8D7D0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#141517] hover:bg-[#FAF9F6]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#5E6066]" aria-hidden="true" />
              <span>Kapasite</span>
            </button>
          </div>
        </div>

        {showPolicyControls && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#EFEFEA] pt-3 sm:grid-cols-5">
            <label className="block text-[11px] text-[#5E6066]">
              Maks. Adet
              <input
                type="number"
                min="3"
                max="80"
                value={warehouseSettings.maxRemnantCount}
                onChange={(e) =>
                  onChangeWarehouseSettings({
                    ...warehouseSettings,
                    maxRemnantCount: Math.max(3, Number(e.target.value) || 16),
                  })
                }
                className="mt-1 w-full rounded border border-[#D8D7D0] bg-[#FAF9F6] px-2 py-1 font-mono-num text-[12px] text-[#141517]"
              />
            </label>
            <label className="block text-[11px] text-[#5E6066]">
              Maks. Alan (m²)
              <input
                type="number"
                min="2"
                max="100"
                step="1"
                value={warehouseSettings.maxRemnantAreaM2}
                onChange={(e) =>
                  onChangeWarehouseSettings({
                    ...warehouseSettings,
                    maxRemnantAreaM2: Math.max(2, Number(e.target.value) || 18),
                  })
                }
                className="mt-1 w-full rounded border border-[#D8D7D0] bg-[#FAF9F6] px-2 py-1 font-mono-num text-[12px] text-[#141517]"
              />
            </label>
            <label className="block text-[11px] text-[#5E6066]">
              Eritme Eşiği (%)
              <input
                type="number"
                min="40"
                max="84"
                value={warehouseSettings.drainThresholdPct}
                onChange={(e) =>
                  onChangeWarehouseSettings({
                    ...warehouseSettings,
                    drainThresholdPct: Math.max(40, Math.min(84, Number(e.target.value) || 70)),
                  })
                }
                className="mt-1 w-full rounded border border-[#D8D7D0] bg-[#FAF9F6] px-2 py-1 font-mono-num text-[12px] text-[#141517]"
              />
            </label>
            <label className="block text-[11px] text-[#5E6066]">
              Kritik Eşik (%)
              <input
                type="number"
                min="60"
                max="99"
                value={warehouseSettings.criticalThresholdPct}
                onChange={(e) =>
                  onChangeWarehouseSettings({
                    ...warehouseSettings,
                    criticalThresholdPct: Math.max(60, Math.min(99, Number(e.target.value) || 85)),
                  })
                }
                className="mt-1 w-full rounded border border-[#D8D7D0] bg-[#FAF9F6] px-2 py-1 font-mono-num text-[12px] text-[#141517]"
              />
            </label>
            <label className="block text-[11px] text-[#5E6066]">
              Kenar Payı (mm)
              <input
                type="number"
                min="0"
                max="15"
                step="1"
                value={+(warehouseSettings.remnantTrimBufferCm * 10).toFixed(0)}
                onChange={(e) =>
                  onChangeWarehouseSettings({
                    ...warehouseSettings,
                    remnantTrimBufferCm: Math.max(0, (Number(e.target.value) || 0) / 10),
                  })
                }
                className="mt-1 w-full rounded border border-[#D8D7D0] bg-[#FAF9F6] px-2 py-1 font-mono-num text-[12px] text-[#141517]"
              />
            </label>
          </div>
        )}
      </div>

      {/* Shelf grid */}
      <div className="rounded-lg border border-[#E2E1DB] bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[#141517]">
            Dijital Artık Rafı — {material.name} ({matchingRemnants.length} parça)
          </h3>
          <span className="text-[12px] text-[#5E6066]">
            Görünür parçalarda parti (lot) uyumu korunur; sıkı eşleşen ve dikey raftaki artık önceliklidir.
          </span>
        </div>

        {matchingRemnants.length === 0 ? (
          <div className="mt-4 rounded-md border border-dashed border-[#D8D7D0] p-6 text-center text-[13px] text-[#5E6066]">
            Bu malzeme için rafta kayıtlı artık yok.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {matchingRemnants.map((rem) => {
              const isUsedInCurrent = usedIds.has(rem.id);
              const isAged = (Number(rem.daysInShelf) || 0) >= 30;
              const handlingTl = Math.max(0, (Number(rem.stackDepth) || 1) - 1) * 18;
              const areaM2 = ((rem.widthCm * rem.heightCm) / 10000).toFixed(2);
              return (
                <div
                  key={rem.id}
                  className={`rounded-lg border p-4 transition-colors ${
                    isUsedInCurrent
                      ? 'border-[#1E6B4C] bg-[#F5FAF7]'
                      : isAged
                        ? 'border-[#E2C5B2] bg-[#FCF6F1]'
                        : 'border-[#E2E1DB] bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num text-[14px] font-semibold text-[#141517]">
                          {rem.id}
                        </span>
                        {isUsedInCurrent && (
                          <span className="text-[12px] font-medium text-[#1E6B4C]">Bu kesimde yakıldı</span>
                        )}
                        {!isUsedInCurrent && isAged && (
                          <span className="text-[11px] font-medium text-[#B8501A]">30+ gün FIFO</span>
                        )}
                        {handlingTl > 0 && (
                          <span className="font-mono-num text-[11px] text-[#5E6066]">+{handlingTl} TL istif</span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-[12px] text-[#5E6066]">
                        {rem.rackSlot || rem.label} · {rem.batchLot || material.defaultLot} · {rem.daysInShelf}g
                      </div>
                      {rem.plannedUseNote && (
                        <div className="mt-0.5 truncate text-[11px] text-[#6B6D73]">{rem.plannedUseNote}</div>
                      )}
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
                    <div className="flex shrink-0 items-center gap-1.5">
                      {isAged && onLiquidateAgedRemnant && (
                        <button
                          type="button"
                          onClick={() => onLiquidateAgedRemnant(rem)}
                          title="30+ günlük artığı iç raf / ara parça siparişiyle hemen erit"
                          className="inline-flex items-center gap-1 rounded border border-[#E2C5B2] bg-white px-2 py-1 text-[12px] font-medium text-[#B8501A] transition-colors hover:bg-[#B8501A] hover:text-white"
                        >
                          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Erit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setQrItem({
                            title: 'Yazdırılabilir Raf QR Etiketi',
                            code: rem.id,
                            dimensions: `${rem.widthCm} × ${rem.heightCm} cm`,
                            subtitle: `${material.name} · ${rem.sourceJob}`,
                            meta: `Parti: ${rem.batchLot || material.defaultLot} · Rafta ${rem.daysInShelf} gün`,
                            storageLocation: rem.rackSlot || rem.label,
                            scheduledUse: rem.plannedUseNote || 'Sonraki Best-Fit siparişi',
                            labelingMode: 'Dikey Raf Termal QR',
                            payload: {
                              id: rem.id,
                              material: material.name,
                              size: `${rem.widthCm}x${rem.heightCm}`,
                              lot: rem.batchLot,
                              rack: rem.rackSlot || rem.label,
                              plannedUse: rem.plannedUseNote,
                            },
                          })
                        }
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border border-[#D8D7D0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#141517] transition-colors hover:bg-[#141517] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                      >
                        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>QR Etiket</span>
                      </button>
                    </div>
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

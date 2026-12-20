import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Printer, X } from 'lucide-react';
import { BRAND_NAME, BRAND_MAKER } from '../data/presets.js';

/**
 * Tek birleşik yazdırılabilir QR etiketi (hem raf artıkları hem kesilen parçalar için).
 */
export default function QrModal({ item, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!item) return undefined;
    QRCode.toDataURL(JSON.stringify(item.payload), {
      width: 200,
      margin: 1,
      color: { dark: '#0F2544', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2544]/50 p-4 backdrop-blur-[2px] overscroll-contain"
    >
      <div className="w-full max-w-[360px] rounded-xl border border-[#D8E4EE] bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h4 id="qr-modal-title" className="text-[14px] font-bold text-[#0F2544]">
            {item.title}
          </h4>
          <button
            type="button"
            aria-label="Etiket penceresini kapat"
            onClick={onClose}
            className="rounded-md p-1 text-[#52667D] hover:bg-[#EDF4FA] hover:text-[#0F2544] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center rounded-lg border-2 border-[#0F2544] bg-white p-4 text-center">
          <div className="flex flex-col items-center leading-tight" translate="no">
            <span className="text-[12px] font-extrabold tracking-tight text-[#0B7A75]">{BRAND_NAME}</span>
            <span className="text-[9.5px] font-medium text-[#627992]">{BRAND_MAKER}</span>
          </div>
          <div className="mt-1 font-mono-num text-[17px] font-bold text-[#0F2544]">{item.code}</div>
          {qrDataUrl && (
            <img src={qrDataUrl} alt={`${item.code} QR kodu`} width={160} height={160} className="my-3 h-40 w-40" />
          )}
          <div className="font-mono-num text-[15px] font-bold text-[#0F2544]">{item.dimensions}</div>
          <div className="mt-0.5 text-[12px] text-[#3E5269]">{item.subtitle}</div>
          {item.meta && <div className="mt-1 text-[11px] text-[#52667D]">{item.meta}</div>}
        </div>

        <div className="no-print mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#C8D9E8] px-3.5 py-2 text-[13px] font-semibold text-[#3E5269] hover:border-[#0F2544] hover:text-[#0F2544]"
          >
            Kapat
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2544] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#193A68]"
          >
            <Printer className="h-3.5 w-3.5 text-[#2EE6D6]" aria-hidden="true" />
            <span>Yazdır</span>
          </button>
        </div>
      </div>
    </div>
  );
}

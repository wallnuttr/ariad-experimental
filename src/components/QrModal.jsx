import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Printer, X } from 'lucide-react';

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
      color: { dark: '#141517', light: '#FFFFFF' },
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overscroll-contain"
    >
      <div className="w-full max-w-[360px] rounded-lg border border-[#E2E1DB] bg-white p-5">
        <div className="flex items-center justify-between">
          <h4 id="qr-modal-title" className="text-[14px] font-semibold text-[#141517]">
            {item.title}
          </h4>
          <button
            type="button"
            aria-label="Etiket penceresini kapat"
            onClick={onClose}
            className="rounded p-1 text-[#5E6066] hover:bg-[#F3F2EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center rounded-md border border-[#141517] bg-white p-4 text-center">
          <div className="text-[12px] font-medium text-[#5E6066]" translate="no">
            Ariad Experimental
          </div>
          <div className="mt-1 font-mono-num text-[17px] font-bold text-[#141517]">{item.code}</div>
          {qrDataUrl && (
            <img src={qrDataUrl} alt={`${item.code} QR kodu`} width={160} height={160} className="my-3 h-40 w-40" />
          )}
          <div className="font-mono-num text-[15px] font-semibold text-[#141517]">{item.dimensions}</div>
          <div className="mt-0.5 text-[12px] text-[#4A4C52]">{item.subtitle}</div>
          {item.meta && <div className="mt-1 text-[11px] text-[#5E6066]">{item.meta}</div>}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#D8D7D0] px-3 py-1.5 text-[13px] font-medium text-[#3F4147]"
          >
            Kapat
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#141517] px-3.5 py-1.5 text-[13px] font-medium text-white"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Yazdır</span>
          </button>
        </div>
      </div>
    </div>
  );
}

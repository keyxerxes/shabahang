import React, { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { renderMuraqqaCanvas, type MuraqqaCardOptions } from '../lib/muraqqaExport';
import { LachakCorner } from './PersianOrnaments';

interface MuraqqaExportModalProps {
  options: MuraqqaCardOptions | null;
  onClose: () => void;
}

export const MuraqqaExportModal: React.FC<MuraqqaExportModalProps> = ({
  options,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (!options || !canvasRef.current) return;
    let cancelled = false;

    const draw = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // Proceed even if font readiness API unavailable
      }
      if (!cancelled && canvasRef.current) {
        renderMuraqqaCanvas(canvasRef.current, options);
        setRendered(true);
      }
    };

    void draw();
    return () => {
      cancelled = true;
    };
  }, [options]);

  if (!options) return null;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `shabahang-muraqqa-${Date.now()}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#02050c]/82 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="خروجی کارت تذهیب مرقع"
      data-testid="muraqqa-export-modal"
    >
      <div className="tazhib-frame relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-sm p-5 sm:p-6">
        <LachakCorner position="tl" size={34} />
        <LachakCorner position="tr" size={34} />

        <div className="relative z-10 mb-4 flex items-center justify-between border-b border-[#d4af37]/30 pb-3.5">
          <div>
            <h2 className="font-poetry text-2xl font-bold text-[#f3d266]">
              کارت تذهیب و مرقع شعر
            </h2>
            <p className="text-xs text-[#cbbd9c]">
              خروجی باکیفیت PNG (1080×1350) با قاب طلاکوب و نقوش گره‌چینی
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره کارت تذهیب"
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#d4af37]/40 text-[#cbbd9c] hover:border-[#f3d266] hover:text-[#f3d266]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative z-10 flex flex-1 items-center justify-center overflow-auto py-2">
          <canvas
            ref={canvasRef}
            data-testid="muraqqa-canvas"
            data-rendered={rendered ? 'true' : 'false'}
            className="max-h-[58vh] w-auto rounded-sm border border-[#d4af37]/50 shadow-2xl"
          />
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#d4af37]/30 pt-4">
          <span className="text-xs text-[#cbbd9c]">
            {options.poet} — {options.poemTitle}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-sm border border-[#d4af37]/35 px-4 py-2 text-xs text-[#cbbd9c] hover:border-[#f3d266] hover:text-[#f3d266]"
            >
              بستن
            </button>
            <button
              type="button"
              data-testid="download-muraqqa-btn"
              onClick={handleDownload}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-sm border border-[#f3d266] bg-gradient-to-b from-[#e4bf4b] to-[#b58c24] px-5 py-2 text-xs font-semibold text-[#060b19] shadow-[0_0_16px_rgba(212,175,55,0.35)] hover:brightness-110"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>دانلود تصویر PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

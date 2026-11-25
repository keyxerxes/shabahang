import React from 'react';
import { Bookmark, ExternalLink, ImageDown, Trash2, X } from 'lucide-react';
import type { BookmarkItem } from '../types/radio';
import { LachakCorner } from './PersianOrnaments';

interface BookmarksDrawerProps {
  isOpen: boolean;
  bookmarks: BookmarkItem[];
  onClose: () => void;
  onRemoveBookmark: (id: string) => void;
  onExportBookmark: (item: BookmarkItem) => void;
}

export const BookmarksDrawer: React.FC<BookmarksDrawerProps> = ({
  isOpen,
  bookmarks,
  onClose,
  onRemoveBookmark,
  onExportBookmark,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#02050c]/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="دفتر بیت‌های نشان‌شده"
      data-testid="bookmarks-drawer"
    >
      <div className="tazhib-frame relative flex h-full w-full max-w-md flex-col overflow-hidden border-r border-[#d4af37]/60 bg-[#060b19] p-5 sm:p-6">
        <LachakCorner position="tl" size={32} />
        <LachakCorner position="bl" size={32} />

        <div className="relative z-10 flex items-center justify-between border-b border-[#d4af37]/30 pb-4">
          <div className="flex items-center gap-2.5">
            <Bookmark className="h-5 w-5 text-[#f3d266]" aria-hidden="true" />
            <h2 className="font-poetry text-2xl font-bold text-[#f3d266]">
              دفتر بیت‌های نشان‌شده
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن دفتر نشان‌شده‌ها"
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#d4af37]/40 text-[#cbbd9c] hover:border-[#f3d266] hover:text-[#f3d266]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="manuscript-scroll relative z-10 mt-4 flex-1 space-y-3 overflow-y-auto pl-1">
          {bookmarks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-sm border border-[#d4af37]/25 bg-[#0a1226]/70 px-6 py-12 text-center">
              <Bookmark className="mb-3 h-8 w-8 text-[#d4af37]/45" aria-hidden="true" />
              <p className="font-poetry text-xl text-[#f5ecd7]">
                هنوز بیتی در مرقع شما نشان‌گذاری نشده است
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#cbbd9c]/80">
                هنگام گوش دادن به هر موج، با دکمه «نشان‌گذاری بیت جاری» ابیات دلخواه خود را
                در حافظه مرورگر ذخیره کنید.
              </p>
            </div>
          ) : (
            bookmarks.map((item) => (
              <article
                key={item.id}
                data-testid="bookmark-item"
                className="rounded-sm border border-[#d4af37]/35 bg-[#0a132a]/90 p-4"
              >
                <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-[#cbbd9c]">
                  <span className="font-medium text-[#f3d266]">
                    {item.poet} · {item.title}
                  </span>
                  <span dir="ltr" className="font-telemetry text-[#14b8a6]">
                    {item.frequencyLabel}
                  </span>
                </div>

                <p className="font-poetry text-lg leading-loose text-[#f5ecd7]">
                  {item.firstLine}
                </p>
                {item.secondLine && (
                  <p className="font-poetry text-lg leading-loose text-[#f5ecd7]/90">
                    {item.secondLine}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-[#d4af37]/20 pt-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onExportBookmark(item)}
                      className="inline-flex items-center gap-1 text-xs text-[#f3d266] hover:underline"
                    >
                      <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>کارت تذهیب</span>
                    </button>
                    <span className="text-[#d4af37]/35" aria-hidden="true">
                      ·
                    </span>
                    <a
                      href={item.ganjoorUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#14b8a6] hover:underline"
                    >
                      <span>گنجور</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(item.id)}
                    aria-label={`حذف بیت ${item.firstLine.slice(0, 20)}`}
                    className="inline-flex items-center gap-1 text-xs text-[#fda4af] hover:text-[#fff1f4]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>حذف</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

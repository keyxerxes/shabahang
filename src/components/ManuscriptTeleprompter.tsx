import React, { useEffect, useMemo, useRef } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  ImageDown,
  Power,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BroadcastPlaybackStatus,
  CoupletGroup,
  RadioChannel,
  SchedulePosition,
} from '../types/radio';
import {
  formatTimecode,
  groupVersesIntoCouplets,
  resolveActiveVerseOrder,
} from '../lib/schedule';
import { makeBookmarkId } from '../lib/bookmarks';
import { LachakCorner, ShamsaRosette, ToranjDivider } from './PersianOrnaments';

interface ManuscriptTeleprompterProps {
  channel: RadioChannel;
  position: SchedulePosition | null;
  isPoweredOn: boolean;
  playbackStatus: BroadcastPlaybackStatus;
  speechVolume: number;
  isMuted: boolean;
  bookmarkedIds: Set<string>;
  onPowerOn: () => void;
  onSpeechVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onResyncAudio: () => void;
  onToggleBookmark: (couplet: CoupletGroup) => void;
  onOpenMuraqqaExport: (couplet: CoupletGroup) => void;
}

export const ManuscriptTeleprompter: React.FC<ManuscriptTeleprompterProps> = ({
  channel,
  position,
  isPoweredOn,
  playbackStatus,
  speechVolume,
  isMuted,
  bookmarkedIds,
  onPowerOn,
  onSpeechVolumeChange,
  onToggleMute,
  onResyncAudio,
  onToggleBookmark,
  onOpenMuraqqaExport,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const activeCoupletRef = useRef<HTMLDivElement | null>(null);

  const track = position?.track ?? channel.tracks[0] ?? null;
  const nextTrack = position?.nextTrack ?? channel.tracks[1] ?? channel.tracks[0] ?? null;

  const couplets = useMemo(
    () => (track ? groupVersesIntoCouplets(track.verses) : []),
    [track]
  );

  const activeVerseOrder = useMemo(() => {
    if (!track || !position) return 0;
    return resolveActiveVerseOrder(
      track.verses,
      track.syncArray,
      position.trackOffsetMs,
      track.durationMs
    );
  }, [track, position]);

  const activeCoupletIndex = useMemo(() => {
    const idx = couplets.findIndex((c) => c.verseOrders.includes(activeVerseOrder));
    return idx >= 0 ? idx : 0;
  }, [couplets, activeVerseOrder]);

  const activeCouplet = couplets[activeCoupletIndex] ?? couplets[0] ?? null;

  // Gently keep active verse centered inside the manuscript container when playing
  useEffect(() => {
    if (!isPoweredOn || !activeCoupletRef.current || !scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const el = activeCoupletRef.current;
    const targetTop = el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, [activeCoupletIndex, isPoweredOn, track?.poemId]);

  if (!track) {
    return (
      <section className="tazhib-frame flex min-h-[420px] items-center justify-center rounded-sm p-8 text-center">
        <p className="font-poetry text-xl text-[#cbbd9c]">
          فهرست اشعار این موج در حال بارگذاری است...
        </p>
      </section>
    );
  }

  const isActivePlaying = isPoweredOn && playbackStatus === 'playing';
  const activeBookmarkId = activeCouplet
    ? makeBookmarkId(track.poemId, activeCouplet.first.text)
    : '';
  const isActiveCoupletSaved = Boolean(activeBookmarkId && bookmarkedIds.has(activeBookmarkId));

  const statusTextFa: Record<BroadcastPlaybackStatus, string> = {
    standby: 'آماده پخش — برای همگام‌سازی اتمی و شنیدن زنده رادیو را روشن کنید',
    tuning: 'در حال تنظیم موج و قفل زمان شبکه...',
    playing: 'پخش زنده همگام با ساعت اتمی شبکه',
    chime: 'آوای زنگ ایستگاه شباهنگ — ورود به شعر بعدی',
    buffering: 'در حال دریافت جریان صوتی گنجور و جبران تأخیر بافر...',
    recovering: 'تلاش خودکار برای اتصال مجدد به جریان صوتی...',
    blocked: 'مرورگر پخش خودکار صدا را متوقف کرد — برای ادامه کلیک کنید',
  };

  return (
    <section
      aria-label="مرقع زنده شعر و خوانش"
      className="tazhib-frame relative overflow-hidden rounded-sm px-4 py-4 sm:px-7 sm:py-5"
    >
      <LachakCorner position="tl" size={42} />
      <LachakCorner position="tr" size={42} />
      <LachakCorner position="bl" size={42} />
      <LachakCorner position="br" size={42} />

      {/* Crown Stage: Rotating Shamsa Rosette + Illuminated Poem Metadata */}
      <div className="relative z-10 grid grid-cols-1 items-center gap-5 lg:grid-cols-[176px_1fr]">
        <div className="flex flex-col items-center justify-center">
          <ShamsaRosette isPlaying={isActivePlaying} size={168} showTitle />
        </div>

        <div className="flex flex-col justify-between gap-3 text-right">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#cbbd9c]">
              <span dir="ltr" className="font-telemetry font-semibold text-[#14b8a6]">
                {channel.frequencyLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#f3d266]">{channel.titleFa}</span>
              <span aria-hidden="true">·</span>
              <span>{channel.moodFa}</span>
            </div>

            <h2
              data-testid="active-poem-title"
              className="font-poetry mt-1.5 text-2xl leading-snug font-bold text-[#f5ecd7] sm:text-3xl"
            >
              {track.poet} — <span className="text-[#f3d266]">{track.title}</span>
            </h2>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#cbbd9c]">
              <span>
                خوانش برگزیده گنجور:{' '}
                <strong className="font-medium text-[#f5ecd7]">{track.reciter}</strong>
              </span>
              <span aria-hidden="true" className="text-[#d4af37]/50">
                /
              </span>
              <a
                href={track.ganjoorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[#14b8a6] underline-offset-4 hover:underline"
              >
                <span>مشاهده در گنجور</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Timeline Bar & Broadcast Telemetry */}
          <div className="rounded-sm border border-[#d4af37]/30 bg-[#050915]/85 p-3">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                data-testid="playback-status-text"
                className={
                  playbackStatus === 'chime'
                    ? 'font-medium text-[#14b8a6]'
                    : playbackStatus === 'blocked' || playbackStatus === 'recovering'
                      ? 'font-medium text-amber-300'
                      : 'text-[#cbbd9c]'
                }
              >
                {statusTextFa[playbackStatus]}
              </span>
              <span dir="ltr" className="font-telemetry text-[#f3d266]">
                {formatTimecode(position?.trackOffsetMs ?? 0)} / {formatTimecode(track.durationMs)}
              </span>
            </div>

            {/* Gold & Turquoise Illuminated Progress Rail */}
            <div
              dir="ltr"
              className="relative h-2 w-full overflow-hidden rounded-xs bg-[#0d1730] ring-1 ring-[#d4af37]/25"
              role="progressbar"
              aria-label="پیشرفت خوانش زنده"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((position?.progressRatio ?? 0) * 100)}
            >
              <div
                className="h-full bg-gradient-to-r from-[#d4af37] via-[#f3d266] to-[#14b8a6] transition-[width] duration-300 ease-linear"
                style={{ width: `${Math.min(100, (position?.progressRatio ?? 0) * 100)}%` }}
              />
            </div>

            {/* Next Up Preview & Audio Controls */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2 text-xs text-[#cbbd9c]/85">
                <span className="shrink-0 text-[#d4af37]">نوبت بعدی:</span>
                <span className="truncate">
                  {nextTrack.poet} — {nextTrack.title}
                </span>
                {position?.shouldPreloadNext && isPoweredOn && (
                  <span className="font-telemetry shrink-0 text-[10px] text-[#14b8a6]">
                    [PRELOADED]
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {/* Master Speech Volume */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={isMuted ? 'وصل صدای خوانش' : 'قطع صدای خوانش'}
                    className="flex h-8 w-8 items-center justify-center rounded-sm border border-[#d4af37]/35 bg-[#0d1730] text-[#f3d266] transition-colors hover:border-[#f3d266]"
                  >
                    {isMuted || speechVolume === 0 ? (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : speechVolume}
                    onChange={(e) => onSpeechVolumeChange(Number(e.target.value))}
                    aria-label="بلندی صدای خوانش شعر"
                    className="brass-slider w-24 sm:w-28"
                  />
                </div>

                {isPoweredOn && (
                  <button
                    type="button"
                    onClick={onResyncAudio}
                    aria-label="همگام‌سازی مجدد با ساعت شبکه"
                    className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-[#d4af37]/35 bg-[#0d1730] px-2.5 text-xs text-[#cbbd9c] transition-colors hover:border-[#14b8a6] hover:text-[#14b8a6]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">همگام‌سازی</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Primary Quick Actions for Active Verse */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {!isPoweredOn && (
                <button
                  type="button"
                  onClick={onPowerOn}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-sm border border-[#f3d266] bg-gradient-to-b from-[#e4bf4b] to-[#b58c24] px-4 py-1.5 text-xs font-semibold text-[#060b19] shadow-[0_0_18px_rgba(212,175,55,0.3)] hover:brightness-110"
                >
                  <Power className="h-4 w-4" aria-hidden="true" />
                  <span>اتصال به پخش زنده این موج</span>
                </button>
              )}

              {playbackStatus === 'blocked' && (
                <button
                  type="button"
                  onClick={onResyncAudio}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-sm border border-[#14b8a6] bg-[#14b8a6]/20 px-4 py-1.5 text-xs font-semibold text-[#f5ecd7] hover:bg-[#14b8a6]/30"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>فعال‌سازی صدا</span>
                </button>
              )}

              {activeCouplet && (
                <>
                  <button
                    type="button"
                    data-testid="bookmark-active-verse-btn"
                    onClick={() => onToggleBookmark(activeCouplet)}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-sm border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      isActiveCoupletSaved
                        ? 'border-[#14b8a6] bg-[#14b8a6]/20 text-[#f5ecd7]'
                        : 'border-[#d4af37]/45 bg-[#0d1730]/90 text-[#f5ecd7] hover:border-[#f3d266] hover:text-[#f3d266]'
                    }`}
                  >
                    {isActiveCoupletSaved ? (
                      <BookmarkCheck className="h-4 w-4 text-[#14b8a6]" aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-4 w-4 text-[#d4af37]" aria-hidden="true" />
                    )}
                    <span>{isActiveCoupletSaved ? 'بیت نشان‌شده' : 'نشان‌گذاری بیت جاری'}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="export-muraqqa-btn"
                    onClick={() => onOpenMuraqqaExport(activeCouplet)}
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-sm border border-[#d4af37]/60 bg-[#0d1730] px-3.5 py-1.5 text-xs font-medium text-[#f3d266] whitespace-nowrap transition-colors hover:bg-[#d4af37]/15"
                  >
                    <ImageDown className="h-4 w-4" aria-hidden="true" />
                    <span>ساخت کارت تذهیب (PNG)</span>
                  </button>
                </>
              )}
            </div>

            <span className="text-xs text-[#cbbd9c]/75">
              {track.syncArray.length > 0 ? 'همگام‌سازی دقیق ابیات' : 'همگام‌سازی خودکار'} ·{' '}
              <span className="font-telemetry text-[#d4af37]">{couplets.length}</span> بیت
            </span>
          </div>
        </div>
      </div>

      <ToranjDivider className="my-4" />

      {/* Synced Illuminated Manuscript Teleprompter */}
      <div
        ref={scrollContainerRef}
        data-testid="poetry-teleprompter"
        className="manuscript-scroll relative max-h-[390px] overflow-y-auto rounded-sm border border-[#d4af37]/25 bg-[#050915]/75 px-4 py-4 sm:px-8"
      >
        <div className="mx-auto flex max-w-4xl flex-col gap-3">
          {couplets.map((couplet, idx) => {
            const isCurrent = idx === activeCoupletIndex;
            const bId = makeBookmarkId(track.poemId, couplet.first.text);
            const isSaved = bookmarkedIds.has(bId);

            return (
              <div
                key={`${track.poemId}-couplet-${idx}`}
                ref={isCurrent ? activeCoupletRef : null}
                data-active={isCurrent ? 'true' : 'false'}
                className={`group relative rounded-sm border px-4 py-4 transition-all duration-300 sm:px-6 ${
                  isCurrent
                    ? 'border-[#14b8a6]/75 bg-gradient-to-l from-[#14b8a6]/12 via-[#0d1730]/95 to-[#d4af37]/10 shadow-[0_0_24px_rgba(20,184,166,0.14)]'
                    : 'border-transparent hover:border-[#d4af37]/25 hover:bg-[#0b1329]/60'
                }`}
              >
                <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-[1fr_auto_1fr] md:gap-5">
                  <p
                    className={`font-poetry text-center text-xl leading-[2.05] transition-colors sm:text-2xl md:text-right ${
                      isCurrent ? 'font-bold text-[#f3d266]' : 'text-[#f5ecd7]/80'
                    }`}
                  >
                    {couplet.first.text}
                  </p>

                  {couplet.second && (
                    <span
                      aria-hidden="true"
                      className={`hidden text-center text-sm md:inline ${
                        isCurrent ? 'text-[#14b8a6]' : 'text-[#d4af37]/35'
                      }`}
                    >
                      ❖
                    </span>
                  )}

                  {couplet.second ? (
                    <p
                      className={`font-poetry text-center text-xl leading-[2.05] transition-colors sm:text-2xl md:text-left ${
                        isCurrent ? 'font-bold text-[#f5ecd7]' : 'text-[#f5ecd7]/75'
                      }`}
                    >
                      {couplet.second.text}
                    </p>
                  ) : (
                    <div className="hidden md:block" />
                  )}
                </div>

                {/* Subtle per-couplet bookmark & Muraqqa export affordances */}
                <div className="mt-2.5 flex items-center justify-end gap-2 opacity-80 transition-opacity sm:opacity-60 sm:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(couplet)}
                    aria-label={isSaved ? 'حذف نشان این بیت' : 'نشان‌گذاری این بیت'}
                    className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[11px] transition-colors ${
                      isSaved
                        ? 'text-[#14b8a6]'
                        : 'text-[#cbbd9c]/80 hover:text-[#f3d266]'
                    }`}
                  >
                    {isSaved ? (
                      <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{isSaved ? 'ذخیره شد' : 'نشان'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenMuraqqaExport(couplet)}
                    aria-label="خروجی کارت تذهیب این بیت"
                    className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[11px] text-[#cbbd9c]/80 transition-colors hover:text-[#f3d266]"
                  >
                    <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>تذهیب</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

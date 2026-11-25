import React from 'react';
import { Bookmark, Power, SlidersHorizontal, Radio } from 'lucide-react';
import type { BroadcastPlaybackStatus, NetworkClockState } from '../types/radio';
import { formatUtcClock } from '../lib/schedule';

interface RadioHeaderProps {
  isPoweredOn: boolean;
  playbackStatus: BroadcastPlaybackStatus;
  clockState: NetworkClockState;
  networkUtcMs: number;
  bookmarkCount: number;
  isMixerOpen: boolean;
  isBookmarksOpen: boolean;
  sleepRemainingMs: number | null;
  onTogglePower: () => void;
  onToggleMixer: () => void;
  onToggleBookmarks: () => void;
}

export const RadioHeader: React.FC<RadioHeaderProps> = ({
  isPoweredOn,
  playbackStatus,
  clockState,
  networkUtcMs,
  bookmarkCount,
  isMixerOpen,
  isBookmarksOpen,
  sleepRemainingMs,
  onTogglePower,
  onToggleMixer,
  onToggleBookmarks,
}) => {
  const isLiveOnAir =
    isPoweredOn &&
    (playbackStatus === 'playing' || playbackStatus === 'chime' || playbackStatus === 'tuning');

  const syncLabel =
    clockState.source === 'cloudflare'
      ? 'ATOMIC · CF'
      : clockState.source === 'timeapi'
        ? 'ATOMIC · UTC'
        : clockState.source === 'local-fallback'
          ? 'LOCAL FALLBACK'
          : clockState.source === 'syncing'
            ? 'SYNCING...'
            : 'STANDBY';

  const sleepMinutes =
    sleepRemainingMs !== null ? Math.ceil(sleepRemainingMs / 60000) : null;

  return (
    <header className="relative z-20 border-b border-[#d4af37]/35 bg-[#060b19]/92 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Illuminated Brand & ON AIR Crimson Wax-Seal Jewel */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#d4af37]/70 bg-[#0d1730] text-[#f3d266] shadow-[inset_0_0_12px_rgba(212,175,55,0.2)]">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-poetry text-2xl leading-none font-bold text-[#f3d266] sm:text-[26px]">
                شباهنگ
              </h1>
              <p className="font-telemetry mt-1 text-[10px] tracking-[0.22em] text-[#cbbd9c]">
                SHABAHANG LIVE NETWORK
              </p>
            </div>
          </div>

          <div
            className="hidden h-7 w-px bg-gradient-to-b from-transparent via-[#d4af37]/40 to-transparent sm:block"
            aria-hidden="true"
          />

          {/* Glowing Pomegranate Crimson ON AIR Jewel Indicator */}
          <div
            data-testid="on-air-indicator"
            data-live={isLiveOnAir ? 'true' : 'false'}
            className={`flex items-center gap-2 rounded-sm border px-2.5 py-1 text-xs font-medium transition-all duration-300 ${
              isLiveOnAir
                ? 'border-[#9f1239] bg-[#9f1239]/25 text-[#fde4ec] shadow-[0_0_18px_rgba(159,18,57,0.55)]'
                : 'border-[#d4af37]/25 bg-[#0b1329]/80 text-[#cbbd9c]/65'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${
                isLiveOnAir
                  ? 'bg-[#e11d48] shadow-[0_0_10px_#fb7185,inset_0_1px_2px_#fff]'
                  : 'bg-[#4b5563]'
              }`}
            />
            <span className="font-telemetry tracking-[0.14em] whitespace-nowrap">
              {isLiveOnAir ? 'ON AIR' : 'OFF AIR'}
            </span>
          </div>
        </div>

        {/* Zone 2: Atomic Network UTC Clock & Drift Telemetry */}
        <div
          dir="ltr"
          className="hidden items-center gap-3 border-x border-[#d4af37]/20 px-4 text-xs lg:flex"
        >
          <span
            data-testid="utc-clock"
            className="font-telemetry font-medium text-[#f3d266] whitespace-nowrap"
          >
            {formatUtcClock(networkUtcMs)}
          </span>
          <span className="text-[#d4af37]/40" aria-hidden="true">
            ·
          </span>
          <span
            data-testid="clock-sync-source"
            className={`font-telemetry whitespace-nowrap ${
              clockState.source === 'local-fallback'
                ? 'text-amber-300'
                : clockState.source === 'cloudflare' || clockState.source === 'timeapi'
                  ? 'text-[#14b8a6]'
                  : 'text-[#cbbd9c]/75'
            }`}
          >
            {syncLabel}
          </span>
          {(clockState.source === 'cloudflare' || clockState.source === 'timeapi') && (
            <>
              <span className="text-[#d4af37]/40" aria-hidden="true">
                ·
              </span>
              <span className="font-telemetry text-[#cbbd9c]/80 whitespace-nowrap">
                RTT {clockState.rttMs}ms
              </span>
            </>
          )}
        </div>

        {/* Zone 3: Receiver Controls & Primary POWER / TUNE IN Switch */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMixer}
            aria-expanded={isMixerOpen}
            aria-label="تنظیمات آواهای شبانه و تایمر خواب"
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-sm border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#f3d266] ${
              isMixerOpen
                ? 'border-[#14b8a6] bg-[#14b8a6]/20 text-[#f5ecd7]'
                : 'border-[#d4af37]/40 bg-[#0d1730]/90 text-[#f5ecd7]/90 hover:border-[#f3d266] hover:text-[#f3d266]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#d4af37]" aria-hidden="true" />
            <span className="hidden sm:inline">آواهای شبانه</span>
            {sleepMinutes !== null && (
              <span className="font-telemetry text-[11px] text-[#14b8a6]">
                {sleepMinutes}m
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleBookmarks}
            aria-expanded={isBookmarksOpen}
            aria-label={`بیت‌های نشان‌شده (${bookmarkCount})`}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-sm border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#f3d266] ${
              isBookmarksOpen
                ? 'border-[#f3d266] bg-[#d4af37]/20 text-[#f3d266]'
                : 'border-[#d4af37]/40 bg-[#0d1730]/90 text-[#f5ecd7]/90 hover:border-[#f3d266] hover:text-[#f3d266]'
            }`}
          >
            <Bookmark className="h-4 w-4 shrink-0 text-[#d4af37]" aria-hidden="true" />
            <span className="hidden sm:inline">نشان‌شده‌ها</span>
            <span
              data-testid="bookmark-count"
              className="font-telemetry text-[11px] text-[#f3d266]"
            >
              {bookmarkCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onTogglePower}
            data-testid="power-toggle-btn"
            aria-pressed={isPoweredOn}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-sm border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#f3d266] ${
              isPoweredOn
                ? 'border-[#9f1239] bg-gradient-to-b from-[#9f1239] to-[#740b28] text-[#fff1f4] shadow-[0_0_20px_rgba(159,18,57,0.45)] hover:from-[#b91544]'
                : 'border-[#f3d266] bg-gradient-to-b from-[#e4bf4b] via-[#d4af37] to-[#a6831e] text-[#060b19] shadow-[0_0_22px_rgba(212,175,55,0.38)] hover:brightness-110'
            }`}
          >
            <Power className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isPoweredOn ? 'خاموش کردن رادیو' : 'روشن کردن · پخش زنده'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

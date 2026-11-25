import React from 'react';
import type { RadioChannel } from '../types/radio';
import { LachakCorner } from './PersianOrnaments';

interface FrequencyDialProps {
  channels: RadioChannel[];
  activeChannelId: string;
  isPoweredOn: boolean;
  onSelectChannel: (channelId: string) => void;
}

export const FrequencyDial: React.FC<FrequencyDialProps> = ({
  channels,
  activeChannelId,
  isPoweredOn,
  onSelectChannel,
}) => {
  const activeIndex = Math.max(
    0,
    channels.findIndex((c) => c.id === activeChannelId)
  );
  const needlePercent =
    channels.length > 1 ? (activeIndex / (channels.length - 1)) * 100 : 50;

  return (
    <section
      aria-label="صفحه موج‌یاب رادیو شباهنگ"
      className="tazhib-frame relative overflow-hidden rounded-sm px-4 py-3.5 sm:px-6 sm:py-4"
    >
      <LachakCorner position="tl" size={32} />
      <LachakCorner position="tr" size={32} />
      <LachakCorner position="bl" size={32} />
      <LachakCorner position="br" size={32} />

      {/* Top engraved dial scale rail with moving brass tuning needle */}
      <div className="mb-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-ui font-medium text-[#f3d266]">
            موج‌یاب هشت‌بانده شباهنگ
          </span>
          <span dir="ltr" className="font-telemetry text-[11px] text-[#cbbd9c]">
            FM 88.5 — 106.7 MHz · SW 14.2 MHz
          </span>
        </div>

        {/* Antique Brass Dial Glass Window (LTR for standard frequency order left-to-right) */}
        <div
          dir="ltr"
          className="relative h-11 overflow-hidden rounded-sm border border-[#d4af37]/50 bg-[#040814] px-5 shadow-[inset_0_4px_16px_rgba(0,0,0,0.85)]"
        >
          {/* Engraved tick marks */}
          <div
            className="pointer-events-none absolute inset-x-5 top-1.5 flex justify-between"
            aria-hidden="true"
          >
            {Array.from({ length: 49 }, (_, idx) => {
              const isMajor = idx % 6 === 0;
              return (
                <div
                  key={idx}
                  className={`w-px ${
                    isMajor ? 'h-3 bg-[#d4af37]/75' : 'h-1.5 bg-[#d4af37]/30'
                  }`}
                />
              );
            })}
          </div>

          {/* Engraved frequency numerals aligned to 8 bands */}
          <div className="relative z-10 flex h-full items-end justify-between pb-1">
            {channels.map((ch) => {
              const isActive = ch.id === activeChannelId;
              return (
                <button
                  key={`tick-${ch.id}`}
                  type="button"
                  onClick={() => onSelectChannel(ch.id)}
                  aria-label={`تنظیم موج روی ${ch.frequencyLabel} ${ch.titleFa}`}
                  className={`font-telemetry cursor-pointer text-[10px] transition-colors sm:text-[11px] ${
                    isActive
                      ? 'font-semibold text-[#14b8a6]'
                      : 'text-[#cbbd9c]/65 hover:text-[#f3d266]'
                  }`}
                >
                  {ch.band === 'SW' ? `SW ${ch.frequency}` : ch.frequency}
                </button>
              );
            })}
          </div>

          {/* Interactive Brass & Crimson Tuning Needle */}
          <div
            aria-hidden="true"
            data-testid="tuning-needle"
            className="pointer-events-none absolute inset-y-0 left-5 right-5"
          >
            <div
              className="absolute top-0 bottom-0 -translate-x-1/2 transition-[left] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ left: `${needlePercent}%` }}
            >
              <div
                className={`mx-auto h-full w-[2.5px] ${
                  isPoweredOn
                    ? 'bg-gradient-to-b from-[#f3d266] via-[#e11d48] to-[#f3d266] shadow-[0_0_12px_rgba(225,29,72,0.85)]'
                    : 'bg-[#d4af37]/70'
                }`}
              />
              <div className="absolute -top-0.5 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border border-[#060b19] bg-[#f3d266]" />
            </div>
          </div>
        </div>
      </div>

      {/* 8 Engraved Persian Cartouches (Katibeh) */}
      <div
        role="radiogroup"
        aria-label="انتخاب ایستگاه رادیویی"
        className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4"
      >
        {channels.map((channel) => {
          const isActive = channel.id === activeChannelId;
          return (
            <button
              key={channel.id}
              type="button"
              role="radio"
              aria-checked={isActive}
              data-testid={`channel-cartouche-${channel.id}`}
              onClick={() => onSelectChannel(channel.id)}
              className={`group relative flex min-h-[62px] cursor-pointer flex-col justify-between rounded-sm border px-3 py-2 text-right transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#f3d266] ${
                isActive
                  ? 'border-[#f3d266] bg-gradient-to-b from-[#132245] to-[#0a132a] shadow-[inset_0_0_0_1px_rgba(20,184,166,0.45),0_6px_22px_rgba(0,0,0,0.45)]'
                  : 'border-[#d4af37]/30 bg-[#081024]/85 hover:border-[#d4af37]/75 hover:bg-[#0d1730]'
              }`}
            >
              {/* Subtle Katibeh top hairline accent when active */}
              <div
                aria-hidden="true"
                className={`absolute inset-x-3 top-0 h-[2px] transition-opacity ${
                  isActive
                    ? 'bg-gradient-to-r from-transparent via-[#14b8a6] to-transparent opacity-100'
                    : 'opacity-0'
                }`}
              />

              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`font-poetry text-lg leading-tight font-bold transition-colors ${
                    isActive
                      ? 'text-[#f3d266]'
                      : 'text-[#f5ecd7] group-hover:text-[#f3d266]'
                  }`}
                >
                  {channel.titleFa}
                </span>
                <span
                  dir="ltr"
                  className={`font-telemetry shrink-0 text-[11px] font-medium ${
                    isActive ? 'text-[#14b8a6]' : 'text-[#d4af37]/80'
                  }`}
                >
                  {channel.frequencyLabel}
                </span>
              </div>

              <div className="mt-1.5 flex w-full items-center justify-between gap-2">
                <span className="truncate text-xs text-[#cbbd9c]/85">
                  {channel.poetsFa}
                </span>
                {isActive && (
                  <span className="font-telemetry shrink-0 text-[10px] text-[#14b8a6]">
                    {isPoweredOn ? 'LIVE' : 'TUNED'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

import React from 'react';
import {
  CloudRain,
  Flame,
  Moon,
  Music,
  TrainFront,
  Waves,
  X,
} from 'lucide-react';
import type { AmbientChannelKey, AmbientMixState } from '../types/radio';
import { formatTimecode } from '../lib/schedule';
import { LachakCorner } from './PersianOrnaments';

interface AmbientMixerPanelProps {
  mix: AmbientMixState;
  sleepRemainingMs: number | null;
  sleepDurationMinutes: number | null;
  onChangeLevel: (key: AmbientChannelKey, value: number) => void;
  onResetMix: () => void;
  onSelectSleepTimer: (minutes: number | null) => void;
  onClose?: () => void;
}

const SOUND_CHANNELS: {
  key: AmbientChannelKey;
  labelFa: string;
  labelEn: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { key: 'rain', labelFa: 'باران شبانه', labelEn: 'Nocturnal Rain', icon: CloudRain },
  { key: 'fireplace', labelFa: 'آتش شومینه', labelEn: 'Hearth Crackle', icon: Flame },
  { key: 'brownNoise', labelFa: 'نویز قهوه‌ای', labelEn: 'Brown Noise', icon: Waves },
  { key: 'nightTrain', labelFa: 'قطار شب', labelEn: 'Night Train', icon: TrainFront },
  { key: 'drone', labelFa: 'طنین سه‌تار', labelEn: 'Modal Drone', icon: Music },
];

const SLEEP_OPTIONS = [15, 30, 45, 60];

export const AmbientMixerPanel: React.FC<AmbientMixerPanelProps> = ({
  mix,
  sleepRemainingMs,
  sleepDurationMinutes,
  onChangeLevel,
  onResetMix,
  onSelectSleepTimer,
  onClose,
}) => {
  const hasAnySound = Object.values(mix).some((v) => v > 0.005);

  return (
    <section
      aria-label="ترکیب‌کننده آواهای شبانه و تایمر خواب"
      data-testid="ambient-mixer-panel"
      className="tazhib-frame relative overflow-hidden rounded-sm px-5 py-5 sm:px-7 sm:py-6"
    >
      <LachakCorner position="tl" size={34} />
      <LachakCorner position="tr" size={34} />

      <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#d4af37]/25 pb-3.5">
        <div>
          <h3 className="font-poetry text-2xl font-bold text-[#f3d266]">
            آواهای شبانه و تایمر خواب
          </h3>
          <p className="mt-0.5 text-xs text-[#cbbd9c]/85">
            تولید زنده با موتور صوتی بومی Web Audio — مستقل از پخش شعر
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasAnySound && (
            <button
              type="button"
              onClick={onResetMix}
              className="rounded-sm border border-[#d4af37]/35 px-3 py-1.5 text-xs text-[#cbbd9c] transition-colors hover:border-[#f3d266] hover:text-[#f3d266]"
            >
              بی‌صدا کردن همه
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنل آواهای شبانه"
              className="flex h-8 w-8 items-center justify-center rounded-sm border border-[#d4af37]/35 text-[#cbbd9c] transition-colors hover:border-[#f3d266] hover:text-[#f3d266]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 5 Synthesized Ambient Soundscape Channels */}
      <div className="relative z-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {SOUND_CHANNELS.map(({ key, labelFa, labelEn, icon: Icon }) => {
          const val = mix[key];
          const pct = Math.round(val * 100);
          const isActive = val > 0.01;

          return (
            <div
              key={key}
              className={`flex flex-col justify-between rounded-sm border p-3.5 transition-colors ${
                isActive
                  ? 'border-[#14b8a6]/65 bg-[#0e1c36]/90'
                  : 'border-[#d4af37]/25 bg-[#070d1f]/80'
              }`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onChangeLevel(key, isActive ? 0 : 0.45)}
                  aria-label={`تغییر وضعیت ${labelFa}`}
                  className="flex items-center gap-2 text-right focus-visible:outline-2 focus-visible:outline-[#f3d266]"
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#14b8a6]' : 'text-[#d4af37]/75'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-medium text-[#f5ecd7]">{labelFa}</div>
                    <div className="font-telemetry text-[10px] text-[#cbbd9c]/70">{labelEn}</div>
                  </div>
                </button>
                <span className="font-telemetry text-xs text-[#f3d266]">{pct}%</span>
              </div>

              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={val}
                data-testid={`ambient-slider-${key}`}
                aria-label={`میزان صدای ${labelFa}`}
                onChange={(e) => onChangeLevel(key, Number(e.target.value))}
                className="brass-slider w-full"
              />
            </div>
          );
        })}
      </div>

      {/* Sleep Timer with Gradual Fade-Out */}
      <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#d4af37]/25 pt-4">
        <div className="flex items-center gap-2.5">
          <Moon className="h-4 w-4 text-[#d4af37]" aria-hidden="true" />
          <span className="text-sm font-medium text-[#f5ecd7]">
            تایمر خواب (محو تدریجی صدا):
          </span>
          {sleepRemainingMs !== null && (
            <span
              dir="ltr"
              data-testid="sleep-timer-countdown"
              className="font-telemetry text-xs font-semibold text-[#14b8a6]"
            >
              {formatTimecode(sleepRemainingMs)} باقی‌مانده
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SLEEP_OPTIONS.map((mins) => {
            const selected = sleepDurationMinutes === mins && sleepRemainingMs !== null;
            return (
              <button
                key={mins}
                type="button"
                data-testid={`sleep-btn-${mins}`}
                onClick={() => onSelectSleepTimer(selected ? null : mins)}
                className={`font-telemetry min-h-[36px] rounded-sm border px-3 py-1.5 text-xs transition-colors ${
                  selected
                    ? 'border-[#14b8a6] bg-[#14b8a6]/25 text-[#f5ecd7]'
                    : 'border-[#d4af37]/35 bg-[#0a132a] text-[#cbbd9c] hover:border-[#f3d266] hover:text-[#f3d266]'
                }`}
              >
                {mins}m
              </button>
            );
          })}
          {sleepRemainingMs !== null && (
            <button
              type="button"
              onClick={() => onSelectSleepTimer(null)}
              className="min-h-[36px] rounded-sm border border-[#9f1239]/70 bg-[#9f1239]/20 px-3 py-1.5 text-xs text-[#fde4ec] hover:bg-[#9f1239]/35"
            >
              لغو تایمر
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

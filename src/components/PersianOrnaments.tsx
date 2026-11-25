import React from 'react';

/**
 * Full-bleed Safavid geometric Girih star-and-polygon SVG tessellation
 * layered subtly over deep Lapis Lazuli (#060b19).
 */
export const GirihBackdrop: React.FC = () => {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg
        className="h-full w-full opacity-95"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="lapis-vig" cx="50%" cy="22%" r="78%">
            <stop offset="0%" stopColor="#0f1c3d" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#070d1f" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#040813" stopOpacity="1" />
          </radialGradient>

          <pattern
            id="girih-tile"
            width="120"
            height="120"
            patternUnits="userSpaceOnUse"
          >
            {/* Base Lapis tile fill */}
            <rect width="120" height="120" fill="#060b19" />
            {/* Interlocking octagonal star & kite Girih lines (#0d1730 + hairline gold) */}
            <path
              d="M60 6 L74 36 L106 36 L82 58 L92 90 L60 72 L28 90 L38 58 L14 36 L46 36 Z"
              fill="#0d1730"
              fillOpacity="0.55"
              stroke="#d4af37"
              strokeOpacity="0.075"
              strokeWidth="0.75"
            />
            <polygon
              points="60,20 71,44 96,44 76,60 84,84 60,70 36,84 44,60 24,44 49,44"
              fill="none"
              stroke="#14b8a6"
              strokeOpacity="0.06"
              strokeWidth="0.6"
            />
            <path
              d="M0 0 L24 24 M120 0 L96 24 M0 120 L24 96 M120 120 L96 96 M60 0 L60 20 M60 100 L60 120 M0 60 L20 60 M100 60 L120 60"
              stroke="#d4af37"
              strokeOpacity="0.065"
              strokeWidth="0.6"
            />
            <circle
              cx="60"
              cy="60"
              r="3.2"
              fill="#d4af37"
              fillOpacity="0.11"
            />
            <circle
              cx="0"
              cy="0"
              r="2.4"
              fill="#14b8a6"
              fillOpacity="0.12"
            />
            <circle
              cx="120"
              cy="0"
              r="2.4"
              fill="#14b8a6"
              fillOpacity="0.12"
            />
            <circle
              cx="0"
              cy="120"
              r="2.4"
              fill="#14b8a6"
              fillOpacity="0.12"
            />
            <circle
              cx="120"
              cy="120"
              r="2.4"
              fill="#14b8a6"
              fillOpacity="0.12"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#girih-tile)" />
        <rect width="100%" height="100%" fill="url(#lapis-vig)" />
      </svg>
    </div>
  );
};

/**
 * Corner illuminated spandrel (Lachak-Toranj) for gold-trimmed manuscript panels.
 */
export const LachakCorner: React.FC<{
  position: 'tl' | 'tr' | 'bl' | 'br';
  size?: number;
}> = ({ position, size = 44 }) => {
  const posClasses: Record<'tl' | 'tr' | 'bl' | 'br', string> = {
    tl: 'top-2 left-2',
    tr: 'top-2 right-2 -scale-x-100',
    bl: 'bottom-2 left-2 -scale-y-100',
    br: 'bottom-2 right-2 -scale-x-100 -scale-y-100',
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute ${posClasses[position]} opacity-85`}
    >
      <path
        d="M2 2 H58 C38 8 28 18 22 22 C18 28 8 38 2 58 Z"
        fill="url(#lachak-grad)"
        fillOpacity="0.22"
        stroke="#d4af37"
        strokeWidth="1.2"
      />
      <path
        d="M6 6 H42 C28 12 22 18 18 22 C14 26 10 32 6 42 Z"
        stroke="#f3d266"
        strokeOpacity="0.6"
        strokeWidth="0.8"
      />
      <circle cx="15" cy="15" r="3" fill="#14b8a6" fillOpacity="0.85" />
      <circle cx="15" cy="15" r="6" stroke="#d4af37" strokeWidth="0.7" strokeOpacity="0.7" />
      <defs>
        <linearGradient id="lachak-grad" x1="2" y1="2" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#d4af37" />
          <stop offset="0.55" stopColor="#14b8a6" />
          <stop offset="1" stopColor="#9f1239" />
        </linearGradient>
      </defs>
    </svg>
  );
};

/**
 * Centered Persian Toranj floral-geometric medallion divider.
 */
export const ToranjDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
    <div className="h-px flex-1 bg-gradient-to-l from-[#d4af37]/65 via-[#d4af37]/25 to-transparent" />
    <svg width="42" height="16" viewBox="0 0 42 16" fill="none">
      <path
        d="M1 8 L10 3 L21 1 L32 3 L41 8 L32 13 L21 15 L10 13 Z"
        fill="#0d1730"
        stroke="#d4af37"
        strokeWidth="1"
      />
      <path
        d="M13 8 L21 4 L29 8 L21 12 Z"
        fill="#14b8a6"
        fillOpacity="0.75"
      />
      <circle cx="21" cy="8" r="2" fill="#f3d266" />
    </svg>
    <div className="h-px flex-1 bg-gradient-to-r from-[#d4af37]/65 via-[#d4af37]/25 to-transparent" />
  </div>
);

/**
 * Detailed 16-pointed Safavid Shamsa star-rosette SVG behind the active tuner
 * that rotates gently while audio is broadcasting, framing the calligraphic «شباهنگ».
 */
export const ShamsaRosette: React.FC<{
  isPlaying: boolean;
  size?: number;
  showTitle?: boolean;
}> = ({ isPlaying, size = 216, showTitle = true }) => {
  const rays = Array.from({ length: 16 }, (_, i) => i * 22.5);

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 240 240"
        fill="none"
        aria-hidden="true"
        className={`shamsa-rotate ${isPlaying ? '' : 'shamsa-paused'}`}
      >
        <defs>
          <radialGradient id="shamsa-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#9f1239" stopOpacity="0.62" />
            <stop offset="48%" stopColor="#0d1730" stopOpacity="0.92" />
            <stop offset="82%" stopColor="#14b8a6" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#d4af37" stopOpacity="0.06" />
          </radialGradient>
        </defs>

        {/* Outer scalloped halo */}
        <circle
          cx="120"
          cy="120"
          r="112"
          fill="url(#shamsa-core)"
          stroke="#d4af37"
          strokeOpacity="0.45"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* 16 golden sun petals */}
        {rays.map((deg) => (
          <g key={deg} transform={`rotate(${deg} 120 120)`}>
            <path
              d="M120 10 L127 36 L120 50 L113 36 Z"
              fill="#d4af37"
              fillOpacity="0.26"
              stroke="#f3d266"
              strokeWidth="0.9"
              strokeOpacity="0.75"
            />
            <path
              d="M120 26 L124 44 L120 56 L116 44 Z"
              fill="#14b8a6"
              fillOpacity="0.35"
            />
            <circle cx="120" cy="18" r="2" fill="#f3d266" fillOpacity="0.9" />
          </g>
        ))}

        {/* Secondary rotated 8-point star lattice */}
        {Array.from({ length: 8 }, (_, i) => i * 45).map((deg) => (
          <g key={`inner-${deg}`} transform={`rotate(${deg + 11.25} 120 120)`}>
            <path
              d="M120 34 L132 68 L120 82 L108 68 Z"
              fill="#9f1239"
              fillOpacity="0.22"
              stroke="#d4af37"
              strokeWidth="0.85"
              strokeOpacity="0.7"
            />
          </g>
        ))}

        {/* Concentric Tazhib rings */}
        <circle cx="120" cy="120" r="78" stroke="#d4af37" strokeWidth="1.2" strokeOpacity="0.7" />
        <circle cx="120" cy="120" r="71" stroke="#14b8a6" strokeWidth="0.8" strokeOpacity="0.55" />
        <circle cx="120" cy="120" r="56" fill="#060b19" stroke="#f3d266" strokeWidth="1.6" />
        <circle cx="120" cy="120" r="49" stroke="#d4af37" strokeWidth="0.75" strokeOpacity="0.5" />
      </svg>

      {showTitle && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-poetry text-3xl font-bold tracking-wide text-[#f3d266] drop-shadow-[0_2px_10px_rgba(212,175,55,0.4)]">
            شباهنگ
          </span>
          <span className="font-telemetry mt-0.5 text-[9px] tracking-[0.26em] text-[#cbbd9c]">
            SHABAHANG
          </span>
        </div>
      )}
    </div>
  );
};

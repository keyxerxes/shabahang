import React from 'react';

/**
 * Engraved antique brass attribution plaque pinned to the bottom of the receiver.
 */
export const BrassFooter: React.FC = () => {
  return (
    <footer className="relative z-10 mt-10 pb-8">
      <div className="mx-auto max-w-4xl px-4">
        <div
          dir="ltr"
          className="relative flex items-center justify-center rounded-sm border border-[#d4af37]/65 bg-gradient-to-b from-[#2b210d] via-[#1c1507] to-[#120d04] px-6 py-3.5 text-center shadow-[inset_0_1px_0_rgba(243,210,102,0.45),0_10px_30px_rgba(0,0,0,0.65)]"
        >
          {/* Corner antique brass rivets */}
          <span
            aria-hidden="true"
            className="absolute top-2 left-2 h-1.5 w-1.5 rounded-full bg-[#d4af37]/75 shadow-[inset_0_1px_1px_rgba(0,0,0,0.7)]"
          />
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#d4af37]/75 shadow-[inset_0_1px_1px_rgba(0,0,0,0.7)]"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-2 h-1.5 w-1.5 rounded-full bg-[#d4af37]/75 shadow-[inset_0_1px_1px_rgba(0,0,0,0.7)]"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-2 right-2 h-1.5 w-1.5 rounded-full bg-[#d4af37]/75 shadow-[inset_0_1px_1px_rgba(0,0,0,0.7)]"
          />

          <p className="font-telemetry text-[11px] tracking-[0.16em] text-[#e7ca71] sm:text-xs">
            DESIGNED &amp; ENGINEERED BY{' '}
            <a
              href="https://github.com/keyxerxes"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#f3d266] underline decoration-[#d4af37]/60 underline-offset-4 transition-colors hover:text-[#14b8a6] hover:decoration-[#14b8a6]"
            >
              KEYXERXES
            </a>{' '}
            // SHABAHANG LIVE NETWORK
          </p>
        </div>
      </div>
    </footer>
  );
};

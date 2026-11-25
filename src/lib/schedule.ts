import type {
  CoupletGroup,
  PoemTrack,
  PoemVerse,
  RadioChannel,
  SchedulePosition,
  SyncPoint,
} from '../types/radio';

export const CHIME_DURATION_MS = 2000;
export const FADE_OUT_MS = 1500;
export const PRELOAD_LEAD_MS = 20000;

/**
 * Computes total loop duration of a channel including the 2-second synthesized
 * station chime inserted after every track.
 */
export function computeChannelTotalDurationMs(
  tracks: readonly PoemTrack[],
  chimeDurationMs: number = CHIME_DURATION_MS
): number {
  if (!tracks.length) return 0;
  return tracks.reduce((sum, track) => sum + Math.max(1000, track.durationMs) + chimeDurationMs, 0);
}

/**
 * Resolves exact synchronized broadcast position for any channel at a given
 * network UTC timestamp using deterministic modulo math:
 * `networkUtcMs % totalChannelDurationMs`.
 */
export function resolveLivePosition(
  channel: RadioChannel,
  networkUtcMs: number,
  options?: {
    chimeDurationMs?: number;
    fadeOutMs?: number;
    preloadLeadMs?: number;
  }
): SchedulePosition | null {
  const tracks = channel.tracks;
  if (!tracks || tracks.length === 0) return null;

  const chimeMs = options?.chimeDurationMs ?? CHIME_DURATION_MS;
  const fadeOutMs = options?.fadeOutMs ?? FADE_OUT_MS;
  const preloadLeadMs = options?.preloadLeadMs ?? PRELOAD_LEAD_MS;

  const totalChannelDurationMs = computeChannelTotalDurationMs(tracks, chimeMs);
  if (totalChannelDurationMs <= 0) return null;

  // Non-negative modulo even if passed a negative test value
  const cyclePositionMs =
    ((networkUtcMs % totalChannelDurationMs) + totalChannelDurationMs) % totalChannelDurationMs;

  let cursorMs = 0;
  for (let i = 0; i < tracks.length; i++) {
    const track = tracks[i];
    const trackDur = Math.max(1000, track.durationMs);
    const slotDur = trackDur + chimeMs;
    const nextTrack = tracks[(i + 1) % tracks.length];

    if (cyclePositionMs < cursorMs + slotDur) {
      const slotOffsetMs = cyclePositionMs - cursorMs;
      const isInChime = slotOffsetMs >= trackDur;
      const trackOffsetMs = isInChime ? trackDur : slotOffsetMs;
      const remainingInTrackMs = isInChime ? 0 : Math.max(0, trackDur - trackOffsetMs);
      const chimeOffsetMs = isInChime ? slotOffsetMs - trackDur : 0;
      const progressRatio = Math.min(1, Math.max(0, trackOffsetMs / trackDur));
      const shouldPreloadNext = isInChime || remainingInTrackMs <= preloadLeadMs;

      let fadeMultiplier = 1;
      if (isInChime) {
        fadeMultiplier = 0;
      } else if (fadeOutMs > 0 && remainingInTrackMs < fadeOutMs) {
        fadeMultiplier = Math.max(0, Math.min(1, remainingInTrackMs / fadeOutMs));
      }

      return {
        channelId: channel.id,
        totalChannelDurationMs,
        cyclePositionMs,
        trackIndex: i,
        track,
        nextTrack,
        isInChime,
        trackOffsetMs,
        remainingInTrackMs,
        chimeOffsetMs,
        progressRatio,
        shouldPreloadNext,
        fadeMultiplier,
      };
    }

    cursorMs += slotDur;
  }

  return null;
}

/**
 * Resolves the active verse order (0-based) for the teleprompter.
 * Uses Ganjoor's `syncArray` when available; otherwise falls back to
 * character/syllable-weighted proportional timing across the track duration.
 */
export function resolveActiveVerseOrder(
  verses: readonly PoemVerse[],
  syncArray: readonly SyncPoint[] | undefined,
  trackOffsetMs: number,
  durationMs: number
): number {
  if (!verses.length) return 0;

  if (syncArray && syncArray.length > 0) {
    let activeOrder = syncArray[0].verseOrder;
    for (let i = 0; i < syncArray.length; i++) {
      if (trackOffsetMs >= syncArray[i].audioMilliseconds) {
        activeOrder = syncArray[i].verseOrder;
      } else {
        break;
      }
    }
    // Clamp into valid verse order range
    const valid = verses.find((v) => v.order === activeOrder);
    if (valid) return valid.order;
    const clampedIdx = Math.min(verses.length - 1, Math.max(0, activeOrder));
    return verses[clampedIdx].order;
  }

  // Fallback: proportional weight by Persian character / syllable density
  const safeDuration = Math.max(1000, durationMs);
  const clampedOffset = Math.min(safeDuration, Math.max(0, trackOffsetMs));
  const weights = verses.map((v) => Math.max(6, v.text.replace(/\s+/g, '').length));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let elapsedWeight = 0;
  for (let i = 0; i < verses.length; i++) {
    elapsedWeight += weights[i];
    const endMs = (elapsedWeight / totalWeight) * safeDuration;
    if (clampedOffset <= endMs) {
      return verses[i].order;
    }
  }

  return verses[verses.length - 1].order;
}

/**
 * Pairs sequential hemistichs (mesra) into classical Persian couplets (Beyt).
 */
export function groupVersesIntoCouplets(verses: readonly PoemVerse[]): CoupletGroup[] {
  const groups: CoupletGroup[] = [];
  let i = 0;

  while (i < verses.length) {
    const current = verses[i];
    const next = verses[i + 1];

    if (
      next &&
      (current.coupletIndex === next.coupletIndex ||
        (current.position === 0 && next.position === 1))
    ) {
      groups.push({
        coupletIndex: groups.length,
        first: current,
        second: next,
        verseOrders: [current.order, next.order],
      });
      i += 2;
    } else {
      groups.push({
        coupletIndex: groups.length,
        first: current,
        second: null,
        verseOrders: [current.order],
      });
      i += 1;
    }
  }

  return groups;
}

export function formatTimecode(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatUtcClock(utcMs: number): string {
  const d = new Date(utcMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} UTC`;
}

import type { NetworkClockState } from '../types/radio';

const SYNC_TIMEOUT_MS = 2500;

interface TimeAuthorityResult {
  source: 'cloudflare' | 'timeapi';
  networkUtcMs: number;
  perfNowAtSync: number;
  rttMs: number;
}

/**
 * Pure monotonic clock read. Strictly relies on `performance.now()` offset
 * from the locked network epoch — NEVER touches `Date.now()` after sync so
 * OS/device clock changes cannot tamper with or desync the live broadcast.
 */
export function getMonotonicNetworkUtcMs(
  clock: NetworkClockState,
  currentPerfNowMs: number = performance.now()
): number {
  const elapsedMs = Math.max(0, currentPerfNowMs - clock.basePerfNowMs);
  return clock.baseNetworkUtcMs + elapsedMs;
}

/**
 * Creates a locked clock state from a resolved network UTC sample and
 * current `performance.now()`.
 */
export function createLockedClockState(
  source: NetworkClockState['source'],
  networkUtcMs: number,
  perfNowMs: number,
  rttMs: number,
  osNowMs: number = Date.now()
): NetworkClockState {
  return {
    source,
    baseNetworkUtcMs: networkUtcMs,
    basePerfNowMs: perfNowMs,
    rttMs: Math.max(0, Math.round(rttMs)),
    syncedAtPerfMs: perfNowMs,
    driftFromOsMs: Math.round(networkUtcMs - osNowMs),
  };
}

/**
 * Parses Cloudflare's `/cdn-cgi/trace` plain-text response for `ts=<sec>.<ms>`.
 */
export function parseCloudflareTraceTimestampMs(text: string): number | null {
  const match = text.match(/^ts=([0-9]+(?:\.[0-9]+)?)$/m);
  if (!match) return null;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds < 1_500_000_000) return null;
  return Math.round(seconds * 1000);
}

/**
 * Parses timeapi.io UTC JSON response (`dateTime` without trailing Z, always UTC).
 */
export function parseTimeApiUtcMs(payload: unknown): number | null {
  if (!payload || typeof payload !== 'object') return null;
  const data = payload as Record<string, unknown>;
  if (typeof data.dateTime === 'string') {
    const normalized = data.dateTime.endsWith('Z') ? data.dateTime : `${data.dateTime}Z`;
    const parsed = Date.parse(normalized);
    if (Number.isFinite(parsed) && parsed > 1_500_000_000_000) {
      return parsed;
    }
  }
  return null;
}

async function fetchCloudflareTime(signal: AbortSignal): Promise<TimeAuthorityResult> {
  const startPerf = performance.now();
  const res = await fetch('https://www.cloudflare.com/cdn-cgi/trace', {
    cache: 'no-store',
    signal,
  });
  if (!res.ok) throw new Error(`Cloudflare HTTP ${res.status}`);
  const text = await res.text();
  const endPerf = performance.now();
  const tsMs = parseCloudflareTraceTimestampMs(text);
  if (tsMs === null) throw new Error('Invalid Cloudflare trace ts');
  const rttMs = endPerf - startPerf;
  return {
    source: 'cloudflare',
    networkUtcMs: Math.round(tsMs + rttMs / 2),
    perfNowAtSync: endPerf,
    rttMs,
  };
}

async function fetchTimeApiIo(signal: AbortSignal): Promise<TimeAuthorityResult> {
  const startPerf = performance.now();
  const res = await fetch('https://timeapi.io/api/Time/current/zone?timeZone=UTC', {
    cache: 'no-store',
    signal,
  });
  if (!res.ok) throw new Error(`TimeAPI HTTP ${res.status}`);
  const json = await res.json();
  const endPerf = performance.now();
  const tsMs = parseTimeApiUtcMs(json);
  if (tsMs === null) throw new Error('Invalid TimeAPI UTC timestamp');
  const rttMs = endPerf - startPerf;
  return {
    source: 'timeapi',
    networkUtcMs: Math.round(tsMs + rttMs / 2),
    perfNowAtSync: endPerf,
    rttMs,
  };
}

/**
 * Races Cloudflare trace and timeapi.io with a 2.5s timeout using Promise.any.
 * Locks the winning epoch against `performance.now()`, falling back gracefully
 * to local UTC (flagged as `local-fallback`) only if all time authorities fail.
 */
export async function syncNetworkAtomicClock(
  timeoutMs: number = SYNC_TIMEOUT_MS
): Promise<NetworkClockState> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const winner = await Promise.any([
      fetchCloudflareTime(controller.signal),
      fetchTimeApiIo(controller.signal),
    ]);
    controller.abort(); // Cancel slower authority once winner resolves
    return createLockedClockState(
      winner.source,
      winner.networkUtcMs,
      winner.perfNowAtSync,
      winner.rttMs
    );
  } catch {
    const nowPerf = performance.now();
    const localUtcMs = Date.now();
    return createLockedClockState('local-fallback', localUtcMs, nowPerf, 0, localUtcMs);
  } finally {
    window.clearTimeout(timer);
  }
}

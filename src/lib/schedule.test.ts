import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHIME_DURATION_MS,
  FADE_OUT_MS,
  PRELOAD_LEAD_MS,
  computeChannelTotalDurationMs,
  formatTimecode,
  formatUtcClock,
  groupVersesIntoCouplets,
  resolveActiveVerseOrder,
  resolveLivePosition,
} from './schedule';
import {
  createLockedClockState,
  getMonotonicNetworkUtcMs,
  parseCloudflareTraceTimestampMs,
  parseTimeApiUtcMs,
} from './networkClock';
import type { RadioChannel } from '../types/radio';

const mockChannel: RadioChannel = {
  id: 'test-band',
  band: 'FM',
  frequency: '88.5',
  frequencyLabel: 'FM 88.5',
  titleFa: 'خلوت شب',
  titleEn: 'Nocturnal Solitude',
  poetsFa: 'حافظ',
  moodFa: 'تست',
  accent: '#d4af37',
  totalAudioDurationMs: 90000,
  tracks: [
    {
      poemId: 101,
      recitationId: 1,
      title: 'غزل شماره ۱',
      fullTitle: 'حافظ » غزل شماره ۱',
      poet: 'حافظ شیرازی',
      reciter: 'فریدون فرح‌اندوز',
      ganjoorUrl: 'https://ganjoor.net/hafez/ghazal/sh1',
      mp3Url: 'https://i.ganjoor.net/a/2130-ff.mp3',
      durationMs: 60000,
      recitationOrder: 1,
      verses: [
        { order: 0, coupletIndex: 0, position: 0, text: 'الا یا ایها الساقی ادر کاسا و ناولها' },
        { order: 1, coupletIndex: 0, position: 1, text: 'که عشق آسان نمود اول ولی افتاد مشکل‌ها' },
        { order: 2, coupletIndex: 1, position: 0, text: 'به بوی نافه‌ای کاخر صبا زان طره بگشاید' },
        { order: 3, coupletIndex: 1, position: 1, text: 'ز تاب جعد مشکینش چه خون افتاد در دل‌ها' },
      ],
      syncArray: [
        { verseOrder: 0, audioMilliseconds: 0 },
        { verseOrder: 1, audioMilliseconds: 7500 },
        { verseOrder: 2, audioMilliseconds: 15500 },
        { verseOrder: 3, audioMilliseconds: 23000 },
      ],
    },
    {
      poemId: 102,
      recitationId: 2,
      title: 'غزل شماره ۲',
      fullTitle: 'سعدی » غزل شماره ۲',
      poet: 'سعدی شیرازی',
      reciter: 'محسن لیله‌کوهی',
      ganjoorUrl: 'https://ganjoor.net/saadi/divan/ghazals/sh1',
      mp3Url: 'https://i.ganjoor.net/a/test2.mp3',
      durationMs: 30000,
      recitationOrder: 1,
      verses: [
        { order: 0, coupletIndex: 0, position: 0, text: 'اول دفتر به نام ایزد دانا' },
        { order: 1, coupletIndex: 0, position: 1, text: 'صانع پروردگار حی توانا' },
      ],
      syncArray: [],
    },
  ],
};

test('computeChannelTotalDurationMs accounts for inter-track 2s station chimes', () => {
  const total = computeChannelTotalDurationMs(mockChannel.tracks, CHIME_DURATION_MS);
  // (60000 + 2000) + (30000 + 2000) = 94000
  assert.equal(total, 94000);
});

test('resolveLivePosition maps networkUtcMs modulo total duration accurately across tracks and chimes', () => {
  const total = 94000;

  // Start of track 0
  const p0 = resolveLivePosition(mockChannel, total * 10 + 12000);
  assert.ok(p0);
  assert.equal(p0.trackIndex, 0);
  assert.equal(p0.isInChime, false);
  assert.equal(p0.trackOffsetMs, 12000);
  assert.equal(p0.remainingInTrackMs, 48000);
  assert.equal(p0.shouldPreloadNext, false);
  assert.equal(p0.fadeMultiplier, 1);
  assert.equal(p0.nextTrack.poemId, 102);

  // Within final 20s -> shouldPreloadNext becomes true
  const pPreload = resolveLivePosition(mockChannel, 60000 - PRELOAD_LEAD_MS + 500);
  assert.ok(pPreload);
  assert.equal(pPreload.shouldPreloadNext, true);
  assert.equal(pPreload.fadeMultiplier, 1);

  // Within final 1.5s -> linear fade-out curve
  const pFade = resolveLivePosition(mockChannel, 60000 - FADE_OUT_MS / 2);
  assert.ok(pFade);
  assert.equal(pFade.isInChime, false);
  assert.ok(Math.abs(pFade.fadeMultiplier - 0.5) < 0.01);

  // Inside 2s chime window after track 0 (60000..61999)
  const pChime = resolveLivePosition(mockChannel, 60800);
  assert.ok(pChime);
  assert.equal(pChime.trackIndex, 0);
  assert.equal(pChime.isInChime, true);
  assert.equal(pChime.chimeOffsetMs, 800);
  assert.equal(pChime.fadeMultiplier, 0);

  // Inside track 1 (starts at 62000)
  const pTrack1 = resolveLivePosition(mockChannel, 62000 + 5000);
  assert.ok(pTrack1);
  assert.equal(pTrack1.trackIndex, 1);
  assert.equal(pTrack1.track.poemId, 102);
  assert.equal(pTrack1.nextTrack.poemId, 101);
  assert.equal(pTrack1.trackOffsetMs, 5000);
  assert.equal(pTrack1.isInChime, false);
});

test('resolveActiveVerseOrder uses syncArray precisely and falls back proportionally when empty', () => {
  const t0 = mockChannel.tracks[0];
  assert.equal(resolveActiveVerseOrder(t0.verses, t0.syncArray, 0, t0.durationMs), 0);
  assert.equal(resolveActiveVerseOrder(t0.verses, t0.syncArray, 7499, t0.durationMs), 0);
  assert.equal(resolveActiveVerseOrder(t0.verses, t0.syncArray, 7500, t0.durationMs), 1);
  assert.equal(resolveActiveVerseOrder(t0.verses, t0.syncArray, 16000, t0.durationMs), 2);
  assert.equal(resolveActiveVerseOrder(t0.verses, t0.syncArray, 40000, t0.durationMs), 3);

  // Track 1 has empty syncArray -> proportional fallback
  const t1 = mockChannel.tracks[1];
  assert.equal(resolveActiveVerseOrder(t1.verses, t1.syncArray, 2000, t1.durationMs), 0);
  assert.equal(resolveActiveVerseOrder(t1.verses, t1.syncArray, 25000, t1.durationMs), 1);
});

test('groupVersesIntoCouplets pairs hemistichs cleanly', () => {
  const couplets = groupVersesIntoCouplets(mockChannel.tracks[0].verses);
  assert.equal(couplets.length, 2);
  assert.deepEqual(couplets[0].verseOrders, [0, 1]);
  assert.deepEqual(couplets[1].verseOrders, [2, 3]);
});

test('anti-tamper network clock parses authorities and advances monotonically via performance.now', () => {
  const cfMs = parseCloudflareTraceTimestampMs('fl=123f\nts=1764096000.456\nvisit_scheme=https\n');
  assert.equal(cfMs, 1764096000456);

  const timeApiMs = parseTimeApiUtcMs({ dateTime: '2026-11-25T18:00:00.250' });
  assert.equal(timeApiMs, Date.parse('2026-11-25T18:00:00.250Z'));

  const locked = createLockedClockState('cloudflare', 1_764_096_000_000, 1000, 40, 1_764_095_000_000);
  assert.equal(locked.driftFromOsMs, 1000000);
  // Even if OS clock were changed arbitrarily, monotonic read only uses perfNow delta
  assert.equal(getMonotonicNetworkUtcMs(locked, 6500), 1_764_096_005_500);
});

test('timecode and UTC clock formatters produce padded tabular strings', () => {
  assert.equal(formatTimecode(125000), '02:05');
  assert.equal(formatUtcClock(Date.UTC(2026, 10, 25, 7, 4, 9)), '07:04:09 UTC');
});

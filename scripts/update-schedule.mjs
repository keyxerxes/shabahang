#!/usr/bin/env node
/**
 * Shabahang Radio Schedule Generator
 * Fetches verified top-featured Ganjoor recitations for all 8 live channels,
 * validates MP3 endpoints via HTTP HEAD, computes exact millisecond durations
 * from MP3 frame headers (immune to VBR drift), and extracts verse syncArray timestamps.
 *
 * Zero external dependencies — runs natively on Node.js 20+.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../public/channels.json');
const GANJOOR_API = 'https://api.ganjoor.net';
const USER_AGENT = 'Shabahang-Live-Radio/1.0 (https://github.com/keyxerxes/shabahang)';

const TRACKS_PER_CHANNEL = Number(process.env.SHABAHANG_TRACKS_PER_CHANNEL || 6);

/**
 * Channel definitions matching the 8 synchronized Shabahang bands.
 * Each channel specifies Ganjoor poet/category sources to draw verified recitations from.
 */
const CHANNEL_SPECS = [
  {
    id: 'khalvat-e-shab',
    band: 'FM',
    frequency: '88.5',
    frequencyLabel: 'FM 88.5',
    titleFa: 'خلوت شب',
    titleEn: 'Nocturnal Solitude',
    poetsFa: 'حافظ، سعدی، عراقی',
    moodFa: 'غزلیات عاشقانه و عارفانه برای سکوت شب',
    accent: '#d4af37',
    sources: [
      { poetId: 2, catId: 24, poetName: 'حافظ شیرازی', count: 2 },
      { poetId: 7, poetName: 'سعدی شیرازی', count: 2 },
      { poetId: 21, poetName: 'فخرالدین عراقی', count: 1 },
    ],
  },
  {
    id: 'sama-o-shoor',
    band: 'FM',
    frequency: '91.2',
    frequencyLabel: 'FM 91.2',
    titleFa: 'سماع و شور',
    titleEn: 'Whirling Ecstasy',
    poetsFa: 'مولوی، عطار',
    moodFa: 'غزلیات شمس و شور عرفانی نیشابور',
    accent: '#14b8a6',
    sources: [
      { poetId: 5, catId: 98, poetName: 'مولانا جلال‌الدین', count: 3 },
      { poetId: 9, poetName: 'عطار نیشابوری', count: 2 },
    ],
  },
  {
    id: 'robaiyat-o-sokoot',
    band: 'FM',
    frequency: '94.8',
    frequencyLabel: 'FM 94.8',
    titleFa: 'رباعیات و سکوت',
    titleEn: 'Quatrains & Stillness',
    poetsFa: 'خیام، باباطاهر، ابوسعید ابوالخیر',
    moodFa: 'رباعیات و دوبیتی‌های تأمل‌برانگیز',
    accent: '#d4af37',
    sources: [
      { poetId: 3, poetName: 'خیام نیشابوری', count: 2 },
      { poetId: 28, poetName: 'باباطاهر عریان', count: 2 },
      { poetId: 26, poetName: 'ابوسعید ابوالخیر', count: 1 },
    ],
  },
  {
    id: 'razm-o-hamaseh',
    band: 'FM',
    frequency: '98.0',
    frequencyLabel: 'FM 98.0',
    titleFa: 'رزم و حماسه',
    titleEn: 'Epic of Kings',
    poetsFa: 'شاهنامه فردوسی',
    moodFa: 'داستان‌های پهلوانی و حماسی شاهنامه',
    accent: '#9f1239',
    sources: [{ poetId: 4, poetName: 'حکیم ابوالقاسم فردوسی', count: 5 }],
  },
  {
    id: 'neyestan',
    band: 'FM',
    frequency: '101.4',
    frequencyLabel: 'FM 101.4',
    titleFa: 'نیستان',
    titleEn: 'The Reed Bed',
    poetsFa: 'مثنوی معنوی',
    moodFa: 'حکایات و نی‌نامه مثنوی معنوی مولانا',
    accent: '#14b8a6',
    sources: [
      { poetId: 5, catId: 104, poetName: 'مولانا — مثنوی معنوی', count: 3 },
      { poetId: 5, catId: 105, poetName: 'مولانا — مثنوی معنوی', count: 2 },
    ],
  },
  {
    id: 'maktab-e-esfahan',
    band: 'FM',
    frequency: '104.0',
    frequencyLabel: 'FM 104.0',
    titleFa: 'مکتب اصفهان',
    titleEn: 'Isfahan School',
    poetsFa: 'صائب تبریزی، بیدل دهلوی',
    moodFa: 'مضمون‌سازی و خیال‌بندی سبک هندی',
    accent: '#d4af37',
    sources: [
      { poetId: 22, poetName: 'صائب تبریزی', count: 3 },
      { poetId: 43, poetName: 'بیدل دهلوی', count: 2 },
    ],
  },
  {
    id: 'ghazal-e-moaser',
    band: 'FM',
    frequency: '106.7',
    frequencyLabel: 'FM 106.7',
    titleFa: 'غزل معاصر',
    titleEn: 'Contemporary Lyric',
    poetsFa: 'شهریار، سهراب سپهری، اخوان ثالث',
    moodFa: 'غزل و شعر معاصر ایران از آرشیو گنجور',
    accent: '#9f1239',
    sources: [
      { poetId: 35, poetName: 'استاد شهریار', count: 3 },
      { poetId: 41, poetName: 'رهی معیری', count: 1 },
      { poetId: 8, poetName: 'پروین اعتصامی', count: 1 },
    ],
  },
  {
    id: 'ganjyab',
    band: 'SW',
    frequency: '14.2',
    frequencyLabel: 'SW 14.2',
    titleFa: 'گنجیاب',
    titleEn: 'Archive Discovery',
    poetsFa: 'گزیده آرشیو گنجور',
    moodFa: 'موج کوتاه گشت‌وگذار در گنجینه ادب فارسی',
    accent: '#14b8a6',
    sources: [
      { poetId: 24, poetName: 'نورالدین عبدالرحمن جامی', count: 2 },
      { poetId: 42, poetName: 'اقبال لاهوری', count: 1 },
      { poetId: 51, poetName: 'شاه نعمت‌الله ولی', count: 1 },
      { poetId: 27, poetName: 'ملک‌الشعرا بهار', count: 1 },
    ],
  },
];

async function fetchJson(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function verifyAudioUrl(url) {
  if (!url || !url.startsWith('http')) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (!res.ok) return false;
    const len = Number(res.headers.get('content-length') || '0');
    return len === 0 || len > 4096;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// MPEG Audio Header Lookup Tables
const BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const SAMPLE_RATES = {
  3: [44100, 48000, 32000], // MPEG 1
  2: [22050, 24000, 16000], // MPEG 2
  0: [11025, 12000, 8000],  // MPEG 2.5
};

function skipId3v2(buf) {
  if (buf.length >= 10 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    const size =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    const hasFooter = (buf[5] & 0x10) !== 0;
    return 10 + size + (hasFooter ? 10 : 0);
  }
  return 0;
}

/**
 * Parses exact MP3 duration in milliseconds from MPEG frame headers & Xing/Info/VBRI VBR headers.
 * Walks every frame in the buffer if no VBR frame-count header is present, preventing VBR drift.
 */
function parseMp3DurationMs(buf) {
  let offset = skipId3v2(buf);
  let totalDurationSec = 0;
  let validFrames = 0;

  while (offset + 4 <= buf.length) {
    // Sync word: 11 set bits
    if (buf[offset] !== 0xff || (buf[offset + 1] & 0xe0) !== 0xe0) {
      offset += 1;
      continue;
    }

    const versionBits = (buf[offset + 1] >> 3) & 0x03;
    const layerBits = (buf[offset + 1] >> 1) & 0x03;
    const bitrateIndex = (buf[offset + 2] >> 4) & 0x0f;
    const sampleRateIndex = (buf[offset + 2] >> 2) & 0x03;
    const padding = (buf[offset + 2] >> 1) & 0x01;
    const channelMode = (buf[offset + 3] >> 6) & 0x03;

    if (
      versionBits === 1 ||
      layerBits !== 1 || // Layer III only
      bitrateIndex === 0 ||
      bitrateIndex === 15 ||
      sampleRateIndex === 3
    ) {
      offset += 1;
      continue;
    }

    const sampleRate = SAMPLE_RATES[versionBits]?.[sampleRateIndex];
    const bitrateKbps =
      versionBits === 3 ? BITRATES_V1_L3[bitrateIndex] : BITRATES_V2_L3[bitrateIndex];
    if (!sampleRate || !bitrateKbps) {
      offset += 1;
      continue;
    }

    const samplesPerFrame = versionBits === 3 ? 1152 : 576;
    const frameLength = Math.floor(
      ((versionBits === 3 ? 144000 : 72000) * bitrateKbps) / sampleRate + padding
    );

    if (frameLength < 4 || offset + frameLength > buf.length + 4) {
      offset += 1;
      continue;
    }

    // Check first valid frame for Xing / Info / VBRI VBR header
    if (validFrames === 0) {
      const sideInfoSize =
        versionBits === 3 ? (channelMode === 3 ? 17 : 32) : channelMode === 3 ? 9 : 17;
      const xingPos = offset + 4 + sideInfoSize;
      if (xingPos + 12 <= buf.length) {
        const tag = buf.subarray(xingPos, xingPos + 4).toString('ascii');
        if (tag === 'Xing' || tag === 'Info') {
          const flags = buf.readUInt32BE(xingPos + 4);
          if ((flags & 0x01) !== 0) {
            const frames = buf.readUInt32BE(xingPos + 8);
            if (frames > 0) {
              return Math.round(((frames * samplesPerFrame) / sampleRate) * 1000);
            }
          }
        }
      }

      const vbriPos = offset + 4 + 32;
      if (vbriPos + 18 <= buf.length) {
        const vbriTag = buf.subarray(vbriPos, vbriPos + 4).toString('ascii');
        if (vbriTag === 'VBRI') {
          const frames = buf.readUInt32BE(vbriPos + 14);
          if (frames > 0) {
            return Math.round(((frames * samplesPerFrame) / sampleRate) * 1000);
          }
        }
      }
    }

    totalDurationSec += samplesPerFrame / sampleRate;
    validFrames += 1;
    offset += frameLength;
  }

  return validFrames > 0 ? Math.round(totalDurationSec * 1000) : 0;
}

async function computeExactMp3DurationMs(mp3Url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(mp3Url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (!res.ok) return 0;
    const arrayBuf = await res.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    return parseMp3DurationMs(buf);
  } catch {
    return 0;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Parses Ganjoor XML sync file into sorted [{ verseOrder, audioMilliseconds }].
 */
function parseSyncXml(xmlString) {
  if (!xmlString) return [];
  const bugFixMatch = xmlString.match(/<OneSecondBugFix>(\d+)<\/OneSecondBugFix>/i);
  const multiplier = bugFixMatch ? 1 : 1;

  const entries = [];
  const regex =
    /<SyncInfo>[\s\S]*?<VerseOrder>(-?\d+)<\/VerseOrder>[\s\S]*?<AudioMiliseconds>(-?\d+)<\/AudioMiliseconds>[\s\S]*?<\/SyncInfo>/gi;

  let match;
  while ((match = regex.exec(xmlString)) !== null) {
    const verseOrder = Number(match[1]);
    const rawMs = Number(match[2]);
    if (Number.isFinite(verseOrder) && Number.isFinite(rawMs) && verseOrder >= 0 && rawMs >= 0) {
      entries.push({
        verseOrder,
        audioMilliseconds: Math.round(rawMs * multiplier),
      });
    }
  }

  entries.sort((a, b) => a.audioMilliseconds - b.audioMilliseconds || a.verseOrder - b.verseOrder);
  return entries;
}

/**
 * Always sort recitations by primary Ganjoor display order ascending so the
 * top-featured voice on Ganjoor (index 0) is selected first.
 */
function sortRecitationsPrimaryOrder(recitations) {
  return [...recitations]
    .map((r, idx) => ({
      rec: r,
      order:
        typeof r.recitationOrder === 'number'
          ? r.recitationOrder
          : typeof r.audioOrder === 'number'
            ? r.audioOrder
            : idx,
      idx,
    }))
    .sort((a, b) => a.order - b.order || a.idx - b.idx)
    .map((item) => item.rec);
}

async function fetchCandidatePoemIds(source, needed) {
  const ids = new Set();

  // If a specific category is targeted (e.g. Divan-e Shams or Masnavi), walk its poems first
  if (source.catId) {
    try {
      const cat = await fetchJson(`${GANJOOR_API}/api/ganjoor/cat/${source.catId}?poems=true`);
      const subCats = cat?.cat?.children || [];
      const directPoems = cat?.cat?.poems || [];
      for (const p of directPoems.slice(0, needed * 5)) {
        if (p?.id) ids.add(p.id);
      }
      if (ids.size < needed * 3 && subCats.length > 0) {
        for (const sub of subCats.slice(0, 3)) {
          const subCat = await fetchJson(`${GANJOOR_API}/api/ganjoor/cat/${sub.id}?poems=true`);
          for (const p of (subCat?.cat?.poems || []).slice(0, needed * 4)) {
            if (p?.id) ids.add(p.id);
          }
        }
      }
    } catch (err) {
      console.warn(`Category fetch failed for catId=${source.catId}:`, err.message);
    }
  }

  // Query published recitations for this poet so we know audio exists
  if (ids.size < needed * 3) {
    try {
      const pub = await fetchJson(
        `${GANJOOR_API}/api/audio/published?PageNumber=1&PageSize=${Math.max(25, needed * 8)}&poetId=${source.poetId}`
      );
      if (Array.isArray(pub)) {
        for (const item of pub) {
          if (item?.poemId) ids.add(item.poemId);
        }
      }
    } catch (err) {
      console.warn(`Published recitations fetch failed for poetId=${source.poetId}:`, err.message);
    }
  }

  return Array.from(ids);
}

async function buildTrackFromPoemId(poemId, fallbackPoetName) {
  const poem = await fetchJson(
    `${GANJOOR_API}/api/ganjoor/poem/${poemId}?recitations=true&verses=true&catInfo=true&catPoems=false`
  );

  if (!poem || !Array.isArray(poem.verses) || poem.verses.length === 0) return null;
  if (!Array.isArray(poem.recitations) || poem.recitations.length === 0) return null;

  // Prefer normal recitations (recitationType === 0) when available, sorted by primary order
  const normalRecs = poem.recitations.filter(
    (r) => r.recitationType === 0 || r.recitationType === undefined
  );
  const sortedRecs = sortRecitationsPrimaryOrder(
    normalRecs.length > 0 ? normalRecs : poem.recitations
  );

  // Verify index 0 first; fall back to index 1 only if dead/404
  let chosen = null;
  for (let i = 0; i < Math.min(2, sortedRecs.length); i++) {
    const candidate = sortedRecs[i];
    if (!candidate?.mp3Url) continue;
    const ok = await verifyAudioUrl(candidate.mp3Url);
    if (ok) {
      chosen = candidate;
      break;
    }
  }

  if (!chosen) return null;

  const durationMs = await computeExactMp3DurationMs(chosen.mp3Url);
  // Skip broken/tiny clips or excessively long 20m+ tracks to keep radio pacing lively
  if (durationMs < 15000 || durationMs > 600000) return null;

  const xmlSource = chosen.xmlText || chosen.xmlUrl;
  const xmlText = xmlSource ? await fetchText(xmlSource) : null;
  const syncArray = parseSyncXml(xmlText);

  const poetName = poem.category?.poet?.name || fallbackPoetName;
  const verses = poem.verses.map((v, idx) => ({
    order: typeof v.vOrder === 'number' ? v.vOrder - 1 : idx,
    coupletIndex: typeof v.coupletIndex === 'number' ? v.coupletIndex : Math.floor(idx / 2),
    position: typeof v.versePosition === 'number' ? v.versePosition : idx % 2,
    text: String(v.text || '').trim(),
  })).filter((v) => v.text.length > 0);

  if (verses.length === 0) return null;

  return {
    poemId: poem.id,
    recitationId: chosen.id,
    title: poem.title || chosen.audioTitle || 'شعر برگزیده',
    fullTitle: poem.fullTitle || `${poetName} » ${poem.title || ''}`,
    poet: poetName,
    reciter: chosen.audioArtist || 'خوانشگر گنجور',
    ganjoorUrl: poem.fullUrl ? `https://ganjoor.net${poem.fullUrl}` : `https://ganjoor.net/?p=${poem.id}`,
    mp3Url: chosen.mp3Url,
    durationMs,
    recitationOrder:
      typeof chosen.recitationOrder === 'number'
        ? chosen.recitationOrder
        : typeof chosen.audioOrder === 'number'
          ? chosen.audioOrder
          : 0,
    verses,
    syncArray,
  };
}

async function generate() {
  console.log('🎙️  Shabahang Schedule Generator — fetching live verified recitations from api.ganjoor.net...');
  const channels = [];
  const globalSeenPoems = new Set();

  for (const spec of CHANNEL_SPECS) {
    console.log(`\n📻 Building ${spec.frequencyLabel} — ${spec.titleFa} (${spec.poetsFa})`);
    const tracks = [];

    for (const source of spec.sources) {
      const targetCount = Math.min(source.count, TRACKS_PER_CHANNEL);
      const candidates = await fetchCandidatePoemIds(source, targetCount);
      let added = 0;

      for (const poemId of candidates) {
        if (added >= targetCount || tracks.length >= TRACKS_PER_CHANNEL) break;
        if (globalSeenPoems.has(poemId)) continue;

        try {
          const track = await buildTrackFromPoemId(poemId, source.poetName);
          if (track) {
            tracks.push(track);
            globalSeenPoems.add(poemId);
            added += 1;
            console.log(
              `   ✓ [${track.poet}] ${track.title} — ${track.reciter} (${(track.durationMs / 1000).toFixed(1)}s, ${track.syncArray.length} sync pts)`
            );
          }
        } catch (err) {
          console.warn(`   ✗ Skipped poem ${poemId}:`, err.message);
        }
      }
    }

    const totalDurationMs = tracks.reduce((sum, t) => sum + t.durationMs, 0);
    channels.push({
      id: spec.id,
      band: spec.band,
      frequency: spec.frequency,
      frequencyLabel: spec.frequencyLabel,
      titleFa: spec.titleFa,
      titleEn: spec.titleEn,
      poetsFa: spec.poetsFa,
      moodFa: spec.moodFa,
      accent: spec.accent,
      totalAudioDurationMs: totalDurationMs,
      tracks,
    });
  }

  const output = {
    version: 1,
    generatedAtUtc: new Date().toISOString(),
    chimeDurationMs: 2000,
    fadeOutDurationMs: 1500,
    preloadLeadMs: 20000,
    source: 'https://api.ganjoor.net',
    channels,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  const totalTracks = channels.reduce((s, c) => s + c.tracks.length, 0);
  console.log(`\n✅ Wrote ${OUTPUT_PATH} (${channels.length} channels, ${totalTracks} verified Ganjoor tracks)`);
}

generate().catch((err) => {
  console.error('❌ Schedule generation failed:', err);
  process.exit(1);
});

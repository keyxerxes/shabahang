# شباهنگ // SHABAHANG

**Zero-backend, 24/7 time-synced multi-channel Persian poetry live radio** engineered by [`keyxerxes`](https://github.com/keyxerxes).

- **Live Broadcast:** [https://keyxerxes.github.io/shabahang/](https://keyxerxes.github.io/shabahang/)
- **Author:** [`keyxerxes`](https://github.com/keyxerxes)

---

## Architecture Overview

Shabahang creates the experience of a shared, continuous 24/7 live radio network without any backend server or streaming transcode infrastructure. Every listener tuned to the same frequency hears the exact same poem, recitation, and verse at the same millisecond worldwide.

### 1. Anti-Tamper Network Atomic Clock
- On receiver power-on (`POWER / TUNE IN`), Shabahang races two independent UTC time authorities via `Promise.any` with a strict `2.5s` abort budget:
  1. `https://www.cloudflare.com/cdn-cgi/trace` (`ts=` epoch timestamp with RTT midpoint compensation)
  2. `https://timeapi.io/api/Time/current/zone?timeZone=UTC` (ISO UTC timestamp with RTT midpoint compensation)
- The resolved network epoch is locked once against the monotonic `performance.now()` clock. Subsequent timeline evaluation strictly computes `baseNetworkUtcMs + (performance.now() - basePerfNow)` and **never queries `Date.now()`**, ensuring OS/device clock tampering cannot desync the live broadcast.
- If all external time authorities are unreachable, Shabahang degrades gracefully to local UTC with an explicit `LOCAL FALLBACK` status badge.

### 2. Deterministic 8-Channel Timeline (`networkUtcMs % totalChannelDurationMs`)
Each channel cycles seamlessly through its verified Ganjoor recitation playlist, explicitly accounting for a `2,000 ms` synthesized station chime between tracks:

| Frequency | Channel | Lineage |
| :--- | :--- | :--- |
| `FM 88.5` | **خلوت شب** | حافظ، سعدی، عراقی |
| `FM 91.2` | **سماع و شور** | مولوی، عطار |
| `FM 94.8` | **رباعیات و سکوت** | خیام، باباطاهر، ابوسعید ابوالخیر |
| `FM 98.0` | **رزم و حماسه** | شاهنامه فردوسی |
| `FM 101.4` | **نیستان** | مثنوی معنوی |
| `FM 104.0` | **مکتب اصفهان** | صائب تبریزی، بیدل دهلوی |
| `FM 106.7` | **غزل معاصر** | شهریار، سهراب سپهری، اخوان ثالث |
| `SW 14.2` | **گنجیاب** | گزیده آرشیو گنجور |

- **Buffering Delay Compensation:** Inside the `<audio>` `playing` event, Shabahang recalculates the exact network position and seeks to compensate for initial MP3 fetch/decode latency.
- **Seamless Transitions:** Preloads the upcoming track during the final `20s`, applies a smooth `1.5s` fade-out envelope, and triggers a `2s` synthesized Web Audio station chime between poems.

### 3. Ganjoor API & Top-Featured Recitation Lock
The zero-dependency schedule builder (`scripts/update-schedule.mjs`) and daily GitHub Action (`.github/workflows/update-radio.yml`) automate fresh schedules from `https://api.ganjoor.net`:
- **Primary Voice Lock:** Sorts `recitations` ascending by primary Ganjoor order (`recitationOrder` / `audioOrder` index `0`) so the top-featured voice on Ganjoor is always selected.
- **Liveness Verification:** Validates each `mp3Url` via `HTTP HEAD` before inclusion, falling back to index `1` only when unreachable.
- **VBR-Proof Millisecond Duration:** Parses MPEG frame headers and Xing/Info/VBRI VBR metadata directly from the MP3 stream to prevent duration drift.
- **Verse Synchronization:** Extracts `<SyncArray>` verse timestamps from Ganjoor XML sync files into `public/channels.json`.

### 4. Dual-Engine Audio Resilience
- **CORS-Safe Speech Isolation:** Plays Ganjoor MP3 streams through a single reused `<audio>` element **without** `crossOrigin` and **without** attaching it to `AudioContext`, preventing CORS silent-mute issues and audio node leaks. Includes `navigator.mediaSession` lock-screen metadata, `visibilitychange` resync, and `stalled`/`error` auto-recovery.
- **Native Web Audio Ambient Mixer:** Synthesizes 5 zero-asset soundscapes (Rain, Fireplace, Brown Noise, Night Train, Ambient Drone) plus analog static channel-tuning sweeps and a Sleep Timer (`15 / 30 / 45 / 60m` gradual fade-out).
- **Muraqqa Tazhib Export:** Renders any active or bookmarked couplet into a high-resolution, gold-framed Persian illuminated manuscript PNG card via HTML5 Canvas.

---

## Local Development & Schedule Refresh

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Refresh public/channels.json directly from api.ganjoor.net
npm run update-schedule

# Production build for GitHub Pages (base: './')
npm run build
```

---

## GitHub Pages Deployment

The repository ships pre-configured with `vite.config.ts` (`base: './'`), `"build": "vite build"`, and `.github/workflows/deploy.yml`. Enable **Settings -> Pages -> Source: GitHub Actions** and push to `main` or `master` to deploy automatically.

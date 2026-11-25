import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AmbientChannelKey,
  AmbientMixState,
  BookmarkItem,
  BroadcastPlaybackStatus,
  ChannelsData,
  CoupletGroup,
  NetworkClockState,
  SchedulePosition,
} from './types/radio';
import {
  CHIME_DURATION_MS,
  FADE_OUT_MS,
  PRELOAD_LEAD_MS,
  resolveLivePosition,
} from './lib/schedule';
import {
  createLockedClockState,
  getMonotonicNetworkUtcMs,
  syncNetworkAtomicClock,
} from './lib/networkClock';
import { AmbientSynthEngine } from './lib/audioEngine';
import { loadBookmarks, makeBookmarkId, saveBookmarks } from './lib/bookmarks';
import type { MuraqqaCardOptions } from './lib/muraqqaExport';
import { GirihBackdrop } from './components/PersianOrnaments';
import { RadioHeader } from './components/RadioHeader';
import { FrequencyDial } from './components/FrequencyDial';
import { ManuscriptTeleprompter } from './components/ManuscriptTeleprompter';
import { AmbientMixerPanel } from './components/AmbientMixerPanel';
import { BookmarksDrawer } from './components/BookmarksDrawer';
import { MuraqqaExportModal } from './components/MuraqqaExportModal';
import { BrassFooter } from './components/BrassFooter';

const DEFAULT_MIX: AmbientMixState = {
  rain: 0,
  fireplace: 0,
  brownNoise: 0,
  nightTrain: 0,
  drone: 0,
};

export default function App() {
  const [scheduleData, setScheduleData] = useState<ChannelsData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string>('khalvat-e-shab');
  const [isPoweredOn, setIsPoweredOn] = useState<boolean>(false);
  const [playbackStatus, setPlaybackStatus] = useState<BroadcastPlaybackStatus>('standby');

  const [clockState, setClockState] = useState<NetworkClockState>(() =>
    createLockedClockState('standby', Date.now(), performance.now(), 0)
  );
  const [networkUtcMs, setNetworkUtcMs] = useState<number>(() => Date.now());

  const [speechVolume, setSpeechVolume] = useState<number>(0.92);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [ambientMix, setAmbientMix] = useState<AmbientMixState>(DEFAULT_MIX);
  const [isMixerOpen, setIsMixerOpen] = useState<boolean>(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState<boolean>(false);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [muraqqaOptions, setMuraqqaOptions] = useState<MuraqqaCardOptions | null>(null);

  const [sleepDurationMinutes, setSleepDurationMinutes] = useState<number | null>(null);
  const [sleepEndsAtPerfMs, setSleepEndsAtPerfMs] = useState<number | null>(null);
  const [sleepRemainingMs, setSleepRemainingMs] = useState<number | null>(null);

  // Refs for stable zero-leak dual-engine audio orchestration
  // Single reused <audio> element WITHOUT crossOrigin and WITHOUT AudioContext connection
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
  const ambientEngineRef = useRef<AmbientSynthEngine | null>(null);

  const clockStateRef = useRef<NetworkClockState>(clockState);
  const isPoweredOnRef = useRef<boolean>(isPoweredOn);
  const activeChannelRef = useRef<ChannelsData['channels'][number] | null>(null);
  const scheduleMetaRef = useRef({
    chimeMs: CHIME_DURATION_MS,
    fadeMs: FADE_OUT_MS,
    preloadMs: PRELOAD_LEAD_MS,
  });
  const currentTrackUrlRef = useRef<string>('');
  const preloadedTrackUrlRef = useRef<string>('');
  const lastChimeKeyRef = useRef<string>('');
  const speechVolumeRef = useRef<number>(speechVolume);
  const isMutedRef = useRef<boolean>(isMuted);
  const sleepFadeMultiplierRef = useRef<number>(1);
  const recoveryTimerRef = useRef<number | null>(null);
  const recoveryAttemptRef = useRef<number>(0);

  clockStateRef.current = clockState;
  isPoweredOnRef.current = isPoweredOn;
  speechVolumeRef.current = speechVolume;
  isMutedRef.current = isMuted;

  // Load pre-populated Ganjoor schedule JSON using relative path (GitHub Pages safe)
  useEffect(() => {
    let cancelled = false;
    fetch('./channels.json', { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ChannelsData>;
      })
      .then((data) => {
        if (cancelled) return;
        setScheduleData(data);
        scheduleMetaRef.current = {
          chimeMs: data.chimeDurationMs || CHIME_DURATION_MS,
          fadeMs: data.fadeOutDurationMs || FADE_OUT_MS,
          preloadMs: data.preloadLeadMs || PRELOAD_LEAD_MS,
        };
        if (data.channels.length > 0) {
          setActiveChannelId((prev) =>
            data.channels.some((c) => c.id === prev) ? prev : data.channels[0].id
          );
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(`خطا در بارگذاری فهرست شبکه‌ها: ${err.message}`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const channels = scheduleData?.channels ?? [];
  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? channels[0] ?? null,
    [channels, activeChannelId]
  );
  activeChannelRef.current = activeChannel;

  // Instantiate single CORS-safe <audio> element + Web Audio ambient synthesizer once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    // Strictly NO crossOrigin attribute & NEVER connected to AudioContext (CORS-safe)
    audioRef.current = audio;

    const preloader = new Audio();
    preloader.preload = 'auto';
    preloadAudioRef.current = preloader;

    const synth = new AmbientSynthEngine();
    ambientEngineRef.current = synth;

    const syncExactOffsetOnPlaying = () => {
      if (!isPoweredOnRef.current || !activeChannelRef.current) return;
      const nowUtc = getMonotonicNetworkUtcMs(clockStateRef.current);
      const pos = resolveLivePosition(activeChannelRef.current, nowUtc, {
        chimeDurationMs: scheduleMetaRef.current.chimeMs,
        fadeOutMs: scheduleMetaRef.current.fadeMs,
        preloadLeadMs: scheduleMetaRef.current.preloadMs,
      });
      if (!pos || pos.isInChime) return;

      // Buffering delay compensation: seek if audio drifted > 400ms behind live network clock
      const targetSec = pos.trackOffsetMs / 1000;
      if (Number.isFinite(audio.currentTime) && Math.abs(audio.currentTime - targetSec) > 0.4) {
        try {
          if (audio.duration && targetSec < audio.duration - 0.5) {
            audio.currentTime = targetSec;
          } else if (!audio.duration) {
            audio.currentTime = targetSec;
          }
        } catch {
          // Ignore seek errors before metadata completes
        }
      }
      recoveryAttemptRef.current = 0;
      setPlaybackStatus('playing');
    };

    const handleWaiting = () => {
      if (isPoweredOnRef.current) {
        setPlaybackStatus('buffering');
      }
    };

    const scheduleRecovery = () => {
      if (!isPoweredOnRef.current) return;
      setPlaybackStatus('recovering');
      if (recoveryTimerRef.current !== null) {
        window.clearTimeout(recoveryTimerRef.current);
      }
      const delay = Math.min(8000, 1200 * Math.pow(1.6, recoveryAttemptRef.current));
      recoveryAttemptRef.current = Math.min(5, recoveryAttemptRef.current + 1);
      recoveryTimerRef.current = window.setTimeout(() => {
        if (!isPoweredOnRef.current || !activeChannelRef.current) return;
        const nowUtc = getMonotonicNetworkUtcMs(clockStateRef.current);
        const pos = resolveLivePosition(activeChannelRef.current, nowUtc, {
          chimeDurationMs: scheduleMetaRef.current.chimeMs,
          fadeOutMs: scheduleMetaRef.current.fadeMs,
          preloadLeadMs: scheduleMetaRef.current.preloadMs,
        });
        if (pos && !pos.isInChime) {
          audio.src = pos.track.mp3Url;
          currentTrackUrlRef.current = pos.track.mp3Url;
          audio.load();
          void audio.play().catch(() => setPlaybackStatus('blocked'));
        }
      }, delay);
    };

    audio.addEventListener('playing', syncExactOffsetOnPlaying);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('stalled', scheduleRecovery);
    audio.addEventListener('error', scheduleRecovery);

    return () => {
      if (recoveryTimerRef.current !== null) {
        window.clearTimeout(recoveryTimerRef.current);
      }
      audio.removeEventListener('playing', syncExactOffsetOnPlaying);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('stalled', scheduleRecovery);
      audio.removeEventListener('error', scheduleRecovery);
      audio.pause();
      audio.src = '';
      preloader.src = '';
      synth.dispose();
    };
  }, []);

  // Compute live schedule position from current monotonic network UTC clock
  const livePosition: SchedulePosition | null = useMemo(() => {
    if (!activeChannel) return null;
    return resolveLivePosition(activeChannel, networkUtcMs, {
      chimeDurationMs: scheduleMetaRef.current.chimeMs,
      fadeOutMs: scheduleMetaRef.current.fadeMs,
      preloadLeadMs: scheduleMetaRef.current.preloadMs,
    });
  }, [activeChannel, networkUtcMs]);

  const applyBroadcastAudioSync = useCallback(
    (forceResync = false) => {
      const audio = audioRef.current;
      const channel = activeChannelRef.current;
      if (!audio || !channel || !isPoweredOnRef.current) return;

      const nowUtc = getMonotonicNetworkUtcMs(clockStateRef.current);
      const pos = resolveLivePosition(channel, nowUtc, {
        chimeDurationMs: scheduleMetaRef.current.chimeMs,
        fadeOutMs: scheduleMetaRef.current.fadeMs,
        preloadLeadMs: scheduleMetaRef.current.preloadMs,
      });
      if (!pos) return;

      // Preload next track during final 20 seconds
      if (
        pos.shouldPreloadNext &&
        preloadAudioRef.current &&
        preloadedTrackUrlRef.current !== pos.nextTrack.mp3Url
      ) {
        preloadedTrackUrlRef.current = pos.nextTrack.mp3Url;
        preloadAudioRef.current.src = pos.nextTrack.mp3Url;
        preloadAudioRef.current.load();
      }

      // Handle 2-second synthesized station chime gap between tracks
      if (pos.isInChime) {
        if (!audio.paused) {
          audio.pause();
        }
        setPlaybackStatus('chime');
        const chimeKey = `${channel.id}-${pos.trackIndex}-${Math.floor(nowUtc / 4000)}`;
        if (lastChimeKeyRef.current !== chimeKey) {
          lastChimeKeyRef.current = chimeKey;
          ambientEngineRef.current?.playStationChime();
        }
        return;
      }

      // Compute smooth speech volume with 1.5s track fade-out & sleep timer fade-out
      const baseVol = isMutedRef.current ? 0 : speechVolumeRef.current;
      const targetVolume = Math.max(
        0,
        Math.min(1, baseVol * pos.fadeMultiplier * sleepFadeMultiplierRef.current)
      );
      audio.volume = targetVolume;

      const targetSec = pos.trackOffsetMs / 1000;
      const needsNewTrack = currentTrackUrlRef.current !== pos.track.mp3Url;

      if (needsNewTrack || forceResync) {
        currentTrackUrlRef.current = pos.track.mp3Url;
        if (needsNewTrack) {
          audio.src = pos.track.mp3Url;
          audio.load();
        }

        const seekAndPlay = () => {
          try {
            if (!audio.duration || targetSec < audio.duration - 0.5) {
              audio.currentTime = targetSec;
            }
          } catch {
            // Will seek again inside `playing` event once buffered
          }
          void audio.play().catch(() => {
            setPlaybackStatus('blocked');
          });
        };

        if (audio.readyState >= 1) {
          seekAndPlay();
        } else {
          setPlaybackStatus('buffering');
          const onMeta = () => {
            audio.removeEventListener('loadedmetadata', onMeta);
            seekAndPlay();
          };
          audio.addEventListener('loadedmetadata', onMeta, { once: true });
          void audio.play().catch(() => {
            setPlaybackStatus('blocked');
          });
        }
      } else if (audio.paused && playbackStatus !== 'blocked') {
        void audio.play().catch(() => {
          setPlaybackStatus('blocked');
        });
      }
    },
    [playbackStatus]
  );

  // Power ON: race network time authorities, lock monotonic clock, start broadcast
  const handlePowerOn = useCallback(async () => {
    ambientEngineRef.current?.ensureInitialized();
    setIsPoweredOn(true);
    isPoweredOnRef.current = true;
    setPlaybackStatus('tuning');
    setClockState((prev) => ({ ...prev, source: 'syncing' }));

    const lockedClock = await syncNetworkAtomicClock(2500);
    setClockState(lockedClock);
    clockStateRef.current = lockedClock;
    setNetworkUtcMs(getMonotonicNetworkUtcMs(lockedClock));

    if (isPoweredOnRef.current) {
      applyBroadcastAudioSync(true);
    }
  }, [applyBroadcastAudioSync]);

  const handlePowerOff = useCallback(() => {
    setIsPoweredOn(false);
    isPoweredOnRef.current = false;
    setPlaybackStatus('standby');
    setSleepEndsAtPerfMs(null);
    setSleepDurationMinutes(null);
    setSleepRemainingMs(null);
    sleepFadeMultiplierRef.current = 1;

    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    ambientEngineRef.current?.setSleepFadeMultiplier(1);
    ambientEngineRef.current?.suspend();
  }, []);

  const handleTogglePower = useCallback(() => {
    if (isPoweredOnRef.current) {
      handlePowerOff();
    } else {
      void handlePowerOn();
    }
  }, [handlePowerOff, handlePowerOn]);

  // Support ?autostart=1 for automated inspection & deep links
  useEffect(() => {
    if (!scheduleData) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !isPoweredOnRef.current) {
      void handlePowerOn();
    }
  }, [scheduleData, handlePowerOn]);

  // 250ms monotonic clock tick driving live teleprompter, fade-outs, transitions & sleep timer
  useEffect(() => {
    const tick = window.setInterval(() => {
      const nowPerf = performance.now();
      const nowUtc = getMonotonicNetworkUtcMs(clockStateRef.current, nowPerf);
      setNetworkUtcMs(nowUtc);

      if (sleepEndsAtPerfMs !== null) {
        const rem = Math.max(0, sleepEndsAtPerfMs - nowPerf);
        setSleepRemainingMs(rem);
        // Gradual fade-out over the final 30 seconds of the sleep timer
        const fadeWindowMs = 30000;
        const mult = rem < fadeWindowMs ? rem / fadeWindowMs : 1;
        sleepFadeMultiplierRef.current = mult;
        ambientEngineRef.current?.setSleepFadeMultiplier(mult);

        if (rem <= 0) {
          handlePowerOff();
          return;
        }
      }

      if (isPoweredOnRef.current) {
        applyBroadcastAudioSync(false);
      }
    }, 250);

    return () => window.clearInterval(tick);
  }, [applyBroadcastAudioSync, sleepEndsAtPerfMs, handlePowerOff]);

  // Resync cleanly when returning from background tab (visibilitychange)
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isPoweredOnRef.current) {
        applyBroadcastAudioSync(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [applyBroadcastAudioSync]);

  // Update mobile lock-screen MediaSession metadata & controls
  useEffect(() => {
    if (!('mediaSession' in navigator) || !activeChannel || !livePosition) return;
    const track = livePosition.track;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${track.title} — ${track.poet}`,
        artist: `${track.reciter} · ${activeChannel.titleFa}`,
        album: `شباهنگ // SHABAHANG (${activeChannel.frequencyLabel})`,
      });
      navigator.mediaSession.playbackState = isPoweredOn ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => {
        if (!isPoweredOnRef.current) void handlePowerOn();
        else applyBroadcastAudioSync(true);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        handlePowerOff();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        handlePowerOff();
      });
    } catch {
      // Ignore browsers with partial MediaSession support
    }
  }, [activeChannel, livePosition?.track.poemId, isPoweredOn, handlePowerOn, handlePowerOff, applyBroadcastAudioSync]);

  // Channel switching with analog static sweep
  const handleSelectChannel = useCallback(
    (channelId: string) => {
      if (channelId === activeChannelId) return;
      setActiveChannelId(channelId);
      currentTrackUrlRef.current = '';
      preloadedTrackUrlRef.current = '';

      if (isPoweredOnRef.current) {
        ambientEngineRef.current?.playAnalogStaticSweep();
        setPlaybackStatus('tuning');
        window.setTimeout(() => {
          if (isPoweredOnRef.current) {
            applyBroadcastAudioSync(true);
          }
        }, 220);
      }
    },
    [activeChannelId, applyBroadcastAudioSync]
  );

  // Ambient mixer updates
  const handleAmbientLevelChange = useCallback((key: AmbientChannelKey, value: number) => {
    setAmbientMix((prev) => {
      const next = { ...prev, [key]: value };
      ambientEngineRef.current?.applyMix(next);
      return next;
    });
  }, []);

  const handleResetAmbientMix = useCallback(() => {
    setAmbientMix(DEFAULT_MIX);
    ambientEngineRef.current?.applyMix(DEFAULT_MIX);
  }, []);

  const handleSelectSleepTimer = useCallback((minutes: number | null) => {
    if (minutes === null) {
      setSleepDurationMinutes(null);
      setSleepEndsAtPerfMs(null);
      setSleepRemainingMs(null);
      sleepFadeMultiplierRef.current = 1;
      ambientEngineRef.current?.setSleepFadeMultiplier(1);
    } else {
      const durationMs = minutes * 60 * 1000;
      setSleepDurationMinutes(minutes);
      setSleepEndsAtPerfMs(performance.now() + durationMs);
      setSleepRemainingMs(durationMs);
      sleepFadeMultiplierRef.current = 1;
    }
  }, []);

  // Bookmarking (localStorage persisted)
  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const handleToggleBookmark = useCallback(
    (couplet: CoupletGroup) => {
      if (!activeChannel || !livePosition) return;
      const track = livePosition.track;
      const id = makeBookmarkId(track.poemId, couplet.first.text);
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.id === id);
        const next = exists
          ? prev.filter((b) => b.id !== id)
          : [
              {
                id,
                poemId: track.poemId,
                poet: track.poet,
                title: track.title,
                channelTitleFa: activeChannel.titleFa,
                frequencyLabel: activeChannel.frequencyLabel,
                ganjoorUrl: track.ganjoorUrl,
                firstLine: couplet.first.text,
                secondLine: couplet.second?.text ?? '',
                savedAtIso: new Date().toISOString(),
              },
              ...prev,
            ];
        saveBookmarks(next);
        return next;
      });
    },
    [activeChannel, livePosition]
  );

  const handleRemoveBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleOpenMuraqqaExport = useCallback(
    (couplet: CoupletGroup) => {
      if (!activeChannel || !livePosition) return;
      const track = livePosition.track;
      setMuraqqaOptions({
        firstLine: couplet.first.text,
        secondLine: couplet.second?.text ?? '',
        poet: track.poet,
        poemTitle: track.title,
        channelTitleFa: activeChannel.titleFa,
        frequencyLabel: activeChannel.frequencyLabel,
        reciter: track.reciter,
      });
    },
    [activeChannel, livePosition]
  );

  const handleExportBookmark = useCallback((item: BookmarkItem) => {
    setMuraqqaOptions({
      firstLine: item.firstLine,
      secondLine: item.secondLine,
      poet: item.poet,
      poemTitle: item.title,
      channelTitleFa: item.channelTitleFa,
      frequencyLabel: item.frequencyLabel,
    });
  }, []);

  const handleSpeechVolumeChange = useCallback((val: number) => {
    setSpeechVolume(val);
    if (val > 0 && isMutedRef.current) {
      setIsMuted(false);
    }
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, val * sleepFadeMultiplierRef.current));
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.volume = next
          ? 0
          : Math.max(0, Math.min(1, speechVolumeRef.current * sleepFadeMultiplierRef.current));
      }
      return next;
    });
  }, []);

  return (
    <div
      data-testid="shabahang-app"
      data-power={isPoweredOn ? 'on' : 'off'}
      className="relative flex min-h-screen flex-col text-[#f5ecd7]"
    >
      <GirihBackdrop />

      <RadioHeader
        isPoweredOn={isPoweredOn}
        playbackStatus={playbackStatus}
        clockState={clockState}
        networkUtcMs={networkUtcMs}
        bookmarkCount={bookmarks.length}
        isMixerOpen={isMixerOpen}
        isBookmarksOpen={isBookmarksOpen}
        sleepRemainingMs={sleepRemainingMs}
        onTogglePower={handleTogglePower}
        onToggleMixer={() => setIsMixerOpen((o) => !o)}
        onToggleBookmarks={() => setIsBookmarksOpen((o) => !o)}
      />

      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 pt-4 sm:px-6 lg:px-8">
        {loadError && (
          <div
            role="alert"
            className="rounded-sm border border-[#9f1239] bg-[#9f1239]/25 px-4 py-3 text-sm text-[#fde4ec]"
          >
            {loadError}
          </div>
        )}

        {!scheduleData && !loadError && (
          <div className="tazhib-frame flex min-h-[340px] flex-col items-center justify-center rounded-sm p-8 text-center">
            <p className="font-poetry text-2xl font-bold text-[#f3d266]">
              در حال دریافت جدول پخش زنده شباهنگ...
            </p>
            <p className="font-telemetry mt-2 text-xs text-[#cbbd9c]/80">
              LOADING 8 SYNCHRONIZED GANJOOR BANDS
            </p>
          </div>
        )}

        {/* Engraved 8-Band Katibeh Frequency Dial */}
        {channels.length > 0 && (
          <FrequencyDial
            channels={channels}
            activeChannelId={activeChannel?.id ?? ''}
            isPoweredOn={isPoweredOn}
            onSelectChannel={handleSelectChannel}
          />
        )}

        {/* Expandable Native Web Audio Ambient Soundscape Mixer & Sleep Timer */}
        {isMixerOpen && (
          <AmbientMixerPanel
            mix={ambientMix}
            sleepRemainingMs={sleepRemainingMs}
            sleepDurationMinutes={sleepDurationMinutes}
            onChangeLevel={handleAmbientLevelChange}
            onResetMix={handleResetAmbientMix}
            onSelectSleepTimer={handleSelectSleepTimer}
            onClose={() => setIsMixerOpen(false)}
          />
        )}

        {/* Illuminated Manuscript (Muraqqa) Live Teleprompter Stage */}
        {activeChannel && (
          <ManuscriptTeleprompter
            channel={activeChannel}
            position={livePosition}
            isPoweredOn={isPoweredOn}
            playbackStatus={playbackStatus}
            speechVolume={speechVolume}
            isMuted={isMuted}
            bookmarkedIds={bookmarkedIds}
            onPowerOn={() => void handlePowerOn()}
            onSpeechVolumeChange={handleSpeechVolumeChange}
            onToggleMute={handleToggleMute}
            onResyncAudio={() => applyBroadcastAudioSync(true)}
            onToggleBookmark={handleToggleBookmark}
            onOpenMuraqqaExport={handleOpenMuraqqaExport}
          />
        )}
      </main>

      <BrassFooter />

      <BookmarksDrawer
        isOpen={isBookmarksOpen}
        bookmarks={bookmarks}
        onClose={() => setIsBookmarksOpen(false)}
        onRemoveBookmark={handleRemoveBookmark}
        onExportBookmark={handleExportBookmark}
      />

      <MuraqqaExportModal
        options={muraqqaOptions}
        onClose={() => setMuraqqaOptions(null)}
      />
    </div>
  );
}

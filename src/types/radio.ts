export interface PoemVerse {
  order: number;
  coupletIndex: number;
  position: number; // 0 = right hemistich (mesra 1), 1 = left hemistich (mesra 2)
  text: string;
}

export interface SyncPoint {
  verseOrder: number;
  audioMilliseconds: number;
}

export interface PoemTrack {
  poemId: number;
  recitationId: number;
  title: string;
  fullTitle: string;
  poet: string;
  reciter: string;
  ganjoorUrl: string;
  mp3Url: string;
  durationMs: number;
  recitationOrder: number;
  verses: PoemVerse[];
  syncArray: SyncPoint[];
}

export interface RadioChannel {
  id: string;
  band: 'FM' | 'SW';
  frequency: string;
  frequencyLabel: string;
  titleFa: string;
  titleEn: string;
  poetsFa: string;
  moodFa: string;
  accent: string;
  totalAudioDurationMs: number;
  tracks: PoemTrack[];
}

export interface ChannelsData {
  version: number;
  generatedAtUtc: string;
  chimeDurationMs: number;
  fadeOutDurationMs: number;
  preloadLeadMs: number;
  source: string;
  channels: RadioChannel[];
}

export interface CoupletGroup {
  coupletIndex: number;
  first: PoemVerse;
  second: PoemVerse | null;
  verseOrders: number[];
}

export interface SchedulePosition {
  channelId: string;
  totalChannelDurationMs: number;
  cyclePositionMs: number;
  trackIndex: number;
  track: PoemTrack;
  nextTrack: PoemTrack;
  isInChime: boolean;
  trackOffsetMs: number;
  remainingInTrackMs: number;
  chimeOffsetMs: number;
  progressRatio: number;
  shouldPreloadNext: boolean;
  fadeMultiplier: number;
}

export type ClockSource = 'standby' | 'syncing' | 'cloudflare' | 'timeapi' | 'local-fallback';

export interface NetworkClockState {
  source: ClockSource;
  baseNetworkUtcMs: number;
  basePerfNowMs: number;
  rttMs: number;
  syncedAtPerfMs: number;
  driftFromOsMs: number;
}

export type AmbientChannelKey = 'rain' | 'fireplace' | 'brownNoise' | 'nightTrain' | 'drone';

export type AmbientMixState = Record<AmbientChannelKey, number>;

export interface BookmarkItem {
  id: string;
  poemId: number;
  poet: string;
  title: string;
  channelTitleFa: string;
  frequencyLabel: string;
  ganjoorUrl: string;
  firstLine: string;
  secondLine: string;
  savedAtIso: string;
}

export type BroadcastPlaybackStatus =
  | 'standby'
  | 'tuning'
  | 'playing'
  | 'chime'
  | 'buffering'
  | 'recovering'
  | 'blocked';

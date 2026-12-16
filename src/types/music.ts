export type PlayerView = 'discover' | 'liked';
export type RepeatMode = 'off' | 'all' | 'one';
export type AmbientLayerId = 'rain' | 'vinyl' | 'wind' | 'warmth';

export const PLAYER_BOUNDS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  TITLE_MAX: 140,
  ARTIST_MAX: 100,
  GENRE_MAX: 60,
} as const;

export interface OnlineTrack {
  id: string;
  title: string;
  artist: string;
  genre: string;
  mood?: string;
  durationSec: number;
  artworkUrl: string;
  streamUrl: string;
  playCount?: number;
}

export const AMBIENT_LAYERS: { id: AmbientLayerId; label: string }[] = [
  { id: 'rain', label: 'Soft Rain' },
  { id: 'vinyl', label: 'Vinyl Crackle' },
  { id: 'wind', label: 'Gentle Wind' },
  { id: 'warmth', label: 'Warm Lo-Fi Pad' },
];

export const DISCOVER_CATEGORIES = [
  { id: 'lofi', label: 'Lo-Fi Beats' },
  { id: 'chill', label: 'Chillhop' },
  { id: 'ambient', label: 'Ambient' },
  { id: 'jazz', label: 'Lo-Fi Jazz' },
  { id: 'sleep', label: 'Sleep & Study' },
  { id: 'acoustic', label: 'Soft Acoustic' },
] as const;

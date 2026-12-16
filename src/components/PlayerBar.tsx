import { type ChangeEvent } from 'react';
import {
  Heart,
  ListOrdered,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { OnlineTrack, RepeatMode } from '../types/music';
import { CoverArt } from './CoverArt';

interface PlayerBarProps {
  track: OnlineTrack | null;
  isPlaying: boolean;
  isBuffering: boolean;
  isLiked: boolean;
  isShuffled: boolean;
  repeatMode: RepeatMode;
  currentTime: number;
  duration: number;
  volume: number;
  queueOpen: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleLike: () => void;
  onSeek: (timeSec: number) => void;
  onChangeVolume: (vol: number) => void;
  onToggleQueue: () => void;
}

export function PlayerBar({
  track,
  isPlaying,
  isBuffering,
  isLiked,
  isShuffled,
  repeatMode,
  currentTime,
  duration,
  volume,
  queueOpen,
  onTogglePlay,
  onPrev,
  onNext,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLike,
  onSeek,
  onChangeVolume,
  onToggleQueue,
}: PlayerBarProps) {
  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const totalDur = duration > 0 ? duration : track?.durationSec || 0;

  const handleSeekInput = (e: ChangeEvent<HTMLInputElement>) => {
    onSeek(Number(e.target.value));
  };

  return (
    <footer className="bg-white border-t border-[#E2E5E9] px-4 sm:px-6 h-[80px] flex items-center justify-between gap-4 shrink-0">
      {/* Left: Now Playing Track + Save to Liked Songs */}
      <div className="flex items-center gap-3 min-w-0 w-1/3 max-w-xs">
        {track ? (
          <>
            <CoverArt src={track.artworkUrl} alt={track.title} sizeClass="w-11 h-11" />
            <div className="min-w-0 flex-1 hidden sm:block">
              <div className="text-xs font-semibold text-[#111827] truncate">{track.title}</div>
              <div className="text-[11px] text-[#525866] truncate">{track.artist}</div>
            </div>
            <button
              type="button"
              onClick={onToggleLike}
              aria-label={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
              title={isLiked ? 'Saved in Liked Songs' : 'Save to Liked Songs'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors shrink-0 ${
                isLiked
                  ? 'border-blue-200 bg-blue-50 text-[#2563EB]'
                  : 'border-[#E2E5E9] bg-white text-[#525866] hover:text-[#111827] hover:bg-[#F8F9FA]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
              <span className="hidden xl:inline">{isLiked ? 'Liked' : 'Like'}</span>
            </button>
          </>
        ) : (
          <div className="text-xs text-[#525866] truncate">Select any song to start playing</div>
        )}
      </div>

      {/* Center: Playback Controls & Progress */}
      <div className="flex-1 max-w-xl flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={!track}
            onClick={onToggleShuffle}
            aria-label="Toggle shuffle"
            className={`p-1.5 rounded-md transition-colors disabled:opacity-40 ${
              isShuffled ? 'text-[#2563EB]' : 'text-[#525866] hover:text-[#111827]'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={!track}
            onClick={onPrev}
            aria-label="Previous track"
            className="p-1.5 text-[#111827] hover:text-[#2563EB] disabled:opacity-40 transition-colors"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            disabled={!track || isBuffering}
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-9 h-9 rounded-full bg-[#111827] hover:bg-[#2563EB] disabled:bg-[#E2E5E9] disabled:text-[#9CA3AF] text-white flex items-center justify-center transition-colors shrink-0"
          >
            {isBuffering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            disabled={!track}
            onClick={onNext}
            aria-label="Next track"
            className="p-1.5 text-[#111827] hover:text-[#2563EB] disabled:opacity-40 transition-colors"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            disabled={!track}
            onClick={onCycleRepeat}
            aria-label={`Repeat mode: ${repeatMode}`}
            title={`Repeat: ${repeatMode}`}
            className={`p-1.5 rounded-md transition-colors disabled:opacity-40 ${
              repeatMode !== 'off' ? 'text-[#2563EB]' : 'text-[#525866] hover:text-[#111827]'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-4 h-4" />
            ) : (
              <Repeat className="w-4 h-4" />
            )}
          </button>
        </div>

        <div className="w-full flex items-center gap-2.5">
          <span className="font-mono-tabular text-[11px] text-[#525866] w-9 text-right shrink-0">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            aria-label="Seek track position"
            disabled={!track || totalDur <= 0}
            min={0}
            max={totalDur || 100}
            step={0.5}
            value={Math.min(currentTime, totalDur || 0)}
            onChange={handleSeekInput}
            className="daw-slider flex-1"
          />
          <span className="font-mono-tabular text-[11px] text-[#525866] w-9 shrink-0">
            {formatTime(totalDur)}
          </span>
        </div>
      </div>

      {/* Right: Queue & Volume */}
      <div className="flex items-center justify-end gap-3 w-1/4 max-w-[180px] shrink-0">
        <button
          type="button"
          onClick={onToggleQueue}
          aria-label="Toggle Up Next queue"
          className={`p-2 rounded-lg border transition-colors ${
            queueOpen
              ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
              : 'border-transparent text-[#525866] hover:text-[#111827]'
          }`}
        >
          <ListOrdered className="w-4 h-4" />
        </button>

        <div className="hidden md:flex items-center gap-2 w-24">
          <Volume2 className="w-4 h-4 text-[#525866] shrink-0" />
          <input
            type="range"
            aria-label="Volume"
            min={0}
            max={1}
            step={0.02}
            value={volume}
            onChange={(e) => onChangeVolume(Number(e.target.value))}
            className="daw-slider w-full"
          />
        </div>
      </div>
    </footer>
  );
}

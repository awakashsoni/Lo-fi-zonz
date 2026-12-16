import { useState, type FormEvent } from 'react';
import {
  Heart,
  Loader2,
  Pause,
  Play,
  Search,
  Shuffle,
  SlidersHorizontal,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AMBIENT_LAYERS,
  AmbientLayerId,
  DISCOVER_CATEGORIES,
  OnlineTrack,
} from '../types/music';
import { CoverArt } from './CoverArt';

interface DiscoverViewProps {
  tracks: OnlineTrack[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  activeCategory: string;
  searchQuery: string;
  isSearchMode: boolean;
  currentTrackId: string | null;
  isPlaying: boolean;
  isBufferingId: string | null;
  likedIds: Set<string>;
  ambientLevels: Record<AmbientLayerId, number>;
  onChangeAmbientLevel: (id: AmbientLayerId, value: number) => void;
  onMuteAmbient: () => void;
  onSelectCategory: (catId: string) => void;
  onSearchSubmit: (query: string) => void;
  onClearSearch: () => void;
  onLoadMore: () => void;
  onPlayTrack: (track: OnlineTrack, queue: OnlineTrack[]) => void;
  onShufflePlayAll: (queue: OnlineTrack[]) => void;
  onToggleLike: (track: OnlineTrack) => void;
}

export function DiscoverView({
  tracks,
  loading,
  loadingMore,
  hasMore,
  error,
  activeCategory,
  searchQuery,
  isSearchMode,
  currentTrackId,
  isPlaying,
  isBufferingId,
  likedIds,
  ambientLevels,
  onChangeAmbientLevel,
  onMuteAmbient,
  onSelectCategory,
  onSearchSubmit,
  onClearSearch,
  onLoadMore,
  onPlayTrack,
  onShufflePlayAll,
  onToggleLike,
}: DiscoverViewProps) {
  const [inputVal, setInputVal] = useState(searchQuery);
  const [mobileMixerOpen, setMobileMixerOpen] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (inputVal.trim()) {
      onSearchSubmit(inputVal.trim());
    }
  };

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  const anyAmbientActive = Object.values(ambientLevels).some((v) => v > 0);

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      {/* Header + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827]">
            {isSearchMode ? `Results for "${searchQuery}"` : 'Lo-Fi & Relaxing Music'}
          </h1>
          <p className="text-sm text-[#525866] mt-0.5">
            Minimalist lo-fi beats, chillhop, soft piano, and calm ambient streams.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full md:w-80">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#525866] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Search lo-fi or chill music..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-[#E2E5E9] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2563EB]"
            />
            {(inputVal || isSearchMode) && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setInputVal('');
                  onClearSearch();
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#525866] hover:text-[#111827]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </form>
      </div>

      {/* Category Filter Tabs + Mobile Mixer Toggle + Shuffle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F1F3F5] border border-[#E2E5E9] rounded-lg overflow-x-auto">
          {DISCOVER_CATEGORIES.map((cat) => {
            const active = !isSearchMode && activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setInputVal('');
                  onSelectCategory(cat.id);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#525866] hover:text-[#111827]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setMobileMixerOpen((prev) => !prev)}
            className={`lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              mobileMixerOpen || anyAmbientActive
                ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                : 'border-[#E2E5E9] bg-white text-[#111827]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Mixer
          </button>

          {tracks.length > 0 && (
            <>
              <span className="font-mono-tabular text-xs text-[#525866]">
                {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
              </span>
              <button
                type="button"
                onClick={() => onShufflePlayAll(tracks)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E5E9] hover:bg-[#F8F9FA] rounded-lg transition-colors whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5 text-[#2563EB]" />
                Shuffle Play
              </button>
            </>
          )}
        </div>
      </div>

      {/* Compact Ambient Mixer on Mobile/Tablet */}
      {mobileMixerOpen && (
        <div className="lg:hidden bg-white border border-[#E2E5E9] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#111827]">Lo-Fi Ambient Mixer</span>
            {anyAmbientActive && (
              <button
                type="button"
                onClick={onMuteAmbient}
                className="inline-flex items-center gap-1 text-xs text-[#525866] hover:text-[#111827]"
              >
                <VolumeX className="w-3.5 h-3.5" />
                Mute All
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {AMBIENT_LAYERS.map((layer) => {
              const val = ambientLevels[layer.id];
              return (
                <div key={layer.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={val > 0 ? 'font-medium text-[#2563EB]' : 'text-[#525866]'}>
                      {layer.label}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[#525866]">
                      {Math.round(val * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={`${layer.label} volume`}
                    min={0}
                    max={1}
                    step={0.02}
                    value={val}
                    onChange={(e) => onChangeAmbientLevel(layer.id, Number(e.target.value))}
                    className="daw-slider w-full"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Track List */}
      {loading ? (
        <div className="bg-white border border-[#E2E5E9] rounded-xl divide-y divide-[#E2E5E9]">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="p-3.5 flex items-center justify-between gap-4 animate-pulse">
              <div className="flex items-center gap-3.5 flex-1">
                <div className="w-10 h-10 rounded-lg bg-[#F1F3F5]" />
                <div className="space-y-2 flex-1 max-w-sm">
                  <div className="h-3.5 bg-[#F1F3F5] rounded w-2/3" />
                  <div className="h-3 bg-[#F1F3F5] rounded w-1/3" />
                </div>
              </div>
              <div className="h-4 w-12 bg-[#F1F3F5] rounded" />
            </div>
          ))}
        </div>
      ) : tracks.length === 0 ? (
        <div className="bg-white border border-[#E2E5E9] rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#111827]">No lo-fi tracks found.</p>
          <p className="text-xs text-[#525866]">
            Try searching for another relaxing mood or pick a lo-fi tab above.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E5E9] rounded-xl divide-y divide-[#E2E5E9]">
          {tracks.map((track, idx) => {
            const isCurrent = currentTrackId === track.id;
            const isThisPlaying = isCurrent && isPlaying;
            const isBuffering = isBufferingId === track.id;
            const liked = likedIds.has(track.id);

            return (
              <div
                key={track.id}
                className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                  isCurrent ? 'bg-blue-50/40' : 'hover:bg-[#F8F9FA]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="font-mono-tabular text-xs text-[#9CA3AF] w-5 text-right hidden sm:inline shrink-0">
                    {idx + 1}
                  </span>

                  <button
                    type="button"
                    aria-label={isThisPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                    onClick={() => onPlayTrack(track, tracks)}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isCurrent
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F1F3F5] hover:bg-[#E2E5E9] text-[#111827]'
                    }`}
                  >
                    {isBuffering ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isThisPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5" />
                    )}
                  </button>

                  <CoverArt src={track.artworkUrl} alt={track.title} />

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onPlayTrack(track, tracks)}
                      className={`text-sm font-semibold text-left truncate block max-w-full ${
                        isCurrent ? 'text-[#2563EB]' : 'text-[#111827]'
                      }`}
                    >
                      {track.title}
                    </button>
                    <div className="text-xs text-[#525866] flex items-center gap-1.5 truncate">
                      <span className="truncate">{track.artist}</span>
                      {track.genre && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">{track.genre}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-tabular text-xs text-[#525866] hidden sm:inline mr-2">
                    {formatDuration(track.durationSec)}
                  </span>

                  <button
                    type="button"
                    aria-label={liked ? `Remove ${track.title} from Liked Songs` : `Like ${track.title}`}
                    onClick={() => onToggleLike(track)}
                    className={`p-2 rounded-lg border transition-colors ${
                      liked
                        ? 'border-blue-200 bg-blue-50 text-[#2563EB]'
                        : 'border-transparent hover:border-[#E2E5E9] text-[#525866] hover:text-[#111827]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && tracks.length > 0 && hasMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={loadingMore}
            onClick={onLoadMore}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#111827] bg-white border border-[#E2E5E9] hover:bg-[#F8F9FA] disabled:opacity-50 rounded-lg transition-colors"
          >
            {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />}
            {loadingMore ? 'Loading more songs...' : 'Load More Songs'}
          </button>
        </div>
      )}
    </div>
  );
}

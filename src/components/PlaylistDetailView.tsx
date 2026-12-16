import { Heart, Loader2, Pause, Play, Shuffle } from 'lucide-react';
import { OnlineTrack } from '../types/music';
import { CoverArt } from './CoverArt';

interface LikedSongsViewProps {
  tracks: OnlineTrack[];
  isSignedIn: boolean;
  currentTrackId: string | null;
  isPlaying: boolean;
  isBufferingId: string | null;
  onPlayTrack: (track: OnlineTrack, queue: OnlineTrack[]) => void;
  onShufflePlayAll: (queue: OnlineTrack[]) => void;
  onRemoveTrack: (track: OnlineTrack) => void;
  onRequireSignIn: () => void;
  onGoToDiscover: () => void;
}

export function PlaylistDetailView({
  tracks,
  isSignedIn,
  currentTrackId,
  isPlaying,
  isBufferingId,
  onPlayTrack,
  onShufflePlayAll,
  onRemoveTrack,
  onRequireSignIn,
  onGoToDiscover,
}: LikedSongsViewProps) {
  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  if (!isSignedIn && tracks.length === 0) {
    return (
      <div className="max-w-3xl mx-auto w-full bg-white border border-[#E2E5E9] rounded-xl p-10 text-center space-y-4">
        <h1 className="font-display text-xl font-bold text-[#111827]">Liked Songs</h1>
        <p className="text-sm text-[#525866] max-w-md mx-auto">
          Sign in with Google to save your favorite lo-fi tracks across sessions, or tap the heart icon on any song to save for this session.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRequireSignIn}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={onGoToDiscover}
            className="px-4 py-2.5 text-sm font-medium text-[#111827] bg-[#F1F3F5] hover:bg-[#E2E5E9] rounded-lg transition-colors"
          >
            Browse Lo-Fi Music
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827]">
            Liked Songs
          </h1>
          <p className="text-sm text-[#525866] mt-1">
            Relaxing tracks you favorited on Lo-fi_zonz ·{' '}
            <span className="font-mono-tabular">{tracks.length} tracks</span>
          </p>
        </div>

        {tracks.length > 0 && (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onPlayTrack(tracks[0], tracks)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              Play All
            </button>
            <button
              type="button"
              onClick={() => onShufflePlayAll(tracks)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E5E9] hover:bg-[#F8F9FA] rounded-lg transition-colors whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Shuffle
            </button>
          </div>
        )}
      </div>

      {tracks.length === 0 ? (
        <div className="bg-white border border-[#E2E5E9] rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#111827]">No liked songs yet.</p>
          <p className="text-xs text-[#525866]">
            Tap the heart icon on any lo-fi track or inside the bottom player bar to save it here.
          </p>
          <button
            type="button"
            onClick={onGoToDiscover}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors"
          >
            Browse Lo-Fi Music
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E5E9] rounded-xl divide-y divide-[#E2E5E9]">
          {tracks.map((track, idx) => {
            const isCurrent = currentTrackId === track.id;
            const isThisPlaying = isCurrent && isPlaying;
            const isBuffering = isBufferingId === track.id;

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
                    <div className={`text-sm font-semibold truncate ${isCurrent ? 'text-[#2563EB]' : 'text-[#111827]'}`}>
                      {track.title}
                    </div>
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

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-tabular text-xs text-[#525866] hidden sm:inline">
                    {formatDuration(track.durationSec)}
                  </span>

                  <button
                    type="button"
                    aria-label={`Remove ${track.title} from Liked Songs`}
                    onClick={() => onRemoveTrack(track)}
                    className="p-2 rounded-lg text-[#2563EB] hover:text-red-600 transition-colors"
                  >
                    <Heart className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser, syncUserProfile } from './lib/firebase';
import { ambientMixer } from './lib/ambientMixer';
import {
  subscribeLikedTracks,
  toggleLikedTrackInCloud,
} from './services/libraryService';
import {
  AmbientLayerId,
  OnlineTrack,
  PlayerView,
  RepeatMode,
} from './types/music';
import { TopBar } from './components/TopBar';
import { PlayerSidebar } from './components/PlayerSidebar';
import { DiscoverView } from './components/DiscoverView';
import { PlaylistDetailView } from './components/PlaylistDetailView';
import { PlayerBar } from './components/PlayerBar';
import { QueueDrawer } from './components/QueueDrawer';

const MOBILE_TABS: { id: PlayerView; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'liked', label: 'Liked Songs' },
];

const INITIAL_AMBIENT_LEVELS: Record<AmbientLayerId, number> = {
  rain: 0,
  vinyl: 0,
  wind: 0,
  warmth: 0,
};

export default function App() {
  const [activeView, setActiveView] = useState<PlayerView>('discover');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Lo-Fi & Relaxing Music Catalog State
  const [discoverTracks, setDiscoverTracks] = useState<OnlineTrack[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(true);
  const [discoverLoadingMore, setDiscoverLoadingMore] = useState(false);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [discoverHasMore, setDiscoverHasMore] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState('lofi');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchMode, setIsSearchMode] = useState(false);

  // Liked Songs State
  const [likedTracks, setLikedTracks] = useState<OnlineTrack[]>([]);

  // Minimalist Lo-Fi Ambient Mixer State
  const [ambientLevels, setAmbientLevels] = useState<Record<AmbientLayerId, number>>(INITIAL_AMBIENT_LEVELS);

  // Audio Player & Queue State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<OnlineTrack[]>([]);
  const [currentTrack, setCurrentTrack] = useState<OnlineTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBufferingId, setIsBufferingId] = useState<string | null>(null);
  const [isShuffled, setIsShuffled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [queueOpen, setQueueOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const likedIds = useMemo(() => new Set(likedTracks.map((t) => t.id)), [likedTracks]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setProfileReady(false);
        try {
          await syncUserProfile(nextUser);
          setProfileReady(true);
        } catch (err) {
          console.error('Profile sync error:', err);
        }
      } else {
        setProfileReady(false);
        setLikedTracks([]);
      }
    });
    return unsub;
  }, []);

  // Firestore Liked Songs subscription (gated on profileReady so parent /users/{uid} exists)
  useEffect(() => {
    if (!authReady || !profileReady || !user?.uid) return;
    return subscribeLikedTracks(user.uid, setLikedTracks);
  }, [authReady, profileReady, user?.uid]);

  // Load Lo-Fi & Relaxing tracks by category
  const loadCategoryTracks = useCallback(async (category: string) => {
    setDiscoverLoading(true);
    setDiscoverError(null);
    setIsSearchMode(false);
    setActiveCategory(category);
    setDiscoverPage(1);
    setDiscoverHasMore(false);
    try {
      const resp = await fetch(`/api/music/discover?category=${encodeURIComponent(category)}&page=1`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to load lo-fi tracks.');
      setDiscoverTracks(data.tracks || []);
      setDiscoverHasMore(Boolean(data.hasMore));
    } catch (err) {
      setDiscoverError(err instanceof Error ? err.message : 'Unable to reach music catalog.');
    } finally {
      setDiscoverLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategoryTracks('lofi');
  }, [loadCategoryTracks]);

  const handleSearchSubmit = async (queryText: string) => {
    setSearchQuery(queryText);
    setIsSearchMode(true);
    setDiscoverLoading(true);
    setDiscoverError(null);
    setDiscoverPage(1);
    setDiscoverHasMore(false);
    try {
      const resp = await fetch(`/api/music/search?q=${encodeURIComponent(queryText)}&page=1`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Search failed.');
      setDiscoverTracks(data.tracks || []);
      setDiscoverHasMore(Boolean(data.hasMore));
    } catch (err) {
      setDiscoverError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setDiscoverLoading(false);
    }
  };

  const handleLoadMoreDiscover = async () => {
    if (discoverLoadingMore || !discoverHasMore) return;
    const nextPage = discoverPage + 1;
    setDiscoverLoadingMore(true);
    try {
      const endpoint = isSearchMode
        ? `/api/music/search?q=${encodeURIComponent(searchQuery)}&page=${nextPage}`
        : `/api/music/discover?category=${encodeURIComponent(activeCategory)}&page=${nextPage}`;
      const resp = await fetch(endpoint);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to load more tracks.');
      const incoming: OnlineTrack[] = data.tracks || [];
      setDiscoverTracks((prev) => {
        const seen = new Set(prev.map((t) => t.id));
        const uniqueIncoming = incoming.filter((t) => !seen.has(t.id));
        return [...prev, ...uniqueIncoming];
      });
      setDiscoverPage(nextPage);
      setDiscoverHasMore(Boolean(data.hasMore));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load more songs.');
    } finally {
      setDiscoverLoadingMore(false);
    }
  };

  // Ambient Mixer Handlers
  const handleChangeAmbientLevel = (id: AmbientLayerId, value: number) => {
    setAmbientLevels((prev) => ({ ...prev, [id]: value }));
    ambientMixer.setLevel(id, value);
  };

  const handleMuteAmbient = () => {
    setAmbientLevels(INITIAL_AMBIENT_LEVELS);
    ambientMixer.muteAll();
  };

  // Audio playback controls
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const startTrackPlayback = useCallback(
    async (track: OnlineTrack, nextQueue?: OnlineTrack[]) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (nextQueue && nextQueue.length > 0) {
        setQueue(nextQueue);
      }

      if (currentTrack?.id === track.id && audio.currentSrc) {
        if (isPlaying) {
          audio.pause();
          setIsPlaying(false);
        } else {
          try {
            await audio.play();
            setIsPlaying(true);
          } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') return;
            setIsPlaying(false);
            showToast('Could not resume this track. Try another song.');
          }
        }
        return;
      }

      const resolvedStreamUrl = track.streamUrl?.startsWith('/api/music/stream/')
        ? track.streamUrl
        : `/api/music/stream/${encodeURIComponent(track.id)}`;

      setIsBufferingId(track.id);
      setCurrentTrack(track);
      setCurrentTime(0);
      setAudioDuration(track.durationSec);

      try {
        audio.src = resolvedStreamUrl;
        audio.load();
        audio.volume = volume;
        await audio.play();
        setIsPlaying(true);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsPlaying(false);
        showToast('Could not stream this track. Try another song.');
      } finally {
        setIsBufferingId(null);
      }
    },
    [currentTrack?.id, isPlaying, volume, showToast]
  );

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        if (!audio.currentSrc) {
          const resolvedStreamUrl = currentTrack.streamUrl?.startsWith('/api/music/stream/')
            ? currentTrack.streamUrl
            : `/api/music/stream/${encodeURIComponent(currentTrack.id)}`;
          audio.src = resolvedStreamUrl;
          audio.load();
        }
        await audio.play();
        setIsPlaying(true);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsPlaying(false);
        showToast('Could not stream this track. Try another song.');
      }
    }
  };

  const handleNextTrack = useCallback(() => {
    if (!currentTrack || queue.length === 0) return;

    if (repeatMode === 'one' && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
      return;
    }

    if (isShuffled && queue.length > 1) {
      const candidates = queue.filter((t) => t.id !== currentTrack.id);
      const randomTrack = candidates[Math.floor(Math.random() * candidates.length)];
      if (randomTrack) {
        startTrackPlayback(randomTrack);
      }
      return;
    }

    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = idx + 1;
    if (nextIdx < queue.length) {
      startTrackPlayback(queue[nextIdx]);
    } else if (repeatMode === 'all' && queue.length > 0) {
      startTrackPlayback(queue[0]);
    } else {
      setIsPlaying(false);
    }
  }, [currentTrack, queue, repeatMode, isShuffled, startTrackPlayback]);

  const handlePrevTrack = useCallback(() => {
    const audio = audioRef.current;
    if (!currentTrack) return;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = idx > 0 ? idx - 1 : queue.length - 1;
    startTrackPlayback(queue[prevIdx]);
  }, [currentTrack, queue, startTrackPlayback]);

  const handleShufflePlayAll = (sourceQueue: OnlineTrack[]) => {
    if (sourceQueue.length === 0) return;
    setIsShuffled(true);
    const pick = sourceQueue[Math.floor(Math.random() * sourceQueue.length)];
    startTrackPlayback(pick, sourceQueue);
  };

  const handleSeek = (sec: number) => {
    if (!audioRef.current || !currentTrack) return;
    audioRef.current.currentTime = sec;
    setCurrentTime(sec);
  };

  const handleCycleRepeat = () => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('Signed in to Lo-fi_zonz.');
    } catch {
      showToast('Google Sign-In was cancelled or blocked.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    showToast('Signed out.');
  };

  const handleToggleLike = async (track: OnlineTrack) => {
    const currentlyLiked = likedIds.has(track.id);
    if (!user) {
      setLikedTracks((prev) =>
        currentlyLiked ? prev.filter((t) => t.id !== track.id) : [track, ...prev]
      );
      showToast(currentlyLiked ? 'Removed from Liked Songs.' : 'Saved to Liked Songs (Sign in to sync).');
      return;
    }

    try {
      const nowLiked = await toggleLikedTrackInCloud(track, currentlyLiked);
      showToast(nowLiked ? 'Saved to Liked Songs.' : 'Removed from Liked Songs.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update Liked Songs.');
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#F8F9FA] text-[#111827] overflow-hidden">
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setAudioDuration(e.currentTarget.duration);
          }
        }}
        onEnded={handleNextTrack}
        className="hidden"
      />

      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        user={user}
        authReady={authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {/* Mobile Navigation Tabs */}
      <div className="md:hidden bg-white border-b border-[#E2E5E9] px-4 py-2 flex items-center gap-1 overflow-x-auto shrink-0">
        {MOBILE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveView(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeView === tab.id
                ? 'bg-[#111827] text-white'
                : 'text-[#525866] hover:text-[#111827]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content Workspace */}
      <div className="flex-1 flex min-h-0">
        <PlayerSidebar
          activeView={activeView}
          likedCount={likedTracks.length}
          ambientLevels={ambientLevels}
          onChangeView={setActiveView}
          onChangeAmbientLevel={handleChangeAmbientLevel}
          onMuteAmbient={handleMuteAmbient}
        />

        <main className="flex-1 p-5 sm:p-8 overflow-y-auto min-w-0">
          {activeView === 'discover' && (
            <DiscoverView
              tracks={discoverTracks}
              loading={discoverLoading}
              loadingMore={discoverLoadingMore}
              hasMore={discoverHasMore}
              error={discoverError}
              activeCategory={activeCategory}
              searchQuery={searchQuery}
              isSearchMode={isSearchMode}
              currentTrackId={currentTrack?.id || null}
              isPlaying={isPlaying}
              isBufferingId={isBufferingId}
              likedIds={likedIds}
              ambientLevels={ambientLevels}
              onChangeAmbientLevel={handleChangeAmbientLevel}
              onMuteAmbient={handleMuteAmbient}
              onSelectCategory={loadCategoryTracks}
              onSearchSubmit={handleSearchSubmit}
              onClearSearch={() => loadCategoryTracks(activeCategory)}
              onLoadMore={handleLoadMoreDiscover}
              onPlayTrack={startTrackPlayback}
              onShufflePlayAll={handleShufflePlayAll}
              onToggleLike={handleToggleLike}
            />
          )}

          {activeView === 'liked' && (
            <PlaylistDetailView
              tracks={likedTracks}
              isSignedIn={Boolean(user)}
              currentTrackId={currentTrack?.id || null}
              isPlaying={isPlaying}
              isBufferingId={isBufferingId}
              onPlayTrack={startTrackPlayback}
              onShufflePlayAll={handleShufflePlayAll}
              onRemoveTrack={handleToggleLike}
              onRequireSignIn={handleSignIn}
              onGoToDiscover={() => setActiveView('discover')}
            />
          )}
        </main>

        {queueOpen && (
          <QueueDrawer
            queue={queue}
            currentTrackId={currentTrack?.id || null}
            onSelectTrack={(track) => startTrackPlayback(track)}
            onClose={() => setQueueOpen(false)}
          />
        )}
      </div>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-24 right-6 z-40 bg-[#111827] text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      <PlayerBar
        track={currentTrack}
        isPlaying={isPlaying}
        isBuffering={Boolean(isBufferingId)}
        isLiked={Boolean(currentTrack && likedIds.has(currentTrack.id))}
        isShuffled={isShuffled}
        repeatMode={repeatMode}
        currentTime={currentTime}
        duration={audioDuration}
        volume={volume}
        queueOpen={queueOpen}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onToggleShuffle={() => setIsShuffled((prev) => !prev)}
        onCycleRepeat={handleCycleRepeat}
        onToggleLike={() => {
          if (currentTrack) handleToggleLike(currentTrack);
        }}
        onSeek={handleSeek}
        onChangeVolume={setVolume}
        onToggleQueue={() => setQueueOpen((prev) => !prev)}
      />
    </div>
  );
}

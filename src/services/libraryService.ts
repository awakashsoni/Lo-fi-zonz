import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { OnlineTrack, PLAYER_BOUNDS } from '../types/music';

function sanitizeDocId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  return clean || `trk_${Date.now()}`;
}

function toMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

export function subscribeLikedTracks(
  uid: string,
  onData: (tracks: OnlineTrack[]) => void,
  onErr?: (err: Error) => void
): () => void {
  const path = `users/${uid}/likedTracks`;
  const q = query(collection(db, 'users', uid, 'likedTracks'), where('ownerUid', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: String(data.id || d.id),
            title: String(data.title || 'Untitled Track'),
            artist: String(data.artist || 'Unknown Artist'),
            genre: String(data.genre || 'Lo-Fi'),
            artworkUrl: String(data.artworkUrl || ''),
            streamUrl: String(data.streamUrl || ''),
            durationSec: Number(data.durationSec || 180),
            createdAtMs: toMs(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs)
        .map(({ createdAtMs: _c, ...track }) => track);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onErr && wrapped instanceof Error) onErr(wrapped);
      }
    }
  );
}

export async function toggleLikedTrackInCloud(
  track: OnlineTrack,
  currentlyLiked: boolean
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to save liked songs.');
  }

  const safeId = sanitizeDocId(track.id);
  const path = `users/${user.uid}/likedTracks/${safeId}`;
  const ref = doc(db, 'users', user.uid, 'likedTracks', safeId);

  try {
    if (currentlyLiked) {
      await deleteDoc(ref);
      return false;
    }

    await setDoc(ref, {
      id: safeId,
      ownerUid: user.uid,
      title: track.title.trim().slice(0, PLAYER_BOUNDS.TITLE_MAX) || 'Untitled Track',
      artist: track.artist.trim().slice(0, PLAYER_BOUNDS.ARTIST_MAX) || 'Independent Artist',
      genre: track.genre.trim().slice(0, PLAYER_BOUNDS.GENRE_MAX) || 'Lo-Fi',
      artworkUrl: (track.artworkUrl || '').slice(0, 600),
      streamUrl: track.streamUrl.slice(0, 300),
      durationSec: Math.max(1, Math.min(7200, Math.round(track.durationSec || 180))),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

import 'dotenv/config';
import express from 'express';
import { once } from 'events';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const AUDIUS_BASE = 'https://api.audius.co/v1';
const APP_NAME = 'lofi_zone';

interface AudiusRawTrack {
  id?: string;
  title?: string;
  duration?: number;
  genre?: string;
  mood?: string;
  play_count?: number;
  is_available?: boolean;
  is_streamable?: boolean;
  is_stream_gated?: boolean;
  stream?: {
    url?: string;
    mirrors?: string[];
  };
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  user?: {
    name?: string;
    handle?: string;
  };
}

// In-memory cache of direct Audius content-node URLs + mirrors per trackId
const streamCandidateCache = new Map<string, string[]>();

function buildStreamCandidates(trackId: string, streamObj?: { url?: string; mirrors?: string[] }): string[] {
  const urls: string[] = [];
  const primary = streamObj?.url?.trim();
  if (primary && /^https?:\/\//i.test(primary)) {
    urls.push(primary);
    try {
      const baseParsed = new URL(primary);
      for (const mirror of streamObj?.mirrors || []) {
        try {
          const mirrorParsed = new URL(mirror);
          const cloned = new URL(baseParsed.toString());
          cloned.protocol = mirrorParsed.protocol;
          cloned.host = mirrorParsed.host;
          urls.push(cloned.toString());
        } catch {
          // ignore malformed mirror
        }
      }
    } catch {
      // ignore malformed primary URL
    }
  }
  urls.push(`${AUDIUS_BASE}/tracks/${encodeURIComponent(trackId)}/stream?app_name=${APP_NAME}`);
  return Array.from(new Set(urls));
}

function cacheStreamCandidates(trackId: string, candidates: string[]) {
  if (streamCandidateCache.size > 3000) {
    const oldestKey = streamCandidateCache.keys().next().value;
    if (oldestKey) streamCandidateCache.delete(oldestKey);
  }
  streamCandidateCache.set(trackId, candidates);
}

function normalizeAudiusTrack(raw: AudiusRawTrack) {
  const id = String(raw.id || '').trim();
  if (id && raw.stream?.url) {
    cacheStreamCandidates(id, buildStreamCandidates(id, raw.stream));
  }
  const artworkUrl =
    raw.artwork?.['480x480'] ||
    raw.artwork?.['150x150'] ||
    raw.artwork?.['1000x1000'] ||
    '';
  return {
    id,
    title: String(raw.title || 'Untitled Track').slice(0, 140),
    artist: String(raw.user?.name || raw.user?.handle || 'Independent Artist').slice(0, 100),
    genre: String(raw.genre || 'Lo-Fi').slice(0, 60),
    mood: String(raw.mood || '').slice(0, 60),
    durationSec: typeof raw.duration === 'number' && raw.duration > 0 ? Math.round(raw.duration) : 180,
    artworkUrl,
    playCount: typeof raw.play_count === 'number' ? raw.play_count : 0,
    streamUrl: `/api/music/stream/${encodeURIComponent(id)}`,
  };
}

async function fetchAudiusJson(endpoint: string): Promise<AudiusRawTrack[]> {
  try {
    const resp = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'lofi_zone/1.0',
      },
    });
    if (!resp.ok) return [];
    const json = (await resp.json()) as { data?: AudiusRawTrack[] };
    return Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

async function resolveStreamCandidates(trackId: string): Promise<string[]> {
  const cached = streamCandidateCache.get(trackId);
  if (cached && cached.length > 0) {
    return cached;
  }

  try {
    const resp = await fetch(`${AUDIUS_BASE}/tracks/${encodeURIComponent(trackId)}?app_name=${APP_NAME}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'lofi_zone/1.0',
      },
    });
    if (resp.ok) {
      const json = (await resp.json()) as { data?: AudiusRawTrack };
      if (json.data) {
        const candidates = buildStreamCandidates(trackId, json.data.stream);
        cacheStreamCandidates(trackId, candidates);
        return candidates;
      }
    }
  } catch {
    // fall through to default Audius stream redirect endpoint
  }

  return buildStreamCandidates(trackId);
}

function sniffAudioContentType(firstChunk: Uint8Array, upstreamContentType: string | null): string {
  const ct = (upstreamContentType || '').split(';')[0].trim().toLowerCase();
  if (ct.startsWith('audio/')) {
    return ct;
  }

  if (firstChunk.length >= 4) {
    // ID3 tag or MPEG audio frame sync
    if (
      (firstChunk[0] === 0x49 && firstChunk[1] === 0x44 && firstChunk[2] === 0x33) ||
      (firstChunk[0] === 0xff && (firstChunk[1] & 0xe0) === 0xe0)
    ) {
      return 'audio/mpeg';
    }
    // OggS
    if (
      firstChunk[0] === 0x4f &&
      firstChunk[1] === 0x67 &&
      firstChunk[2] === 0x67 &&
      firstChunk[3] === 0x53
    ) {
      return 'audio/ogg';
    }
    // fLaC
    if (
      firstChunk[0] === 0x66 &&
      firstChunk[1] === 0x4c &&
      firstChunk[2] === 0x61 &&
      firstChunk[3] === 0x43
    ) {
      return 'audio/flac';
    }
    // RIFF WAVE
    if (
      firstChunk[0] === 0x52 &&
      firstChunk[1] === 0x49 &&
      firstChunk[2] === 0x46 &&
      firstChunk[3] === 0x46
    ) {
      return 'audio/wav';
    }
  }

  if (
    firstChunk.length >= 8 &&
    firstChunk[4] === 0x66 &&
    firstChunk[5] === 0x74 &&
    firstChunk[6] === 0x79 &&
    firstChunk[7] === 0x70
  ) {
    return 'audio/mp4';
  }

  return 'audio/mpeg';
}

function dedupeTracks(lists: AudiusRawTrack[][]) {
  const seen = new Set<string>();
  const merged = [];
  for (const list of lists) {
    for (const raw of list) {
      if (!raw.id || !raw.title) continue;
      if (raw.is_available === false || raw.is_streamable === false || raw.is_stream_gated === true) {
        continue;
      }
      if (seen.has(raw.id)) continue;
      seen.add(raw.id);
      merged.push(normalizeAudiusTrack(raw));
    }
  }
  return merged;
}

const CATEGORY_QUERIES: Record<string, string[]> = {
  lofi: ['lofi', 'lofi beats', 'lofi study'],
  chill: ['chillhop', 'chill beats', 'relaxing chill'],
  ambient: ['ambient', 'ambient study', 'calm ambient'],
  jazz: ['lofi jazz', 'chill jazz', 'jazzhop'],
  sleep: ['sleep music', 'study music', 'deep focus ambient'],
  acoustic: ['soft piano', 'relaxing acoustic', 'calm piano'],
};

async function startServer() {
  const app = express();
  app.use(express.json());

  // Lo-fi & relaxing music discovery with pagination
  app.get('/api/music/discover', async (req, res) => {
    const category = String(req.query.category || 'lofi').trim().toLowerCase();
    const page = Math.max(1, Math.min(10, parseInt(String(req.query.page || '1'), 10) || 1));
    const offset = (page - 1) * 50;

    try {
      const queries = CATEGORY_QUERIES[category] || CATEGORY_QUERIES.lofi;
      const urls = queries.map(
        (q) =>
          `${AUDIUS_BASE}/tracks/search?query=${encodeURIComponent(q)}&limit=50&offset=${offset}&app_name=${APP_NAME}`
      );

      const batches = await Promise.all(urls.map(fetchAudiusJson));
      const tracks = dedupeTracks(batches);

      res.json({
        tracks,
        page,
        hasMore: batches.some((b) => b.length >= 25),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load online tracks.';
      res.status(502).json({ error: message });
    }
  });

  // Search online tracks by keyword (50 per page + Load More)
  app.get('/api/music/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    const page = Math.max(1, Math.min(10, parseInt(String(req.query.page || '1'), 10) || 1));
    const offset = (page - 1) * 50;

    if (!q) {
      res.json({ tracks: [], page: 1, hasMore: false });
      return;
    }

    try {
      const url = `${AUDIUS_BASE}/tracks/search?query=${encodeURIComponent(q)}&limit=50&offset=${offset}&app_name=${APP_NAME}`;
      const rawTracks = await fetchAudiusJson(url);
      const tracks = dedupeTracks([rawTracks]);

      res.json({
        tracks,
        page,
        hasMore: rawTracks.length >= 45,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Online music search failed.';
      res.status(502).json({ error: message });
    }
  });

  // Same-origin audio stream proxy with multi-mirror fallback, MIME normalization & Range support
  app.get('/api/music/stream/:trackId', async (req, res) => {
    const { trackId } = req.params;
    if (!/^[a-zA-Z0-9_-]+$/.test(trackId)) {
      res.status(400).json({ error: 'Invalid track ID.' });
      return;
    }

    const candidates = await resolveStreamCandidates(trackId);
    const reqHeaders: Record<string, string> = {
      'User-Agent': 'lofi_zone/1.0',
    };
    if (req.headers.range) {
      reqHeaders.Range = req.headers.range;
    }

    let clientClosed = false;
    res.on('close', () => {
      clientClosed = true;
    });

    for (const candidateUrl of candidates) {
      if (clientClosed) return;

      const connectAbort = new AbortController();
      const connectTimer = setTimeout(() => connectAbort.abort(), 4500);
      const abortOnClose = () => {
        clientClosed = true;
        connectAbort.abort();
      };
      res.once('close', abortOnClose);

      try {
        const upstream = await fetch(candidateUrl, {
          headers: reqHeaders,
          redirect: 'follow',
          signal: connectAbort.signal,
        });

        const rawCt = (upstream.headers.get('content-type') || '').toLowerCase();
        const isBadStatus = !upstream.ok && upstream.status !== 206;
        const isTextOrJson =
          rawCt.includes('application/json') ||
          rawCt.includes('text/html') ||
          rawCt.includes('text/plain') ||
          rawCt.includes('mpegurl');

        if (isBadStatus || isTextOrJson || !upstream.body) {
          clearTimeout(connectTimer);
          res.off('close', abortOnClose);
          await upstream.body?.cancel().catch(() => {});
          continue;
        }

        const reader = upstream.body.getReader();
        const firstRead = await reader.read();
        clearTimeout(connectTimer);

        if (firstRead.done || !firstRead.value || firstRead.value.length === 0) {
          res.off('close', abortOnClose);
          await reader.cancel().catch(() => {});
          continue;
        }

        const firstChunk = firstRead.value;
        const resolvedContentType = sniffAudioContentType(firstChunk, upstream.headers.get('content-type'));

        res.status(upstream.status);
        res.setHeader('Content-Type', resolvedContentType);
        const contentLength = upstream.headers.get('content-length');
        if (contentLength) res.setHeader('Content-Length', contentLength);
        const contentRange = upstream.headers.get('content-range');
        if (contentRange) res.setHeader('Content-Range', contentRange);
        res.setHeader('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');

        const cleanupStream = () => {
          clientClosed = true;
          reader.cancel().catch(() => {});
        };
        res.off('close', abortOnClose);
        res.once('close', cleanupStream);

        if (!res.write(firstChunk)) {
          await once(res, 'drain');
        }

        while (!clientClosed) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.length > 0) {
            if (!res.write(value)) {
              await once(res, 'drain');
            }
          }
        }

        if (!res.writableEnded) {
          res.end();
        }
        return;
      } catch {
        clearTimeout(connectTimer);
        res.off('close', abortOnClose);
        // try next mirror/fallback
      }
    }

    if (!res.headersSent && !clientClosed) {
      res.status(502).json({ error: 'Unable to stream this track right now.' });
    } else if (!res.writableEnded) {
      res.end();
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`lofi_zone server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

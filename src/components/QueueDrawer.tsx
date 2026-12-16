import { X } from 'lucide-react';
import { OnlineTrack } from '../types/music';
import { CoverArt } from './CoverArt';

interface QueueDrawerProps {
  queue: OnlineTrack[];
  currentTrackId: string | null;
  onSelectTrack: (track: OnlineTrack) => void;
  onClose: () => void;
}

export function QueueDrawer({
  queue,
  currentTrackId,
  onSelectTrack,
  onClose,
}: QueueDrawerProps) {
  return (
    <aside className="w-full md:w-80 shrink-0 border-l border-[#E2E5E9] bg-white flex flex-col h-full">
      <div className="px-4 py-3.5 border-b border-[#E2E5E9] flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#111827]">Up Next Queue</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close queue"
          className="p-1 text-[#525866] hover:text-[#111827] rounded"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#E2E5E9]">
        {queue.length === 0 ? (
          <div className="p-6 text-xs text-[#525866] text-center">
            Queue is empty. Play any song from Discover or a playlist.
          </div>
        ) : (
          queue.map((track) => {
            const active = track.id === currentTrackId;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track)}
                className={`w-full px-4 py-2.5 flex items-center gap-3 text-left transition-colors ${
                  active ? 'bg-blue-50/50' : 'hover:bg-[#F8F9FA]'
                }`}
              >
                <CoverArt src={track.artworkUrl} alt={track.title} sizeClass="w-9 h-9" />
                <div className="min-w-0 flex-1">
                  <div className={`text-xs font-semibold truncate ${active ? 'text-[#2563EB]' : 'text-[#111827]'}`}>
                    {track.title}
                  </div>
                  <div className="text-[11px] text-[#525866] truncate">{track.artist}</div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}

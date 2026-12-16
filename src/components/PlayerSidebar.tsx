import { Compass, Heart, SlidersHorizontal, VolumeX } from 'lucide-react';
import { AMBIENT_LAYERS, AmbientLayerId, PlayerView } from '../types/music';

interface PlayerSidebarProps {
  activeView: PlayerView;
  likedCount: number;
  ambientLevels: Record<AmbientLayerId, number>;
  onChangeView: (view: PlayerView) => void;
  onChangeAmbientLevel: (id: AmbientLayerId, value: number) => void;
  onMuteAmbient: () => void;
}

export function PlayerSidebar({
  activeView,
  likedCount,
  ambientLevels,
  onChangeView,
  onChangeAmbientLevel,
  onMuteAmbient,
}: PlayerSidebarProps) {
  const anyAmbientActive = Object.values(ambientLevels).some((v) => v > 0);

  return (
    <aside className="hidden lg:flex w-[264px] shrink-0 border-r border-[#E2E5E9] bg-white p-4 flex-col gap-6">
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => onChangeView('discover')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            activeView === 'discover'
              ? 'bg-blue-50 text-[#1D4ED8]'
              : 'text-[#111827] hover:bg-[#F8F9FA]'
          }`}
        >
          <Compass className="w-4 h-4 shrink-0" />
          <span className="truncate">Discover</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeView('liked')}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            activeView === 'liked'
              ? 'bg-blue-50 text-[#1D4ED8]'
              : 'text-[#111827] hover:bg-[#F8F9FA]'
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <Heart className="w-4 h-4 shrink-0" />
            <span className="truncate">Liked Songs</span>
          </span>
          <span className="font-mono-tabular text-xs text-[#525866] shrink-0">{likedCount}</span>
        </button>
      </div>

      {/* Minimalist Lo-Fi Ambient Mixer */}
      <div className="border-t border-[#E2E5E9] pt-5 flex-1 min-h-0 flex flex-col gap-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563EB]" />
            <h2 className="text-xs font-semibold text-[#111827]">Lo-Fi Ambient Mixer</h2>
          </div>
          {anyAmbientActive && (
            <button
              type="button"
              onClick={onMuteAmbient}
              aria-label="Mute all ambient layers"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#525866] hover:text-[#111827] transition-colors"
            >
              <VolumeX className="w-3 h-3" />
              Mute
            </button>
          )}
        </div>

        <div className="space-y-4 px-1">
          {AMBIENT_LAYERS.map((layer) => {
            const val = ambientLevels[layer.id];
            const pct = Math.round(val * 100);
            return (
              <div key={layer.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => onChangeAmbientLevel(layer.id, val > 0 ? 0 : 0.4)}
                    className={`font-medium transition-colors text-left ${
                      val > 0 ? 'text-[#2563EB]' : 'text-[#525866] hover:text-[#111827]'
                    }`}
                  >
                    {layer.label}
                  </button>
                  <span className="font-mono-tabular text-[11px] text-[#525866]">{pct}%</span>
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

        <p className="mt-auto px-1 text-[11px] text-[#525866] leading-relaxed">
          Blend soft rain, vinyl crackle, or gentle wind over any relaxing lo-fi track.
        </p>
      </div>
    </aside>
  );
}

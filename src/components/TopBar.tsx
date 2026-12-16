import { LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
import { PlayerView } from '../types/music';

interface TopBarProps {
  activeView: PlayerView;
  onChangeView: (view: PlayerView) => void;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: PlayerView; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'liked', label: 'Liked Songs' },
];

export function TopBar({
  activeView,
  onChangeView,
  user,
  authReady,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  return (
    <header className="bg-white border-b border-[#E2E5E9] px-6 h-16 flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Brand logo + wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('discover')}
        className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
      >
        <img
          src="/assets/aistudio/image_a865ad6e_095251d5.jpg"
          alt="Lo-fi_zonz logo"
          className="h-9 w-9 object-contain rounded-lg shrink-0"
        />
        <span>Lo-fi_zonz</span>
      </button>

      {/* Zone 2: Concise single-line navigation */}
      <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded ${
                isActive ? 'text-[#111827]' : 'text-[#525866] hover:text-[#111827]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#2563EB]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single auth action */}
      <div className="flex items-center gap-3 shrink-0">
        {!authReady ? (
          <div className="h-9 w-28 rounded-lg bg-[#F1F3F5] animate-pulse" />
        ) : user ? (
          <button
            type="button"
            onClick={onSignOut}
            title={`Signed in as ${user.displayName || user.email || 'Listener'}`}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#111827] bg-[#F1F3F5] hover:bg-[#E2E5E9] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span className="max-w-[130px] truncate">{user.displayName || 'Listener'}</span>
            <LogOut className="w-3.5 h-3.5 text-[#525866]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#111827] hover:bg-[#1F2937] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign in
          </button>
        )}
      </div>
    </header>
  );
}

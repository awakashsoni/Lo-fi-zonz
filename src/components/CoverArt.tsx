import { useState } from 'react';
import { Music2 } from 'lucide-react';

interface CoverArtProps {
  src?: string;
  alt: string;
  sizeClass?: string;
}

export function CoverArt({ src, alt, sizeClass = 'w-10 h-10' }: CoverArtProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        aria-label={alt}
        className={`${sizeClass} rounded-lg bg-gradient-to-br from-slate-100 to-blue-50 border border-[#E2E5E9] flex items-center justify-center shrink-0`}
      >
        <Music2 className="w-4 h-4 text-[#525866]" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-lg object-cover border border-[#E2E5E9] bg-[#F1F3F5] shrink-0`}
    />
  );
}

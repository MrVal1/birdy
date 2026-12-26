import React, { useEffect, useState } from 'react';
import type { Bird, SilhouetteId } from '../types/bird';

interface BirdImageProps {
  bird: Pick<Bird, 'frenchName' | 'photoUrl' | 'fallbackPhotoUrl' | 'silhouette'>;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}

const SILHOUETTE_PATHS: Record<SilhouetteId, string> = {
  rapace_diurne: 'M20 55 Q40 25 60 40 L95 18 Q82 40 70 48 L88 60 L56 58 Q45 72 36 82 L30 62 Z',
  rapace_nocturne: 'M42 22 Q50 14 58 22 Q68 35 66 56 Q62 78 50 82 Q38 78 34 56 Q32 35 42 22 Z',
  passereau: 'M22 60 Q42 52 55 38 Q65 28 74 34 L84 36 L75 41 Q69 58 50 64 L26 70 L32 61 Z',
  oiseau_eau: 'M18 58 Q35 55 48 52 Q58 48 64 34 Q70 22 76 30 L86 33 L76 37 Q74 52 68 62 Q45 72 22 64 Z',
  limicole_echassier: 'M22 52 Q38 42 55 40 Q62 28 70 28 L92 32 L70 34 Q64 46 56 54 L56 84 M48 54 L42 84',
  gallinace: 'M22 54 Q38 40 58 42 Q66 28 76 32 L84 36 L74 39 Q68 58 50 62 L52 80 M44 62 L40 80',
  pic_grimpeur: 'M44 18 L52 34 Q62 42 58 62 L50 82 L44 66 Q38 50 42 36 Z',
  corvide: 'M18 62 Q40 50 56 36 Q66 26 78 32 L90 36 L78 40 Q70 60 48 66 L20 74 Z',
  oiseau_marin: 'M12 48 Q38 30 56 42 Q70 30 88 46 Q68 48 54 56 Q38 52 12 48 Z',
  colombe_coucou: 'M20 62 Q40 48 56 38 Q66 28 74 34 L82 36 L73 40 Q68 56 48 64 L24 72 Z',
  martinet_hirondelle: 'M10 38 Q35 46 50 48 Q66 44 90 32 Q72 52 54 56 L36 74 L44 56 Q28 54 10 38 Z',
};

export const BirdImage: React.FC<BirdImageProps> = ({
  bird,
  className = '',
  imgClassName = 'object-cover',
  eager = false,
}) => {
  const [src, setSrc] = useState<string | null>(bird.photoUrl || bird.fallbackPhotoUrl || null);
  const [triedFallback, setTriedFallback] = useState(false);

  useEffect(() => {
    setSrc(bird.photoUrl || bird.fallbackPhotoUrl || null);
    setTriedFallback(false);
  }, [bird.photoUrl, bird.fallbackPhotoUrl]);

  const handleError = () => {
    if (!triedFallback && bird.fallbackPhotoUrl && src !== bird.fallbackPhotoUrl) {
      setTriedFallback(true);
      setSrc(bird.fallbackPhotoUrl);
    } else {
      setSrc(null);
    }
  };

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-pine-soft via-stone/40 to-glacier-soft text-pine/45 dark:from-night-elevated dark:via-night-card dark:to-night-elevated dark:text-emerald-300/35 ${className}`}
      >
        <svg viewBox="0 0 100 100" className="h-1/2 w-1/2" fill="currentColor" aria-hidden="true">
          <path d={SILHOUETTE_PATHS[bird.silhouette] || SILHOUETTE_PATHS.passereau} />
        </svg>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-stone/40 dark:bg-night-elevated ${className}`}>
      <img
        src={src}
        alt={bird.frenchName}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={handleError}
        className={`h-full w-full transition-transform duration-300 ${imgClassName}`}
      />
    </div>
  );
};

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
  ongule_montagne: 'M20 78 L24 54 Q30 42 52 40 L64 38 L70 22 L78 14 Q74 22 72 28 L84 30 L76 38 Q70 50 66 56 L68 78 L60 78 L58 58 L38 58 L36 78 Z',
  carnivore: 'M12 52 Q24 44 38 44 L64 42 Q74 32 82 36 L88 40 L80 46 Q74 54 68 58 L70 76 L62 76 L60 58 L38 58 L34 76 L26 76 L30 56 Q18 58 12 52 Z',
  rongeur_lagomorphe: 'M22 64 Q32 46 54 44 Q64 34 74 38 L80 42 L72 48 Q68 62 56 68 L28 74 Q16 74 22 64 Z',
  chauve_souris: 'M6 42 Q26 24 44 38 L50 30 L56 38 Q74 24 94 42 Q76 48 64 62 Q56 54 50 60 Q44 54 36 62 Q24 48 6 42 Z',
  mammifere_marin: 'M10 52 Q36 34 62 42 L56 26 L68 42 Q84 44 92 52 Q70 60 40 58 L16 64 L22 54 Z',
  serpent: 'M14 68 Q28 42 44 54 Q58 66 72 42 Q80 28 88 32 Q80 42 74 54 Q60 76 44 62 Q30 50 18 72 Z',
  lezard: 'M10 54 Q30 48 52 46 Q68 38 84 44 L78 52 Q64 56 50 56 L54 70 L46 68 L42 56 L30 68 L24 66 L28 54 Z',
  tortue: 'M20 56 Q22 30 50 28 Q78 30 80 56 L88 52 L84 62 L72 62 L72 72 L62 72 L60 62 L38 62 L36 72 L26 72 L26 62 L14 60 Z',
  salamandre_triton: 'M10 52 Q32 46 56 46 Q72 38 84 46 Q74 56 56 56 L54 68 L48 68 L46 56 L30 66 L24 64 L28 54 Z',
  grenouille_crapaud: 'M20 66 Q26 42 48 36 Q66 30 78 44 Q82 54 72 62 L80 72 L64 70 Q48 76 32 70 L20 74 Z',
  poisson_riviere: 'M12 36 L26 50 L12 64 L28 56 Q52 70 84 52 Q52 30 28 44 Z M66 48 A2 2 0 1 0 66.1 48',
  papillon_jour: 'M50 38 Q48 22 44 18 M50 38 Q52 22 56 18 M50 42 Q26 16 14 34 Q18 52 44 50 Q22 64 26 78 Q42 82 50 58 Q58 82 74 78 Q78 64 56 50 Q82 52 86 34 Q74 16 50 42 Z',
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

import type { Bird } from '../types/bird';

const OFFLINE_CACHE_NAME = 'faune-alps-pack-v1';

export interface OfflinePackProgress {
  done: number;
  total: number;
  cachedImages: number;
}

export async function getOfflinePackStatus(): Promise<{ cachedCount: number; supported: boolean }> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cachedCount: 0, supported: false };
  }
  try {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    const keys = await cache.keys();
    return { cachedCount: keys.length, supported: true };
  } catch {
    return { cachedCount: 0, supported: false };
  }
}

export async function clearOfflinePack(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  await caches.delete(OFFLINE_CACHE_NAME);
}

/**
 * Pré-télécharge les fichiers JSON complets + les miniatures des espèces alpines
 * et fiches expertes pour une consultation fluide en refuge sans réseau.
 */
export async function downloadAlpsOfflinePack(
  species: Bird[],
  onProgress: (p: OfflinePackProgress) => void
): Promise<OfflinePackProgress> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    throw new Error('Le stockage hors-ligne (Cache API) n’est pas supporté par ce navigateur.');
  }

  const cache = await caches.open(OFFLINE_CACHE_NAME);

  // Mettre en cache les données JSON complètes
  for (const dataUrl of ['/data/species.json', '/data/taxonomy.json']) {
    try {
      const resp = await fetch(dataUrl);
      if (resp.ok) await cache.put(dataUrl, resp);
    } catch {
      // ignore if offline
    }
  }

  // Sélectionner les miniatures prioritaires : spécialistes/montagnards alpins + fiches expertes
  const urls = Array.from(
    new Set(
      species
        .filter(
          (s) =>
            (s.alpineTier === 'specialiste' || s.alpineTier === 'montagnard' || s.isCurated) &&
            s.photoUrl
        )
        .map((s) => s.photoUrl as string)
    )
  );

  const total = urls.length;
  let done = 0;
  let cachedImages = 0;
  const concurrency = 6;

  const fetchOne = async (url: string) => {
    try {
      const existing = await cache.match(url);
      if (existing) {
        cachedImages++;
        return;
      }
      const resp = await fetch(url, { mode: 'no-cors' });
      if (resp && (resp.ok || resp.type === 'opaque')) {
        await cache.put(url, resp);
        cachedImages++;
      }
    } catch {
      // Continuer sans interrompre le pack
    } finally {
      done++;
      onProgress({ done, total, cachedImages });
    }
  };

  for (let i = 0; i < urls.length; i += concurrency) {
    await Promise.all(urls.slice(i, i + concurrency).map(fetchOne));
  }

  return { done, total, cachedImages };
}

import { useEffect, useMemo, useState } from 'react';
import type { Bird, TaxonomyData } from '../types/bird';
import { normalizeText } from '../data/constants';

export interface IndexedBird {
  bird: Bird;
  searchBlob: string;
  nameNorm: string;
  sciNorm: string;
}

export interface BirdsDataResult {
  birds: Bird[];
  indexed: IndexedBird[];
  taxonomy: TaxonomyData | null;
  byId: Map<string, Bird>;
  loading: boolean;
  error: string | null;
}

export function useBirdsData(): BirdsDataResult {
  const [birds, setBirds] = useState<Bird[]>([]);
  const [taxonomy, setTaxonomy] = useState<TaxonomyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [birdsRes, taxRes] = await Promise.all([
          fetch('/data/species.json'),
          fetch('/data/taxonomy.json'),
        ]);
        if (!birdsRes.ok || !taxRes.ok) {
          throw new Error('Impossible de charger la base naturaliste locale.');
        }
        const [birdsJson, taxJson] = (await Promise.all([
          birdsRes.json(),
          taxRes.json(),
        ])) as [Bird[], TaxonomyData];
        if (!cancelled) {
          setBirds(birdsJson);
          setTaxonomy(taxJson);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Erreur de chargement des données.');
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const byId = useMemo(() => {
    const map = new Map<string, Bird>();
    for (const b of birds) map.set(b.id, b);
    return map;
  }, [birds]);

  const indexed = useMemo<IndexedBird[]>(() => {
    const SEARCH_ALIASES: Record<string, string> = {
      'truite-brune': 'truite fario truite de riviere truite commune',
      'loup': 'loup gris loup d europe',
      'castor-d-europe': 'castor d eurasie',
      'loutre-commune': 'loutre d europe',
      'chevreuil': 'chevreuil europeen brocard chevrette',
      'bouquetin-des-alpes': 'bouquetin ibex',
    };
    return birds.map((bird) => ({
      bird,
      nameNorm: normalizeText(bird.frenchName),
      sciNorm: normalizeText(bird.scientificName),
      searchBlob: normalizeText(
        `${bird.frenchName} ${bird.scientificName} ${SEARCH_ALIASES[bird.id] || ''} ${bird.classFr} ${bird.order} ${bird.orderFr} ${bird.family} ${bird.familyFr} ${bird.briefDescription} ${bird.fieldMarks.join(' ')} ${bird.habitats.join(' ')}`
      ),
    }));
  }, [birds]);

  return { birds, indexed, taxonomy, byId, loading, error };
}

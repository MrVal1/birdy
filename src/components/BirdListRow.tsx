import React from 'react';
import { CheckCircle2, Eye, GitCompareArrows, Mountain, Star } from 'lucide-react';
import type { Bird } from '../types/bird';
import { ALPINE_TIER_META, ANIMAL_CLASS_META, IUCN_META, PRESENCE_META } from '../data/constants';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';

interface BirdListRowProps {
  bird: Bird;
  onOpen: (bird: Bird) => void;
}

export const BirdListRow: React.FC<BirdListRowProps> = ({ bird, onOpen }) => {
  const { getProgress, isObserved, toggleFavorite, toggleMastered, toggleCompare, compareIds } = useUserStore();
  const progress = getProgress(bird.id);
  const observed = isObserved(bird.id);
  const inCompare = compareIds.includes(bird.id);
  const iucnFr = IUCN_META[bird.iucnFrancePrimary] || IUCN_META.NE;
  const alpineMeta = ALPINE_TIER_META[bird.alpineTier];
  const classMeta = ANIMAL_CLASS_META[bird.animalClass];

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-stone bg-card p-3 transition-colors hover:border-pine/40 sm:flex-row sm:items-center dark:border-night-border dark:bg-night-card dark:hover:border-emerald-700/60">
      <button
        type="button"
        onClick={() => onOpen(bird)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <BirdImage bird={bird} className="h-14 w-20 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-display text-base font-semibold text-ink dark:text-night-ink">
              {bird.frenchName}
            </h3>
            <span className="truncate text-xs italic text-ink-muted dark:text-night-muted">
              {bird.scientificName}
            </span>
          </div>
          <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted dark:text-night-muted">
            {bird.briefDescription}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
            <span className={`rounded px-1.5 py-0.5 font-semibold ${classMeta.badgeClass}`}>
              {classMeta.singular}
            </span>
            <span className="rounded bg-stone/60 px-1.5 py-0.5 font-medium text-ink-muted dark:bg-night-elevated dark:text-night-muted">
              {bird.order} › {bird.family}
            </span>
            {bird.alpineTier !== 'plaines' && bird.alpineTier !== 'erratique' && (
              <span className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-semibold ${alpineMeta.className}`}>
                <Mountain className="h-2.5 w-2.5" />
                {alpineMeta.badge}
              </span>
            )}
            {bird.presence.map((p) => (
              <span key={p} className={`rounded px-1.5 py-0.5 font-bold ${PRESENCE_META[p].className}`}>
                {p}
              </span>
            ))}
            <span className={`rounded px-1.5 py-0.5 font-mono font-semibold ${iucnFr.className}`}>
              {bird.iucnFrancePrimary}
            </span>
          </div>
        </div>
      </button>

      <div className="flex shrink-0 items-center justify-end gap-1.5">
        {bird.obsFrance > 0 && (
          <span className="mr-1 hidden text-xs text-ink-muted md:inline dark:text-night-muted">
            {bird.obsFrance.toLocaleString('fr-FR')} obs.
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleMastered(bird.id)}
          title="Maîtrisée"
          className={`rounded-lg p-1.5 ${progress.mastered ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' : 'text-ink-muted hover:bg-stone/60 dark:text-night-muted dark:hover:bg-night-elevated'}`}
        >
          <CheckCircle2 className="h-4 w-4" />
        </button>
        {observed && (
          <span className="rounded-lg bg-sky-100 p-1.5 text-glacier dark:bg-sky-900/50 dark:text-sky-300">
            <Eye className="h-4 w-4" />
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleFavorite(bird.id)}
          title="Favori"
          className={`rounded-lg p-1.5 ${progress.favorite ? 'bg-amber-100 text-ochre dark:bg-amber-900/40 dark:text-amber-300' : 'text-ink-muted hover:bg-stone/60 dark:text-night-muted dark:hover:bg-night-elevated'}`}
        >
          <Star className={`h-4 w-4 ${progress.favorite ? 'fill-current' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => toggleCompare(bird.id)}
          title="Comparer"
          className={`rounded-lg p-1.5 ${inCompare ? 'bg-ochre text-white' : 'text-ink-muted hover:bg-stone/60 dark:text-night-muted dark:hover:bg-night-elevated'}`}
        >
          <GitCompareArrows className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onOpen(bird)}
          className="rounded-lg bg-pine-soft px-2.5 py-1.5 text-xs font-semibold text-pine hover:bg-pine hover:text-white dark:bg-emerald-950/70 dark:text-emerald-300 dark:hover:bg-emerald-700 dark:hover:text-white"
        >
          Détails
        </button>
      </div>
    </div>
  );
};

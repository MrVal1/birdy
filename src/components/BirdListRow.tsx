import React from 'react';
import { CheckCircle2, Eye, GitCompareArrows, Star } from 'lucide-react';
import type { Bird } from '../types/bird';
import { ANIMAL_CLASS_META, IUCN_META, PRESENCE_META } from '../data/constants';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';

interface BirdListRowProps {
  bird: Bird;
  onOpen: (bird: Bird) => void;
}

export const BirdListRow: React.FC<BirdListRowProps> = ({ bird, onOpen }) => {
  const { getProgress, isObserved, toggleFavorite, toggleMastered, toggleCompare, compareIds } =
    useUserStore();
  const progress = getProgress(bird.id);
  const observed = isObserved(bird.id);
  const inCompare = compareIds.includes(bird.id);
  const iucnFr = IUCN_META[bird.iucnFrancePrimary] || IUCN_META.NE;
  const classMeta = ANIMAL_CLASS_META[bird.animalClass];

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-stone bg-card p-3 transition-colors hover:border-stone-deep sm:flex-row sm:items-center dark:border-night-border dark:bg-night-card dark:hover:border-emerald-800/70">
      <button
        type="button"
        onClick={() => onOpen(bird)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <BirdImage bird={bird} className="h-14 w-20 shrink-0 rounded-md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-2">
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
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted dark:text-night-muted">
            <span>
              {classMeta.singular} · {bird.order} › {bird.family}
            </span>
            {bird.alpineTier === 'specialiste' || bird.alpineTier === 'montagnard' ? (
              <span className="font-mono text-[10px] text-glacier dark:text-sky-400">
                · {bird.altitudeMin.toLocaleString('fr-FR')}–{bird.altitudeMax.toLocaleString('fr-FR')} m
              </span>
            ) : null}
            {bird.presence.map((p) => (
              <span key={p} className={`rounded px-1 py-0.2 font-mono text-[9px] font-semibold ${PRESENCE_META[p].className}`}>
                {p}
              </span>
            ))}
            <span className={`rounded px-1 py-0.2 font-mono text-[9px] font-semibold ${iucnFr.className}`}>
              {bird.iucnFrancePrimary}
            </span>
          </div>
        </div>
      </button>

      <div className="flex shrink-0 items-center justify-end gap-1">
        {bird.obsFrance > 0 && (
          <span className="mr-2 hidden font-mono text-[11px] text-ink-muted md:inline dark:text-night-muted">
            {bird.obsFrance.toLocaleString('fr-FR')} obs.
          </span>
        )}
        {observed && (
          <span className="rounded p-1 text-glacier dark:text-sky-400">
            <Eye className="h-3.5 w-3.5" />
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleMastered(bird.id)}
          title="Maîtrisée"
          className={`rounded p-1 ${progress.mastered ? 'text-pine dark:text-emerald-400' : 'text-ink-muted/70 hover:bg-stone/50 dark:text-night-muted dark:hover:bg-night-elevated'}`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => toggleFavorite(bird.id)}
          title="Favori"
          className={`rounded p-1 ${progress.favorite ? 'text-ochre dark:text-amber-300' : 'text-ink-muted/70 hover:bg-stone/50 dark:text-night-muted dark:hover:bg-night-elevated'}`}
        >
          <Star className={`h-3.5 w-3.5 ${progress.favorite ? 'fill-current' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => toggleCompare(bird.id)}
          title="Comparer"
          className={`rounded p-1 ${inCompare ? 'bg-ochre-soft text-ochre dark:bg-amber-950/60 dark:text-amber-300' : 'text-ink-muted/70 hover:bg-stone/50 dark:text-night-muted dark:hover:bg-night-elevated'}`}
        >
          <GitCompareArrows className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onOpen(bird)}
          className="ml-1 text-xs font-medium text-pine hover:underline dark:text-emerald-400"
        >
          Fiche →
        </button>
      </div>
    </div>
  );
};

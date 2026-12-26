import React from 'react';
import { CheckCircle2, Eye, GitCompareArrows, Star } from 'lucide-react';
import type { Bird } from '../types/bird';
import { ANIMAL_CLASS_META, IUCN_META, PRESENCE_META } from '../data/constants';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';

interface BirdCardProps {
  bird: Bird;
  onOpen: (bird: Bird) => void;
}

export const BirdCard: React.FC<BirdCardProps> = ({ bird, onOpen }) => {
  const { getProgress, isObserved, toggleFavorite, toggleMastered, toggleCompare, compareIds } =
    useUserStore();
  const progress = getProgress(bird.id);
  const observed = isObserved(bird.id);
  const inCompare = compareIds.includes(bird.id);
  const classMeta = ANIMAL_CLASS_META[bird.animalClass];
  const iucnFr = IUCN_META[bird.iucnFrancePrimary] || IUCN_META.NE;
  const isAlpine = bird.alpineTier === 'specialiste' || bird.alpineTier === 'montagnard';

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-stone bg-card transition-colors duration-150 hover:border-stone-deep dark:border-night-border dark:bg-night-card dark:hover:border-emerald-800/70">
      {/* Uncluttered photo */}
      <button
        type="button"
        onClick={() => onOpen(bird)}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-stone/30 text-left focus:outline-none dark:bg-night-elevated"
      >
        <BirdImage
          bird={bird}
          className="h-full w-full"
          imgClassName="object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span
          title={`Liste Rouge UICN France : ${iucnFr.label}`}
          className={`absolute top-2 right-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold opacity-90 ${iucnFr.className}`}
        >
          {bird.iucnFrancePrimary}
        </span>
      </button>

      {/* Editorial body */}
      <div className="flex flex-1 flex-col p-4">
        {/* Subtle middot metadata line */}
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-ink-muted dark:text-night-muted">
          <span className="truncate">
            {classMeta.singular} · {bird.family}
            {isAlpine ? ` · ${bird.altitudeMin.toLocaleString('fr-FR')}–${bird.altitudeMax.toLocaleString('fr-FR')} m` : ''}
          </span>
          {bird.presence.length > 0 && (
            <span className="flex shrink-0 items-center gap-1">
              {bird.presence.map((p) => (
                <span
                  key={p}
                  title={PRESENCE_META[p].label}
                  className={`rounded px-1 py-0.2 font-mono text-[9px] font-semibold ${PRESENCE_META[p].className}`}
                >
                  {PRESENCE_META[p].short}
                </span>
              ))}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpen(bird)}
          className="text-left focus:outline-none"
        >
          <h3 className="font-display text-lg leading-snug font-semibold text-ink transition-colors group-hover:text-pine dark:text-night-ink dark:group-hover:text-emerald-400">
            {bird.frenchName}
          </h3>
          <p className="text-xs italic text-ink-muted dark:text-night-muted">
            {bird.scientificName}
          </p>
        </button>

        <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
          {bird.briefDescription}
        </p>

        {/* Quiet hairline footer */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone/70 pt-2.5 dark:border-night-border">
          <button
            type="button"
            onClick={() => onOpen(bird)}
            className="text-xs font-medium text-pine transition-colors hover:underline dark:text-emerald-400"
          >
            Fiche →
          </button>

          <div className="flex items-center gap-0.5">
            {observed && (
              <span
                title="Espèce présente dans votre carnet d'observations"
                className="rounded p-1 text-glacier dark:text-sky-400"
              >
                <Eye className="h-3.5 w-3.5" />
              </span>
            )}
            <button
              type="button"
              onClick={() => toggleMastered(bird.id)}
              title={progress.mastered ? 'Retirer des espèces maîtrisées' : 'Marquer comme maîtrisée'}
              className={`rounded p-1 transition-colors ${
                progress.mastered
                  ? 'text-pine dark:text-emerald-400'
                  : 'text-ink-muted/70 hover:bg-stone/50 hover:text-ink dark:text-night-muted dark:hover:bg-night-elevated'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleFavorite(bird.id)}
              title={progress.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              className={`rounded p-1 transition-colors ${
                progress.favorite
                  ? 'text-ochre dark:text-amber-300'
                  : 'text-ink-muted/70 hover:bg-stone/50 hover:text-ink dark:text-night-muted dark:hover:bg-night-elevated'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${progress.favorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(bird.id)}
              title={inCompare ? 'Retirer du comparateur' : 'Ajouter au comparateur (max 3)'}
              className={`rounded p-1 transition-colors ${
                inCompare
                  ? 'bg-ochre-soft text-ochre dark:bg-amber-950/60 dark:text-amber-300'
                  : 'text-ink-muted/70 hover:bg-stone/50 hover:text-ink dark:text-night-muted dark:hover:bg-night-elevated'
              }`}
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

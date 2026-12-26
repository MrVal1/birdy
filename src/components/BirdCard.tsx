import React from 'react';
import {
  CheckCircle2,
  Eye,
  GitCompareArrows,
  Mountain,
  Star,
  Sparkles,
} from 'lucide-react';
import type { Bird } from '../types/bird';
import { ALPINE_TIER_META, ANIMAL_CLASS_META, IUCN_META, PRESENCE_META } from '../data/constants';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';

interface BirdCardProps {
  bird: Bird;
  onOpen: (bird: Bird) => void;
}

export const BirdCard: React.FC<BirdCardProps> = ({ bird, onOpen }) => {
  const { getProgress, isObserved, toggleFavorite, toggleMastered, toggleCompare, compareIds } = useUserStore();
  const progress = getProgress(bird.id);
  const observed = isObserved(bird.id);
  const inCompare = compareIds.includes(bird.id);
  const alpineMeta = ALPINE_TIER_META[bird.alpineTier];
  const classMeta = ANIMAL_CLASS_META[bird.animalClass];
  const iucnFr = IUCN_META[bird.iucnFrancePrimary] || IUCN_META.NE;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-stone bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-pine/35 hover:shadow-md dark:border-night-border dark:bg-night-card dark:hover:border-emerald-700/60">
      {/* Photo header */}
      <button
        type="button"
        onClick={() => onOpen(bird)}
        className="relative block aspect-[16/10] w-full overflow-hidden text-left focus:outline-none"
      >
        <BirdImage
          bird={bird}
          className="h-full w-full"
          imgClassName="object-cover object-center group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />

        {/* Top badges */}
        <div className="absolute top-2.5 right-2.5 left-2.5 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {bird.animalClass !== 'oiseau' && (
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm backdrop-blur-xs ${classMeta.badgeClass}`}
              >
                {classMeta.singular}
              </span>
            )}
            {bird.alpineTier !== 'plaines' && bird.alpineTier !== 'erratique' && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm ${alpineMeta.className}`}
              >
                <Mountain className="h-3 w-3" />
                {alpineMeta.badge}
              </span>
            )}
            {bird.alpineTier === 'erratique' && (
              <span className="inline-flex items-center rounded-full bg-amber-900/80 px-2 py-0.5 text-[10px] font-semibold text-amber-50 backdrop-blur-xs">
                Erratique
              </span>
            )}
            {bird.isCurated && (
              <span
                title="Fiche pédagogique enrichie"
                className="inline-flex items-center gap-0.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-ochre shadow-sm backdrop-blur-xs dark:bg-zinc-900/85"
              >
                <Sparkles className="h-2.5 w-2.5" />
                Complet
              </span>
            )}
          </div>

          <span
            title={`Liste Rouge UICN France : ${iucnFr.label}`}
            className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold shadow-sm ${iucnFr.className}`}
          >
            {bird.iucnFrancePrimary}
          </span>
        </div>

        {/* Bottom overlay altitude / obs */}
        <div className="absolute right-2.5 bottom-2 left-2.5 flex items-center justify-between text-[11px] font-medium text-white/95">
          <span className="truncate drop-shadow-xs">
            {bird.alpineTier === 'specialiste' || bird.alpineTier === 'montagnard'
              ? `${bird.altitudeMin.toLocaleString('fr-FR')}–${bird.altitudeMax.toLocaleString('fr-FR')} m`
              : bird.family}
          </span>
          {bird.obsFrance > 0 && (
            <span className="shrink-0 rounded-full bg-black/45 px-2 py-0.5 text-[10px] backdrop-blur-xs">
              {bird.obsFrance.toLocaleString('fr-FR')} obs.
            </span>
          )}
        </div>
      </button>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-start justify-between gap-2">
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
          <div className="flex shrink-0 items-center gap-1 pt-0.5">
            {bird.presence.map((p) => (
              <span
                key={p}
                title={PRESENCE_META[p].label}
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide ${PRESENCE_META[p].className}`}
              >
                {PRESENCE_META[p].short}
              </span>
            ))}
            {bird.presence.length === 0 && bird.animalClass === 'oiseau' && null}
          </div>
        </div>

        <p className="mb-3 line-clamp-3 flex-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
          {bird.briefDescription}
        </p>

        {/* Actions bar */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-stone/70 pt-3 dark:border-night-border">
          <button
            type="button"
            onClick={() => onOpen(bird)}
            className="inline-flex items-center gap-1 rounded-lg bg-pine-soft px-2.5 py-1.5 text-xs font-semibold text-pine transition-colors hover:bg-pine hover:text-white dark:bg-emerald-950/70 dark:text-emerald-300 dark:hover:bg-emerald-700 dark:hover:text-white"
          >
            Voir les détails
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleMastered(bird.id)}
              title={progress.mastered ? 'Retirer des espèces maîtrisées' : 'Marquer comme maîtrisée'}
              className={`rounded-lg p-1.5 transition-colors ${
                progress.mastered
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                  : 'text-ink-muted hover:bg-stone/60 hover:text-ink dark:text-night-muted dark:hover:bg-night-elevated'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
            </button>
            {observed && (
              <span
                title="Espèce présente dans votre carnet d'observations"
                className="rounded-lg bg-sky-100 p-1.5 text-glacier dark:bg-sky-900/50 dark:text-sky-300"
              >
                <Eye className="h-4 w-4" />
              </span>
            )}
            <button
              type="button"
              onClick={() => toggleFavorite(bird.id)}
              title={progress.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              className={`rounded-lg p-1.5 transition-colors ${
                progress.favorite
                  ? 'bg-amber-100 text-ochre dark:bg-amber-900/40 dark:text-amber-300'
                  : 'text-ink-muted hover:bg-stone/60 hover:text-ink dark:text-night-muted dark:hover:bg-night-elevated'
              }`}
            >
              <Star className={`h-4 w-4 ${progress.favorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(bird.id)}
              title={inCompare ? 'Retirer du comparateur' : 'Ajouter au comparateur (max 3)'}
              className={`rounded-lg p-1.5 transition-colors ${
                inCompare
                  ? 'bg-ochre text-white'
                  : 'text-ink-muted hover:bg-stone/60 hover:text-ink dark:text-night-muted dark:hover:bg-night-elevated'
              }`}
            >
              <GitCompareArrows className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

import React, { useMemo, useState } from 'react';
import { Compass, RotateCcw } from 'lucide-react';
import type {
  AltitudeBeltId,
  AnimalClass,
  Bird,
  BirdColor,
  HabitatId,
  SilhouetteId,
  SizeClass,
} from '../types/bird';
import {
  ALTITUDE_BELT_LABELS,
  ANIMAL_CLASS_META,
  COLOR_META,
  HABITAT_LABELS,
  SILHOUETTES_BY_CLASS,
  SILHOUETTE_LABELS,
  SIZE_CLASS_META,
} from '../data/constants';
import { useUserStore } from '../hooks/useUserStore';
import { BirdCard } from './BirdCard';

interface IdentifierWizardProps {
  birds: Bird[];
}

export const IdentifierWizard: React.FC<IdentifierWizardProps> = ({ birds }) => {
  const { openBirdDetail } = useUserStore();
  const [animalClass, setAnimalClass] = useState<AnimalClass | ''>('');
  const [zone, setZone] = useState<'all' | 'alps'>('alps');
  const [belt, setBelt] = useState<AltitudeBeltId | ''>('');
  const [habitat, setHabitat] = useState<HabitatId | ''>('');
  const [sizeClass, setSizeClass] = useState<SizeClass | ''>('');
  const [silhouette, setSilhouette] = useState<SilhouetteId | ''>('');
  const [colors, setColors] = useState<BirdColor[]>([]);

  const toggleColor = (c: BirdColor) => {
    setColors((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const reset = () => {
    setAnimalClass('');
    setZone('alps');
    setBelt('');
    setHabitat('');
    setSizeClass('');
    setSilhouette('');
    setColors([]);
  };

  const silhouetteOptions = animalClass
    ? SILHOUETTES_BY_CLASS[animalClass]
    : (Object.keys(SILHOUETTE_LABELS) as SilhouetteId[]);

  const matches = useMemo(() => {
    const scored = birds
      .filter((b) => {
        if (!b.isRegular) return false;
        if (animalClass && b.animalClass !== animalClass) return false;
        if (zone === 'alps' && !b.inAlps) return false;
        return true;
      })
      .map((bird) => {
        let score = 0;
        let maxPossible = 0;

        if (belt) {
          maxPossible += 3;
          if (bird.altitudeBelts.includes(belt)) score += 3;
        }
        if (habitat) {
          maxPossible += 3;
          if (bird.habitats.includes(habitat)) score += 3;
        }
        if (sizeClass) {
          maxPossible += 2;
          if (bird.sizeClass === sizeClass) score += 2;
        }
        if (silhouette) {
          maxPossible += 3;
          if (bird.silhouette === silhouette) score += 3;
        }
        if (colors.length > 0) {
          maxPossible += colors.length * 2;
          for (const c of colors) {
            if (bird.colors.includes(c)) score += 2;
          }
        }

        const pct = maxPossible > 0 ? Math.round((score / maxPossible) * 100) : 100;
        return { bird, score, pct, maxPossible };
      })
      .filter((item) => item.maxPossible === 0 || item.score > 0)
      .sort((a, b) => {
        if (b.pct !== a.pct) return b.pct - a.pct;
        if (b.score !== a.score) return b.score - a.score;
        return (b.bird.isCurated ? 1 : 0) - (a.bird.isCurated ? 1 : 0) || b.bird.obsFrance - a.bird.obsFrance;
      });

    return scored.slice(0, 36);
  }, [birds, animalClass, zone, belt, habitat, sizeClass, silhouette, colors]);

  const contextIds = useMemo(() => matches.map((m) => m.bird.id), [matches]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-stone bg-card p-6 shadow-xs sm:p-8 dark:border-night-border dark:bg-night-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-glacier-soft px-3 py-1 text-xs font-semibold text-glacier dark:bg-sky-950/60 dark:text-sky-200">
              <Compass className="h-3.5 w-3.5" />
              Clé d’identification interactive
            </div>
            <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl dark:text-night-ink">
              Quel est cet animal ?
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted dark:text-night-muted">
              Choisissez le groupe observé (oiseau, mammifère, reptile ou amphibien), le milieu, la
              taille et les couleurs : le guide classe instantanément les espèces probables.
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone bg-parchment px-3.5 py-2 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser
          </button>
        </div>

        <div className="mt-6 space-y-5">
          {/* 0. Classe animale */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-ink-muted">
              1. Type d’animal observé
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setAnimalClass('');
                  setSilhouette('');
                }}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  animalClass === ''
                    ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-night-bg'
                    : 'border-stone bg-parchment text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                }`}
              >
                Tous les groupes
              </button>
              {(['oiseau', 'mammifere', 'reptile', 'amphibien'] as AnimalClass[]).map((c) => {
                const meta = ANIMAL_CLASS_META[c];
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setAnimalClass(c);
                      setSilhouette('');
                    }}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      animalClass === c
                        ? meta.chipActiveClass
                        : 'border-stone bg-parchment text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                    }`}
                  >
                    {meta.singular}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. Zone & Altitude */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-ink-muted">
                2. Où êtes-vous ?
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'alps' as const, label: 'Dans les Alpes / Montagne' },
                  { id: 'all' as const, label: 'Partout en France' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setZone(opt.id)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      zone === opt.id
                        ? 'border-glacier bg-glacier text-white'
                        : 'border-stone bg-parchment text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-ink-muted">
                2. Étage altitudinal approximatif
              </label>
              <select
                value={belt}
                onChange={(e) => setBelt(e.target.value as AltitudeBeltId | '')}
                className="w-full rounded-xl border border-stone bg-parchment px-3 py-2.5 text-xs font-semibold text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
              >
                <option value="">Peu importe / Non précisé</option>
                {(Object.keys(ALTITUDE_BELT_LABELS) as AltitudeBeltId[]).map((k) => (
                  <option key={k} value={k}>
                    {ALTITUDE_BELT_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. Size */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-ink-muted">
              3. Taille relative observée
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {(Object.keys(SIZE_CLASS_META) as SizeClass[]).map((sz) => {
                const meta = SIZE_CLASS_META[sz];
                const active = sizeClass === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSizeClass((cur) => (cur === sz ? '' : sz))}
                    className={`rounded-xl border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                        : 'border-stone bg-parchment text-ink hover:border-pine/40 dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                    }`}
                  >
                    <div className="text-xs font-bold">{meta.label}</div>
                    <div className={`text-[10px] ${active ? 'text-white/85' : 'text-ink-muted dark:text-night-muted'}`}>
                      {meta.ref}
                    </div>
                    <div className={`mt-0.5 font-mono text-[10px] ${active ? 'text-white/80' : 'text-ink-muted'}`}>
                      {meta.cmRange}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Habitat & Silhouette */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-ink-muted">
                4. Milieu d’observation
              </label>
              <select
                value={habitat}
                onChange={(e) => setHabitat(e.target.value as HabitatId | '')}
                className="w-full rounded-xl border border-stone bg-parchment px-3 py-2.5 text-xs font-semibold text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
              >
                <option value="">Tous les milieux</option>
                {(Object.keys(HABITAT_LABELS) as HabitatId[]).map((h) => (
                  <option key={h} value={h}>
                    {HABITAT_LABELS[h]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-ink-muted">
                5. Silhouette générale
              </label>
              <select
                value={silhouette}
                onChange={(e) => setSilhouette(e.target.value as SilhouetteId | '')}
                className="w-full rounded-xl border border-stone bg-parchment px-3 py-2.5 text-xs font-semibold text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
              >
                <option value="">Toutes les silhouettes</option>
                {silhouetteOptions.map((s) => (
                  <option key={s} value={s}>
                    {SILHOUETTE_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 6. Colors */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-ink-muted">
              6. Couleurs dominantes vues (plusieurs choix possibles)
            </label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(COLOR_META) as BirdColor[]).map((c) => {
                const meta = COLOR_META[c];
                const active = colors.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleColor(c)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'border-pine bg-pine text-white shadow-xs dark:border-emerald-700 dark:bg-emerald-700'
                        : 'border-stone bg-parchment text-ink hover:border-pine/40 dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 rounded-full ${meta.border ? 'border border-zinc-400' : ''}`}
                      style={{ backgroundColor: meta.hex }}
                    />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
          Espèces correspondantes ({matches.length})
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map(({ bird, pct, maxPossible }) => (
            <div key={bird.id} className="relative">
              {maxPossible > 0 && (
                <div className="pointer-events-none absolute top-2.5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/75 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-xs">
                  {pct}% compatibilité
                </div>
              )}
              <BirdCard bird={bird} onOpen={(b) => openBirdDetail(b.id, contextIds)} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

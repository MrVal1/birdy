import React, { useMemo, useState } from 'react';
import { GitCompareArrows, Lightbulb, Plus, Trash2, X } from 'lucide-react';
import type { Bird, TaxonomyData } from '../types/bird';
import {
  ALTITUDE_BELT_LABELS,
  HABITAT_LABELS,
  IUCN_META,
  PRESENCE_META,
  normalizeText,
} from '../data/constants';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';
import { AudioPlayer } from './AudioPlayer';

interface ComparatorViewProps {
  birds: Bird[];
  byId: Map<string, Bird>;
  taxonomy: TaxonomyData;
}

function parseMaxNum(str: string | null): number {
  if (!str) return 0;
  const nums = str.replace(/\s/g, '').match(/\d+/g);
  if (!nums) return 0;
  return Math.max(...nums.map(Number));
}

export const ComparatorView: React.FC<ComparatorViewProps> = ({ birds, byId, taxonomy }) => {
  const { compareIds, setCompareList, toggleCompare, clearCompare, openBirdDetail } = useUserStore();
  const [search, setSearch] = useState('');

  const selectedBirds = useMemo(
    () => compareIds.map((id) => byId.get(id)).filter((b): b is Bird => Boolean(b)),
    [compareIds, byId]
  );

  const searchResults = useMemo(() => {
    const q = normalizeText(search);
    if (!q) return [];
    return birds
      .filter(
        (b) =>
          !compareIds.includes(b.id) &&
          (normalizeText(b.frenchName).includes(q) || normalizeText(b.scientificName).includes(q))
      )
      .slice(0, 6);
  }, [birds, search, compareIds]);

  const activeDuel = useMemo(() => {
    return taxonomy.confusionDuels.find((d) =>
      d.birdIds.length > 0 && d.birdIds.every((id) => compareIds.includes(id))
    );
  }, [taxonomy.confusionDuels, compareIds]);

  const maxAlt = Math.max(...selectedBirds.map((b) => b.altitudeMax), 1000);
  const maxSize = Math.max(...selectedBirds.map((b) => parseMaxNum(b.sizeCm)), 20);
  const maxWingspan = Math.max(...selectedBirds.map((b) => parseMaxNum(b.wingspanCm)), 30);
  const hasAnyWingspan = selectedBirds.some((b) => Boolean(b.wingspanCm));

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-3xl border border-stone bg-card p-6 shadow-xs sm:p-8 dark:border-night-border dark:bg-night-card">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-ochre-soft px-3 py-1 text-xs font-semibold text-ochre dark:bg-amber-950/50 dark:text-amber-300">
              <GitCompareArrows className="h-3.5 w-3.5" />
              Comparateur de sosies &amp; espèces proches
            </div>
            <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl dark:text-night-ink">
              Ne plus jamais les confondre
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted dark:text-night-muted">
              Comparez jusqu’à 3 espèces côte à côte (taille, envergure, altitude, critères et
              chants audio) ou lancez un duel classique ci-dessous.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="+ Ajouter une espèce à comparer..."
              disabled={compareIds.length >= 3}
              className="w-full rounded-xl border border-stone bg-parchment px-3.5 py-2.5 text-sm text-ink focus:border-pine focus:outline-none disabled:opacity-50 dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
            />
            {searchResults.length > 0 && (
              <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-stone bg-card shadow-lg dark:border-night-border dark:bg-night-card">
                {searchResults.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      toggleCompare(b.id);
                      setSearch('');
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs hover:bg-pine-soft dark:hover:bg-night-elevated"
                  >
                    <Plus className="h-3.5 w-3.5 text-pine" />
                    <span className="font-semibold text-ink dark:text-night-ink">{b.frenchName}</span>
                    <span className="ml-auto italic text-ink-muted">{b.family}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Active comparison table */}
      {selectedBirds.length > 0 && (
        <section className="space-y-4">
          {activeDuel && (
            <div className="rounded-2xl border border-amber-200 bg-ochre-soft/80 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
              <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ochre dark:text-amber-300">
                <Lightbulb className="h-4 w-4" />
                Clé rapide de différenciation — {activeDuel.title}
              </div>
              <p className="text-sm font-medium text-ink dark:text-night-ink">{activeDuel.keyRule}</p>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-ink dark:text-night-ink">
              Comparaison active ({selectedBirds.length}/3)
            </h2>
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Vider la sélection
            </button>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              selectedBirds.length === 1
                ? 'md:grid-cols-1'
                : selectedBirds.length === 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-3'
            }`}
          >
            {selectedBirds.map((bird) => {
              const iucnFr = IUCN_META[bird.iucnFrancePrimary] || IUCN_META.NE;
              const sVal = parseMaxNum(bird.sizeCm);
              const wVal = parseMaxNum(bird.wingspanCm);

              return (
                <div
                  key={bird.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-stone bg-card shadow-xs dark:border-night-border dark:bg-night-card"
                >
                  <div className="relative aspect-[16/10]">
                    <BirdImage bird={bird} eager className="h-full w-full" />
                    <button
                      type="button"
                      onClick={() => toggleCompare(bird.id)}
                      aria-label={`Retirer ${bird.frenchName}`}
                      className="absolute top-2.5 right-2.5 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col gap-4 p-5">
                    <div>
                      <button
                        type="button"
                        onClick={() => openBirdDetail(bird.id)}
                        className="text-left font-display text-xl font-semibold text-ink hover:text-pine hover:underline dark:text-night-ink"
                      >
                        {bird.frenchName}
                      </button>
                      <p className="text-xs italic text-ink-muted dark:text-night-muted">
                        {bird.scientificName} · {bird.family}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {bird.presence.map((p) => (
                          <span key={p} className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${PRESENCE_META[p].className}`}>
                            {p}
                          </span>
                        ))}
                        <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${iucnFr.className}`}>
                          UICN {bird.iucnFrancePrimary}
                        </span>
                      </div>
                    </div>

                    {/* Visual metric bars */}
                    <div className="space-y-2.5 rounded-xl bg-parchment/70 p-3 text-xs dark:bg-night-elevated">
                      <div>
                        <div className="mb-1 flex justify-between">
                          <span className="text-ink-muted">Taille</span>
                          <span className="font-mono font-semibold text-ink dark:text-night-ink">
                            {bird.sizeCm || '—'}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-stone dark:bg-night-border">
                          <div
                            className="h-full rounded-full bg-pine dark:bg-emerald-500"
                            style={{ width: `${sVal ? Math.max(10, (sVal / maxSize) * 100) : 0}%` }}
                          />
                        </div>
                      </div>
                      {hasAnyWingspan && (
                        <div>
                          <div className="mb-1 flex justify-between">
                            <span className="text-ink-muted">Envergure</span>
                            <span className="font-mono font-semibold text-ink dark:text-night-ink">
                              {bird.wingspanCm || '—'}
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-stone dark:bg-night-border">
                            <div
                              className="h-full rounded-full bg-ochre"
                              style={{ width: `${wVal ? Math.max(10, (wVal / maxWingspan) * 100) : 0}%` }}
                            />
                          </div>
                        </div>
                      )}
                      <div>
                        <div className="mb-1 flex justify-between">
                          <span className="text-ink-muted">Altitude max</span>
                          <span className="font-mono font-semibold text-glacier dark:text-sky-300">
                            {bird.altitudeMax.toLocaleString('fr-FR')} m
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-stone dark:bg-night-border">
                          <div
                            className="h-full rounded-full bg-glacier dark:bg-sky-400"
                            style={{ width: `${Math.max(10, (bird.altitudeMax / maxAlt) * 100)}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex justify-between pt-0.5">
                        <span className="text-ink-muted">Poids</span>
                        <span className="font-mono font-medium text-ink dark:text-night-ink">
                          {bird.weightG || '—'}
                        </span>
                      </div>
                    </div>

                    {/* Key marks */}
                    {bird.fieldMarks.length > 0 && (
                      <div>
                        <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-pine dark:text-emerald-300">
                          Critères visuels
                        </div>
                        <ul className="space-y-1 text-xs text-ink dark:text-night-ink">
                          {bird.fieldMarks.slice(0, 4).map((m, i) => (
                            <li key={i}>• {m}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Voice & habitats */}
                    <div className="space-y-2 text-xs">
                      {bird.voiceDesc && (
                        <div>
                          <span className="font-semibold text-ink dark:text-night-ink">Voix : </span>
                          <span className="text-ink-muted dark:text-night-muted">{bird.voiceDesc}</span>
                        </div>
                      )}
                      <div>
                        <span className="font-semibold text-ink dark:text-night-ink">Milieux : </span>
                        <span className="text-ink-muted dark:text-night-muted">
                          {bird.habitats.map((h) => HABITAT_LABELS[h]).join(', ')}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-ink dark:text-night-ink">Étages : </span>
                        <span className="text-ink-muted dark:text-night-muted">
                          {bird.altitudeBelts.map((b) => ALTITUDE_BELT_LABELS[b].split(' ')[0]).join(', ')}
                        </span>
                      </div>
                    </div>

                    {/* Quick audio */}
                    <div className="mt-auto pt-2">
                      <AudioPlayer bird={bird} compact />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Classic Duels library */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
            Bibliothèque de duels de confusions classiques ({taxonomy.confusionDuels.length})
          </h2>
          <p className="text-sm text-ink-muted dark:text-night-muted">
            Cliquez sur un duel pour charger instantanément les espèces côte à côte.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {taxonomy.confusionDuels.map((duel) => {
            const duelBirds = duel.birdIds
              .map((id) => byId.get(id))
              .filter((b): b is Bird => Boolean(b));
            return (
              <div
                key={duel.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-stone bg-card p-5 shadow-xs transition-all hover:border-ochre/60 dark:border-night-border dark:bg-night-card"
              >
                <div>
                  <span className="inline-block rounded-full bg-stone/70 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-muted dark:bg-night-elevated dark:text-night-muted">
                    {duel.category}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-semibold text-ink dark:text-night-ink">
                    {duel.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted dark:text-night-muted">{duel.summary}</p>
                  <p className="mt-2 rounded-xl bg-ochre-soft/65 px-3 py-2 text-xs font-medium text-ink dark:bg-amber-950/30 dark:text-amber-100">
                    <strong>Astuce :</strong> {duel.keyRule}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex -space-x-2">
                    {duelBirds.map((b) => (
                      <div
                        key={b.id}
                        className="h-10 w-10 overflow-hidden rounded-full border-2 border-card shadow-xs dark:border-night-card"
                        title={b.frenchName}
                      >
                        <BirdImage bird={b} className="h-full w-full" />
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCompareList(duel.birdIds);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="rounded-xl bg-pine px-3.5 py-2 text-xs font-semibold text-white hover:bg-pine-dark dark:bg-emerald-700"
                  >
                    Comparer ce duel
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

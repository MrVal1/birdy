import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, Mountain, Network } from 'lucide-react';
import type { AnimalClass, Bird, TaxonomyData } from '../types/bird';
import { ANIMAL_CLASS_META } from '../data/constants';
import { useUserStore } from '../hooks/useUserStore';

interface TaxonomyTreeViewProps {
  birds: Bird[];
  taxonomy: TaxonomyData;
  onExploreInAtlas: (order: string, family?: string) => void;
}

export const TaxonomyTreeView: React.FC<TaxonomyTreeViewProps> = ({
  birds,
  taxonomy,
  onExploreInAtlas,
}) => {
  const { getProgress } = useUserStore();
  const [classFilter, setClassFilter] = useState<AnimalClass | ''>('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    Passeriformes: true,
    Accipitriformes: true,
    Artiodactyla: true,
    Carnivora: true,
    Squamata: true,
    Anura: true,
  });

  const visibleOrders = classFilter
    ? taxonomy.orders.filter((o) => o.animalClass === classFilter)
    : taxonomy.orders;

  const toggle = (name: string) =>
    setExpanded((prev) => ({ ...prev, [name]: !prev[name] }));

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-stone bg-card p-6 shadow-xs sm:p-8 dark:border-night-border dark:bg-night-card">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-pine-soft px-3 py-1 text-xs font-semibold text-pine dark:bg-emerald-950/60 dark:text-emerald-300">
          <Network className="h-3.5 w-3.5" />
          Classification AviList 2026
        </div>
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl dark:text-night-ink">
          Arbre taxonomique : {taxonomy.stats.orders} ordres &amp; {taxonomy.stats.families} familles
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-ink-muted dark:text-night-muted">
          Comprendre les grands ordres et familles de vertébrés est la méthode la plus rapide pour
          progresser en identification naturelle. Suivez votre maîtrise et explorez chaque famille.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setClassFilter('')}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              classFilter === ''
                ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-night-bg'
                : 'border-stone bg-parchment text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
            }`}
          >
            Toutes les classes ({taxonomy.orders.length} ordres)
          </button>
          {(['oiseau', 'mammifere', 'reptile', 'amphibien'] as AnimalClass[]).map((c) => {
            const meta = ANIMAL_CLASS_META[c];
            const cnt = taxonomy.orders.filter((o) => o.animalClass === c).length;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setClassFilter(classFilter === c ? '' : c)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                  classFilter === c
                    ? meta.chipActiveClass
                    : 'border-stone bg-parchment text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                }`}
              >
                {meta.label} ({cnt})
              </button>
            );
          })}
        </div>
      </section>

      <div className="space-y-3">
        {visibleOrders.map((order) => {
          const isOpen = Boolean(expanded[order.name]);
          const orderBirds = birds.filter((b) => b.order === order.name);
          const mastered = orderBirds.filter((b) => getProgress(b.id).mastered).length;
          const pct = order.count > 0 ? Math.round((mastered / order.count) * 100) : 0;

          return (
            <div
              key={order.name}
              className="overflow-hidden rounded-2xl border border-stone bg-card shadow-xs dark:border-night-border dark:bg-night-card"
            >
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <button
                  type="button"
                  onClick={() => toggle(order.name)}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <span className="mt-1 text-ink-muted dark:text-night-muted">
                    {isOpen ? (
                      <ChevronDown className="h-4.5 w-4.5" />
                    ) : (
                      <ChevronRight className="h-4.5 w-4.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${ANIMAL_CLASS_META[order.animalClass].badgeClass}`}>
                        {ANIMAL_CLASS_META[order.animalClass].label}
                      </span>
                      <h2 className="font-display text-xl font-semibold text-ink dark:text-night-ink">
                        {order.fr}
                      </h2>
                      <span className="font-mono text-xs text-ink-muted dark:text-night-muted">
                        ({order.name})
                      </span>
                      <span className="rounded-full bg-stone/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-ink dark:bg-night-elevated dark:text-night-ink">
                        {order.count} esp.
                      </span>
                      {order.alpsCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-glacier-soft px-2 py-0.5 text-[10px] font-semibold text-glacier dark:bg-sky-950/60 dark:text-sky-200">
                          <Mountain className="h-2.5 w-2.5" />
                          {order.alpsCount} Alpes
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-pine dark:text-emerald-400">
                      {order.subtitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                      {order.description}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-4 pl-7 sm:pl-0">
                  <div className="w-28">
                    <div className="mb-1 flex justify-between text-[10px] text-ink-muted">
                      <span>Maîtrise</span>
                      <span className="font-mono font-semibold text-ink dark:text-night-ink">
                        {mastered}/{order.count}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-stone/70 dark:bg-night-elevated">
                      <div
                        className="h-full rounded-full bg-pine dark:bg-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onExploreInAtlas(order.name)}
                    className="inline-flex items-center gap-1 rounded-xl bg-pine-soft px-3 py-2 text-xs font-semibold text-pine hover:bg-pine hover:text-white dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-700"
                  >
                    Atlas
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="grid grid-cols-1 gap-2.5 border-t border-stone/70 bg-parchment/50 p-4 sm:grid-cols-2 lg:grid-cols-3 dark:border-night-border dark:bg-night-elevated/40">
                  {order.families.map((fam) => {
                    const famBirds = orderBirds.filter((b) => b.family === fam.name);
                    const famMastered = famBirds.filter((b) => getProgress(b.id).mastered).length;
                    return (
                      <button
                        key={fam.name}
                        type="button"
                        onClick={() => onExploreInAtlas(order.name, fam.name)}
                        className="flex flex-col justify-between rounded-xl border border-stone bg-card p-3.5 text-left transition-colors hover:border-pine dark:border-night-border dark:bg-night-card dark:hover:border-emerald-600"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-pine dark:text-emerald-400">
                              {fam.name}
                            </span>
                            <span className="rounded bg-stone/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink dark:bg-night-elevated dark:text-night-ink">
                              {fam.count}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-ink dark:text-night-ink">
                            {fam.fr}
                          </div>
                          {fam.description && (
                            <p className="mt-1 line-clamp-2 text-[11px] text-ink-muted dark:text-night-muted">
                              {fam.description}
                            </p>
                          )}
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-[10px] text-ink-muted dark:text-night-muted">
                          <span>{fam.alpsCount} Alpes</span>
                          <span>{famMastered}/{fam.count} maîtrisées</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

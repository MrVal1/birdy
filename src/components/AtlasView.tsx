import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  LayoutGrid,
  List,
  Loader2,
  Network,
  SlidersHorizontal,
} from 'lucide-react';
import type { AnimalClass, Bird, FilterState, PresetKey, TaxonomyData } from '../types/bird';
import type { IndexedBird } from '../hooks/useBirdsData';
import {
  ANIMAL_CLASS_META,
  IUCN_META,
  MONTH_LABELS_FULL,
  SEASONAL_HINTS,
  normalizeText,
} from '../data/constants';
import { scoreFuzzyMatch } from '../utils/fuzzySearch';
import { useUserStore } from '../hooks/useUserStore';
import { FilterSidebar } from './FilterSidebar';
import { BirdCard } from './BirdCard';
import { BirdListRow } from './BirdListRow';
import { SpeciesOfTheDay } from './SpeciesOfTheDay';

const TaxonomyTreeView = React.lazy(() =>
  import('./TaxonomyTreeView').then((m) => ({ default: m.TaxonomyTreeView }))
);

interface AtlasViewProps {
  birds: Bird[];
  indexed: IndexedBird[];
  taxonomy: TaxonomyData;
  filters: FilterState;
  onUpdateFilters: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onJumpToTaxonomy: (order: string, family?: string) => void;
  onNavigate: (view: 'alps' | 'alps_briefing' | 'tracking' | 'learn' | 'identify') => void;
}

const PAGE_SIZE = 36;

export const AtlasView: React.FC<AtlasViewProps> = ({
  birds,
  indexed,
  taxonomy,
  filters,
  onUpdateFilters,
  onResetFilters,
  onJumpToTaxonomy,
  onNavigate,
}) => {
  const { getProgress, isObserved, openBirdDetail, dueCount, masteredCount } = useUserStore();
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'orders'>('grid');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filters]);

  const currentMonth = new Date().getMonth() + 1;

  const filteredBirds = useMemo<Bird[]>(() => {
    const qNorm = normalizeText(filters.query);
    const now = Date.now();

    const matched: { bird: Bird; fuzzyScore: number }[] = [];
    for (const { bird, nameNorm, sciNorm, searchBlob } of indexed) {
      if (filters.animalClass && bird.animalClass !== filters.animalClass) continue;
      if (filters.onlyThisMonth && !(bird.isRegular && bird.activeMonths?.includes(currentMonth))) {
        continue;
      }
      if (filters.preset === 'regular' && !bird.isRegular) continue;
      if (filters.preset === 'alps' && !bird.inAlps) continue;
      if (
        filters.preset === 'alpine_specialists' &&
        bird.alpineTier !== 'specialiste' &&
        bird.alpineTier !== 'montagnard'
      ) {
        continue;
      }
      if (filters.preset === 'beginner' && bird.difficulty !== 'debutant') continue;

      let fScore = 0;
      if (qNorm) {
        fScore = scoreFuzzyMatch(qNorm, nameNorm, sciNorm, searchBlob);
        if (fScore < 0) continue;
      }

      if (filters.order && bird.order !== filters.order) continue;
      if (filters.family && bird.family !== filters.family) continue;
      if (filters.altitudeBelt && !bird.altitudeBelts.includes(filters.altitudeBelt)) continue;
      if (filters.habitat && !bird.habitats.includes(filters.habitat)) continue;
      if (filters.silhouette && bird.silhouette !== filters.silhouette) continue;
      if (filters.presence && !bird.presence.includes(filters.presence)) continue;
      if (filters.biogeo && bird.biogeoStatus !== filters.biogeo) continue;
      if (filters.iucnFrance && bird.iucnFrancePrimary !== filters.iucnFrance) continue;
      if (filters.difficulty && bird.difficulty !== filters.difficulty) continue;

      if (filters.personal) {
        const p = getProgress(bird.id);
        if (filters.personal === 'curated' && !bird.isCurated) continue;
        if (filters.personal === 'mastered' && !p.mastered) continue;
        if (filters.personal === 'unmastered' && p.mastered) continue;
        if (filters.personal === 'favorites' && !p.favorite) continue;
        if (filters.personal === 'observed' && !isObserved(bird.id)) continue;
        if (filters.personal === 'due' && !(p.nextReview > 0 && p.nextReview <= now && !p.mastered)) {
          continue;
        }
      }
      matched.push({ bird, fuzzyScore: fScore });
    }

    matched.sort((ma, mb) => {
      if (qNorm && ma.fuzzyScore !== mb.fuzzyScore) {
        return ma.fuzzyScore - mb.fuzzyScore;
      }
      const a = ma.bird;
      const b = mb.bird;
      switch (filters.sort) {
        case 'obs_fr':
          return b.obsFrance - a.obsFrance || a.frenchName.localeCompare(b.frenchName, 'fr');
        case 'obs_alps':
          return b.obsAlps - a.obsAlps || (b.isCurated ? 1 : 0) - (a.isCurated ? 1 : 0);
        case 'taxonomic':
          return a.taxonomicOrderIndex - b.taxonomicOrderIndex;
        case 'name_fr':
          return a.frenchName.localeCompare(b.frenchName, 'fr');
        case 'name_sci':
          return a.scientificName.localeCompare(b.scientificName);
        case 'altitude':
          return b.altitudeMax - a.altitudeMax || b.obsAlps - a.obsAlps;
        case 'iucn': {
          const ra = IUCN_META[a.iucnFrancePrimary]?.rank ?? 0;
          const rb = IUCN_META[b.iucnFrancePrimary]?.rank ?? 0;
          return rb - ra || b.obsFrance - a.obsFrance;
        }
        default:
          return 0;
      }
    });

    return matched.map((m) => m.bird);
  }, [indexed, filters, getProgress, isObserved, currentMonth]);

  const contextIds = useMemo(() => filteredBirds.map((b) => b.id), [filteredBirds]);
  const visibleBirds = filteredBirds.slice(0, visibleCount);

  const activeFilterCount = [
    filters.query,
    filters.animalClass,
    filters.order,
    filters.family,
    filters.altitudeBelt,
    filters.habitat,
    filters.silhouette,
    filters.presence,
    filters.biogeo,
    filters.iucnFrance,
    filters.difficulty,
    filters.personal,
    filters.onlyThisMonth ? '1' : '',
  ].filter(Boolean).length;

  const classScopedIndexed = useMemo(
    () =>
      filters.animalClass
        ? indexed.filter((i) => i.bird.animalClass === filters.animalClass)
        : indexed,
    [indexed, filters.animalClass]
  );

  const presets: { key: PresetKey; label: string; count: number }[] = [
    { key: 'all', label: 'Toutes', count: classScopedIndexed.length },
    { key: 'regular', label: 'Régulières FR', count: classScopedIndexed.filter((i) => i.bird.isRegular).length },
    { key: 'alps', label: 'Présentes Alpes', count: classScopedIndexed.filter((i) => i.bird.inAlps).length },
    {
      key: 'alpine_specialists',
      label: 'Spécialistes Alpes',
      count: classScopedIndexed.filter(
        (i) => i.bird.alpineTier === 'specialiste' || i.bird.alpineTier === 'montagnard'
      ).length,
    },
    { key: 'beginner', label: 'Incontournables', count: classScopedIndexed.filter((i) => i.bird.difficulty === 'debutant').length },
  ];

  return (
    <div className="space-y-6">
      {/* Editorial masthead directly on parchment */}
      <header className="border-b border-stone pb-5 dark:border-night-border">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-pine dark:text-emerald-400">
              Atlas de terrain · France métropolitaine &amp; Alpes
            </div>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl dark:text-night-ink">
              Répertoire de la faune
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted dark:text-night-muted">
              {taxonomy.stats.total} espèces réparties en {taxonomy.stats.orders} ordres et{' '}
              {taxonomy.stats.families} familles — dont {taxonomy.stats.inAlps} observées dans les
              Alpes françaises ({taxonomy.stats.alpineSpecialists} spécialistes ou montagnardes).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <div className="flex items-baseline gap-1.5 font-mono text-ink-muted dark:text-night-muted">
              <span className="text-base font-semibold text-ink dark:text-night-ink">{masteredCount}</span>
              <span>maîtrisées</span>
              {dueCount > 0 && (
                <>
                  <span className="opacity-40">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('learn')}
                    className="text-glacier hover:underline dark:text-sky-400"
                  >
                    {dueCount} à revoir
                  </button>
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('alps_briefing')}
                className="rounded-lg border border-stone bg-card px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-pine hover:text-pine dark:border-night-border dark:bg-night-card dark:text-night-ink"
              >
                Briefing rando
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tracking')}
                className="rounded-lg border border-stone bg-card px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-pine hover:text-pine dark:border-night-border dark:bg-night-card dark:text-night-ink"
              >
                Pistage &amp; Affût
              </button>
              <button
                type="button"
                onClick={() => onNavigate('alps')}
                className="rounded-lg border border-stone bg-card px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-glacier hover:text-glacier dark:border-night-border dark:bg-night-card dark:text-night-ink"
              >
                Transect alpin
              </button>
              <button
                type="button"
                onClick={() => onNavigate('identify')}
                className="rounded-lg bg-pine px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-pine-dark dark:bg-emerald-700"
              >
                Identifier
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Espèce du jour */}
      <SpeciesOfTheDay birds={birds} />

      {/* Class tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onUpdateFilters({ animalClass: '', order: '', family: '', silhouette: '', presence: '' })}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
            filters.animalClass === ''
              ? 'border-ink bg-ink text-parchment dark:border-night-ink dark:bg-night-ink dark:text-night-bg'
              : 'border-stone bg-card text-ink hover:border-stone-deep dark:border-night-border dark:bg-night-card dark:text-night-ink'
          }`}
        >
          <span>Toute la faune</span>
          <span className="font-mono text-[11px] opacity-70">{taxonomy.stats.total}</span>
        </button>
        {(['oiseau', 'mammifere', 'reptile', 'amphibien', 'poisson', 'papillon'] as AnimalClass[]).map((cls) => {
          const meta = ANIMAL_CLASS_META[cls];
          const active = filters.animalClass === cls;
          return (
            <button
              key={cls}
              type="button"
              onClick={() =>
                onUpdateFilters({
                  animalClass: active ? '' : cls,
                  order: '',
                  family: '',
                  silhouette: '',
                  presence: '',
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                active
                  ? meta.chipActiveClass
                  : 'border-stone bg-card text-ink hover:border-stone-deep dark:border-night-border dark:bg-night-card dark:text-night-ink'
              }`}
            >
              <span>{meta.label}</span>
              <span className="font-mono text-[11px] opacity-75">{taxonomy.stats.byClass[cls]}</span>
            </button>
          );
        })}
      </div>

      {/* Presets + seasonal filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onUpdateFilters({ onlyThisMonth: !filters.onlyThisMonth })}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
            filters.onlyThisMonth
              ? 'border-[#8a5422] bg-[#8a5422] text-white'
              : 'border-stone bg-transparent text-[#6d451d] hover:bg-ochre-soft/60 dark:border-amber-900/60 dark:text-amber-200'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>En {MONTH_LABELS_FULL[currentMonth - 1]}</span>
        </button>
        <span className="mx-1 h-4 w-px bg-stone dark:bg-night-border" />
        {presets.map((p) => {
          const active = filters.preset === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => onUpdateFilters({ preset: p.key })}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'border-pine bg-pine-soft text-pine dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-transparent text-ink-muted hover:border-stone hover:text-ink dark:text-night-muted dark:hover:border-night-border'
              }`}
            >
              <span>{p.label}</span>
              <span className="font-mono text-[10px] opacity-70">{p.count}</span>
            </button>
          );
        })}
      </div>

      {filters.onlyThisMonth && (
        <div className="flex items-start gap-2.5 border-l-2 border-[#8a5422] bg-ochre-soft/50 px-4 py-2.5 text-xs leading-relaxed text-ink dark:border-amber-700 dark:bg-amber-950/25 dark:text-amber-100">
          <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8a5422] dark:text-amber-300" />
          <div>
            <strong>{MONTH_LABELS_FULL[currentMonth - 1]} :</strong> {SEASONAL_HINTS[currentMonth]}
          </div>
        </div>
      )}

      {/* Main layout: Sidebar + Content */}
      <div className="flex gap-6">
        {viewMode !== 'orders' && (
          <FilterSidebar
            filters={filters}
            orders={taxonomy.orders}
            onChange={onUpdateFilters}
            onReset={onResetFilters}
            searchInputRef={searchRef}
            activeCount={activeFilterCount}
            mobileOpen={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
          />
        )}

        <div className="min-w-0 flex-1 space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone pb-3 dark:border-night-border">
            <div className="flex items-center gap-2.5">
              {viewMode !== 'orders' && (
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-stone bg-card px-2.5 py-1 text-xs font-medium text-ink lg:hidden dark:border-night-border dark:bg-night-card dark:text-night-ink"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filtres
                  {activeFilterCount > 0 && (
                    <span className="font-mono text-[10px] text-pine dark:text-emerald-400">
                      ({activeFilterCount})
                    </span>
                  )}
                </button>
              )}
              <div className="text-xs text-ink-muted sm:text-sm dark:text-night-muted">
                {viewMode === 'orders' ? (
                  <span>
                    <span className="font-mono font-medium text-ink dark:text-night-ink">
                      {taxonomy.stats.orders}
                    </span>{' '}
                    ordres ·{' '}
                    <span className="font-mono font-medium text-ink dark:text-night-ink">
                      {taxonomy.stats.families}
                    </span>{' '}
                    familles
                  </span>
                ) : (
                  <>
                    <span className="font-mono font-medium text-ink dark:text-night-ink">
                      {filteredBirds.length}
                    </span>{' '}
                    {filteredBirds.length > 1 ? 'espèces' : 'espèce'}
                    {filters.order && (
                      <span className="ml-2 rounded bg-pine-soft px-1.5 py-0.5 text-xs font-medium text-pine dark:bg-emerald-950/60 dark:text-emerald-300">
                        {filters.order}
                      </span>
                    )}
                    {filters.family && (
                      <span className="ml-1 rounded bg-glacier-soft px-1.5 py-0.5 text-xs font-medium text-glacier dark:bg-sky-950/60 dark:text-sky-300">
                        {filters.family}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-0.5 rounded-lg border border-stone bg-card p-0.5 dark:border-night-border dark:bg-night-card">
              {[
                { id: 'grid' as const, label: 'Grille', icon: LayoutGrid },
                { id: 'list' as const, label: 'Liste', icon: List },
                { id: 'orders' as const, label: 'Ordres', icon: Network },
              ].map((m) => {
                const Icon = m.icon;
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-ink text-parchment dark:bg-night-ink dark:text-night-bg'
                        : 'text-ink-muted hover:text-ink dark:text-night-muted'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {viewMode === 'orders' ? (
            <Suspense
              fallback={
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-ink-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-pine" />
                  Chargement de la taxonomie…
                </div>
              }
            >
              <TaxonomyTreeView
                birds={birds}
                taxonomy={taxonomy}
                embedded
                onExploreInAtlas={(order, family) => {
                  onJumpToTaxonomy(order, family);
                  setViewMode('grid');
                }}
              />
            </Suspense>
          ) : filteredBirds.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-deep bg-card p-12 text-center dark:border-night-border dark:bg-night-card">
              <p className="font-display text-xl font-semibold text-ink dark:text-night-ink">
                Aucune espèce ne correspond à vos filtres
              </p>
              <p className="mt-1.5 text-sm text-ink-muted dark:text-night-muted">
                Élargissez la recherche ou revenez au preset « Toutes ».
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-4 rounded-lg bg-pine px-4 py-2 text-xs font-medium text-white hover:bg-pine-dark dark:bg-emerald-700"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleBirds.map((bird) => (
                <BirdCard
                  key={bird.id}
                  bird={bird}
                  onOpen={(b) => openBirdDetail(b.id, contextIds)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {visibleBirds.map((bird) => (
                <BirdListRow
                  key={bird.id}
                  bird={bird}
                  onOpen={(b) => openBirdDetail(b.id, contextIds)}
                />
              ))}
            </div>
          )}

          {viewMode !== 'orders' && visibleCount < filteredBirds.length && (
            <div className="flex flex-col items-center gap-2 pt-3 pb-4">
              <p className="text-xs text-ink-muted dark:text-night-muted">
                {visibleBirds.length} sur {filteredBirds.length} espèces affichées
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone bg-card px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-pine hover:text-pine dark:border-night-border dark:bg-night-card dark:text-night-ink"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                Afficher {Math.min(PAGE_SIZE, filteredBirds.length - visibleCount)} supplémentaires
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

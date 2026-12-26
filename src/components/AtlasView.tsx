import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  GraduationCap,
  LayoutGrid,
  List,
  Mountain,
  SlidersHorizontal,
  Sparkles,
  Compass,
} from 'lucide-react';
import type { AnimalClass, Bird, FilterState, PresetKey, TaxonomyData } from '../types/bird';
import type { IndexedBird } from '../hooks/useBirdsData';
import { ANIMAL_CLASS_META, IUCN_META, normalizeText } from '../data/constants';
import { useUserStore } from '../hooks/useUserStore';
import { FilterSidebar } from './FilterSidebar';
import { BirdCard } from './BirdCard';
import { BirdListRow } from './BirdListRow';

interface AtlasViewProps {
  indexed: IndexedBird[];
  taxonomy: TaxonomyData;
  filters: FilterState;
  onUpdateFilters: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onNavigate: (view: 'alps' | 'learn' | 'identify') => void;
}

const PAGE_SIZE = 36;

export const AtlasView: React.FC<AtlasViewProps> = ({
  indexed,
  taxonomy,
  filters,
  onUpdateFilters,
  onResetFilters,
  onNavigate,
}) => {
  const { getProgress, isObserved, openBirdDetail, dueCount, masteredCount } = useUserStore();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Raccourci clavier `/` pour focaliser la recherche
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

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filters]);

  const filteredBirds = useMemo<Bird[]>(() => {
    const qNorm = normalizeText(filters.query);
    const now = Date.now();

    const list = indexed
      .filter(({ bird, searchBlob }) => {
        if (filters.animalClass && bird.animalClass !== filters.animalClass) return false;
        if (filters.preset === 'regular' && !bird.isRegular) return false;
        if (filters.preset === 'alps' && !bird.inAlps) return false;
        if (
          filters.preset === 'alpine_specialists' &&
          bird.alpineTier !== 'specialiste' &&
          bird.alpineTier !== 'montagnard'
        ) {
          return false;
        }
        if (filters.preset === 'beginner' && bird.difficulty !== 'debutant') return false;

        if (qNorm && !searchBlob.includes(qNorm)) return false;
        if (filters.order && bird.order !== filters.order) return false;
        if (filters.family && bird.family !== filters.family) return false;
        if (filters.altitudeBelt && !bird.altitudeBelts.includes(filters.altitudeBelt)) return false;
        if (filters.habitat && !bird.habitats.includes(filters.habitat)) return false;
        if (filters.silhouette && bird.silhouette !== filters.silhouette) return false;
        if (filters.presence && !bird.presence.includes(filters.presence)) return false;
        if (filters.biogeo && bird.biogeoStatus !== filters.biogeo) return false;
        if (filters.iucnFrance && bird.iucnFrancePrimary !== filters.iucnFrance) return false;
        if (filters.difficulty && bird.difficulty !== filters.difficulty) return false;

        if (filters.personal) {
          const p = getProgress(bird.id);
          if (filters.personal === 'curated' && !bird.isCurated) return false;
          if (filters.personal === 'mastered' && !p.mastered) return false;
          if (filters.personal === 'unmastered' && p.mastered) return false;
          if (filters.personal === 'favorites' && !p.favorite) return false;
          if (filters.personal === 'observed' && !isObserved(bird.id)) return false;
          if (filters.personal === 'due' && !(p.nextReview > 0 && p.nextReview <= now && !p.mastered)) {
            return false;
          }
        }
        return true;
      })
      .map((item) => item.bird);

    // Sort
    list.sort((a, b) => {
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

    return list;
  }, [indexed, filters, getProgress, isObserved]);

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
  ].filter(Boolean).length;

  const classScopedIndexed = useMemo(
    () =>
      filters.animalClass
        ? indexed.filter((i) => i.bird.animalClass === filters.animalClass)
        : indexed,
    [indexed, filters.animalClass]
  );

  const presets: { key: PresetKey; label: string; count: number; accent?: boolean }[] = [
    { key: 'all', label: 'Toutes les espèces', count: classScopedIndexed.length },
    { key: 'regular', label: 'Régulières en France', count: classScopedIndexed.filter((i) => i.bird.isRegular).length },
    { key: 'alps', label: 'Présentes dans les Alpes', count: classScopedIndexed.filter((i) => i.bird.inAlps).length },
    {
      key: 'alpine_specialists',
      label: 'Spécialistes Alpes & Montagne',
      count: classScopedIndexed.filter(
        (i) => i.bird.alpineTier === 'specialiste' || i.bird.alpineTier === 'montagnard'
      ).length,
      accent: true,
    },
    { key: 'beginner', label: 'Incontournables (Débutant)', count: classScopedIndexed.filter((i) => i.bird.difficulty === 'debutant').length },
  ];

  return (
    <div className="space-y-6">
      {/* Compact editorial hero */}
      <section className="relative overflow-hidden rounded-3xl border border-stone bg-gradient-to-br from-[#1b3a30] via-[#1f5c4a] to-[#264b68] p-6 text-white shadow-sm sm:p-8">
        {/* Decorative subtle alpine ridge SVG */}
        <svg
          viewBox="0 0 1200 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-32 w-full opacity-15"
          aria-hidden="true"
        >
          <path d="M0,220 L0,160 L140,105 L240,145 L380,68 L510,130 L660,42 L800,118 L940,58 L1080,122 L1200,82 L1200,220 Z" fill="white" />
          <path d="M0,220 L0,185 L180,138 L320,170 L470,112 L640,158 L790,102 L960,152 L1110,115 L1200,148 L1200,220 Z" fill="white" opacity="0.6" />
        </svg>

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-emerald-50 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Atlas officiel · Oiseaux, Mammifères, Reptiles &amp; Amphibiens
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Toute la faune de France &amp; des Alpes
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-emerald-50/90 sm:text-base">
              Explorez les <strong>{taxonomy.stats.total} espèces</strong> de vertébrés terrestres de
              France métropolitaine : <strong>{taxonomy.stats.byClass.oiseau} oiseaux</strong>,{' '}
              <strong>{taxonomy.stats.byClass.mammifere} mammifères</strong>,{' '}
              <strong>{taxonomy.stats.byClass.reptile} reptiles</strong> et{' '}
              <strong>{taxonomy.stats.byClass.amphibien} amphibiens</strong> — dont{' '}
              <strong>{taxonomy.stats.inAlps} observées dans les Alpes</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('alps')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-pine shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <Mountain className="h-4 w-4 text-glacier" />
              Transect alpin
            </button>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
            >
              <GraduationCap className="h-4 w-4 text-amber-300" />
              Apprendre {dueCount > 0 ? `(${dueCount} à revoir)` : ''}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('identify')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
            >
              <Compass className="h-4 w-4" />
              Identifier
            </button>
          </div>
        </div>

        {/* Mini KPI strip */}
        <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 sm:grid-cols-4 lg:max-w-3xl">
          <div>
            <div className="font-mono text-xl font-semibold">{taxonomy.stats.total}</div>
            <div className="text-[11px] text-emerald-100/80">Espèces répertoriées</div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold">{taxonomy.stats.alpineSpecialists}</div>
            <div className="text-[11px] text-emerald-100/80">Alpins &amp; montagnards</div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold">
              {taxonomy.stats.orders} <span className="text-sm font-normal opacity-75">/ {taxonomy.stats.families}</span>
            </div>
            <div className="text-[11px] text-emerald-100/80">Ordres / Familles</div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold">{masteredCount}</div>
            <div className="text-[11px] text-emerald-100/80">Espèces maîtrisées</div>
          </div>
        </div>
      </section>

      {/* Sélecteur rapide de classe animale */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onUpdateFilters({ animalClass: '', order: '', family: '', silhouette: '', presence: '' })}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
            filters.animalClass === ''
              ? 'border-ink bg-ink text-white shadow-sm dark:border-white dark:bg-white dark:text-night-bg'
              : 'border-stone bg-card text-ink hover:border-ink/40 dark:border-night-border dark:bg-night-card dark:text-night-ink'
          }`}
        >
          <span>Toute la faune</span>
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
              filters.animalClass === ''
                ? 'bg-white/25 text-white dark:bg-black/15 dark:text-night-bg'
                : 'bg-stone/70 text-ink-muted dark:bg-night-elevated dark:text-night-muted'
            }`}
          >
            {taxonomy.stats.total}
          </span>
        </button>
        {(['oiseau', 'mammifere', 'reptile', 'amphibien'] as AnimalClass[]).map((cls) => {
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
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                active
                  ? `${meta.chipActiveClass} shadow-sm`
                  : 'border-stone bg-card text-ink hover:border-pine/40 dark:border-night-border dark:bg-night-card dark:text-night-ink'
              }`}
            >
              <span>{meta.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  active ? 'bg-white/25 text-white' : 'bg-stone/70 text-ink-muted dark:bg-night-elevated dark:text-night-muted'
                }`}
              >
                {taxonomy.stats.byClass[cls]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Preset pills */}
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((p) => {
          const active = filters.preset === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => onUpdateFilters({ preset: p.key })}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                active
                  ? p.accent
                    ? 'border-glacier bg-glacier text-white shadow-sm'
                    : 'border-pine bg-pine text-white shadow-sm dark:border-emerald-700 dark:bg-emerald-700'
                  : 'border-stone bg-card text-ink hover:border-pine/40 dark:border-night-border dark:bg-night-card dark:text-night-ink'
              }`}
            >
              {p.accent && <Mountain className="h-3.5 w-3.5" />}
              <span>{p.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-stone/70 text-ink-muted dark:bg-night-elevated dark:text-night-muted'
                }`}
              >
                {p.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main layout: Sidebar + Grid */}
      <div className="flex gap-6">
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

        <div className="min-w-0 flex-1 space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone bg-card px-4 py-3 dark:border-night-border dark:bg-night-card">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone bg-parchment px-3 py-1.5 text-xs font-semibold text-ink lg:hidden dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filtres
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-pine px-1.5 py-0.2 text-[10px] text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <div className="text-sm text-ink-muted dark:text-night-muted">
                <span className="font-mono font-semibold text-ink dark:text-night-ink">
                  {filteredBirds.length}
                </span>{' '}
                {filteredBirds.length > 1 ? 'espèces trouvées' : 'espèce trouvée'}
                {filters.order && (
                  <span className="ml-2 inline-flex items-center rounded-md bg-pine-soft px-2 py-0.5 text-xs font-medium text-pine dark:bg-emerald-950/60 dark:text-emerald-300">
                    {filters.order}
                  </span>
                )}
                {filters.family && (
                  <span className="ml-1 inline-flex items-center rounded-md bg-glacier-soft px-2 py-0.5 text-xs font-medium text-glacier dark:bg-sky-950/60 dark:text-sky-300">
                    {filters.family}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-stone bg-parchment p-1 dark:border-night-border dark:bg-night-elevated">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-card text-ink shadow-xs dark:bg-night-card dark:text-night-ink'
                    : 'text-ink-muted hover:text-ink dark:text-night-muted'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grille
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === 'list'
                    ? 'bg-card text-ink shadow-xs dark:bg-night-card dark:text-night-ink'
                    : 'text-ink-muted hover:text-ink dark:text-night-muted'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Liste
              </button>
            </div>
          </div>

          {/* Empty state */}
          {filteredBirds.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-deep bg-card p-12 text-center dark:border-night-border dark:bg-night-card">
              <p className="font-display text-xl font-semibold text-ink dark:text-night-ink">
                Aucune espèce ne correspond à vos filtres
              </p>
              <p className="mt-2 text-sm text-ink-muted dark:text-night-muted">
                Essayez d’élargir la recherche ou de revenir au preset « Toutes les espèces ».
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-4 rounded-xl bg-pine px-4 py-2 text-sm font-semibold text-white hover:bg-pine-dark dark:bg-emerald-700"
              >
                Réinitialiser tous les filtres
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
            <div className="space-y-2.5">
              {visibleBirds.map((bird) => (
                <BirdListRow
                  key={bird.id}
                  bird={bird}
                  onOpen={(b) => openBirdDetail(b.id, contextIds)}
                />
              ))}
            </div>
          )}

          {/* Load more */}
          {visibleCount < filteredBirds.length && (
            <div className="flex flex-col items-center gap-2 pt-2 pb-4">
              <p className="text-xs text-ink-muted dark:text-night-muted">
                Affichage de {visibleBirds.length} sur {filteredBirds.length} espèces
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex items-center gap-2 rounded-xl border border-stone bg-card px-5 py-2.5 text-sm font-semibold text-ink shadow-xs transition-colors hover:border-pine hover:text-pine dark:border-night-border dark:bg-night-card dark:text-night-ink"
              >
                <ChevronDown className="h-4 w-4" />
                Afficher {Math.min(PAGE_SIZE, filteredBirds.length - visibleCount)} espèces supplémentaires
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

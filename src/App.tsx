import React, { Suspense, useCallback, useMemo, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import type { AltitudeBeltId, AppView, FilterState } from './types/bird';
import { useBirdsData } from './hooks/useBirdsData';
import { UserStoreProvider, useUserStore } from './hooks/useUserStore';
import { Navbar } from './components/Navbar';
import { AtlasView } from './components/AtlasView';

// Code-splitting (React.lazy) pour réduire le bundle initial sur mobile
const AlpineTransectView = React.lazy(() =>
  import('./components/AlpineTransectView').then((m) => ({ default: m.AlpineTransectView }))
);
const TrackingAndHideView = React.lazy(() =>
  import('./components/TrackingAndHideView').then((m) => ({ default: m.TrackingAndHideView }))
);
const LearnStudioView = React.lazy(() =>
  import('./components/LearnStudioView').then((m) => ({ default: m.LearnStudioView }))
);
const ComparatorView = React.lazy(() =>
  import('./components/ComparatorView').then((m) => ({ default: m.ComparatorView }))
);
const IdentifierWizard = React.lazy(() =>
  import('./components/IdentifierWizard').then((m) => ({ default: m.IdentifierWizard }))
);
const TaxonomyTreeView = React.lazy(() =>
  import('./components/TaxonomyTreeView').then((m) => ({ default: m.TaxonomyTreeView }))
);
const GuideAndLogbookView = React.lazy(() =>
  import('./components/GuideAndLogbookView').then((m) => ({ default: m.GuideAndLogbookView }))
);
const SpeciesDetailModal = React.lazy(() =>
  import('./components/SpeciesDetailModal').then((m) => ({ default: m.SpeciesDetailModal }))
);

const DEFAULT_FILTERS: FilterState = {
  query: '',
  animalClass: '',
  preset: 'all',
  order: '',
  family: '',
  altitudeBelt: '',
  habitat: '',
  silhouette: '',
  presence: '',
  biogeo: '',
  iucnFrance: '',
  iucnGlobal: '',
  difficulty: '',
  personal: '',
  onlyThisMonth: false,
  sort: 'obs_fr',
};

const ViewFallback: React.FC = () => (
  <div className="flex min-h-[45vh] items-center justify-center gap-2 text-sm text-ink-muted dark:text-night-muted">
    <Loader2 className="h-4 w-4 animate-spin text-pine dark:text-emerald-400" />
    Chargement du module…
  </div>
);

const AppShell: React.FC = () => {
  const { birds, indexed, taxonomy, byId, loading, error } = useBirdsData();
  const { activeBirdId, detailContextIds, closeBirdDetail, openBirdDetail, setCompareList } =
    useUserStore();

  const [activeView, setActiveView] = useState<AppView>('atlas');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [pendingBeltQuiz, setPendingBeltQuiz] = useState<AltitudeBeltId | null>(null);
  const [pendingAlpsTab, setPendingAlpsTab] = useState<'transect' | 'briefing' | null>(null);
  const [pendingCustomQuiz, setPendingCustomQuiz] = useState<{ ids: string[]; label: string } | null>(null);

  const updateFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleJumpToTaxonomy = useCallback(
    (order: string, family?: string) => {
      setFilters({ ...DEFAULT_FILTERS, order, family: family || '' });
      setActiveView('atlas');
      closeBirdDetail();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [closeBirdDetail]
  );

  const handleJumpToCompare = useCallback(
    (ids: string[]) => {
      setCompareList(ids);
      setActiveView('compare');
      closeBirdDetail();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setCompareList, closeBirdDetail]
  );

  const handleFilterAtlasByBelt = useCallback((beltId: AltitudeBeltId) => {
    setFilters({
      ...DEFAULT_FILTERS,
      preset: 'alps',
      altitudeBelt: beltId,
      sort: 'obs_alps',
    });
    setActiveView('atlas');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartBeltQuiz = useCallback((beltId: AltitudeBeltId) => {
    setPendingBeltQuiz(beltId);
    setActiveView('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartCustomQuiz = useCallback((ids: string[], label: string) => {
    setPendingCustomQuiz({ ids, label });
    setActiveView('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeBird = useMemo(
    () => (activeBirdId ? byId.get(activeBirdId) || null : null),
    [activeBirdId, byId]
  );

  const massifOptions = useMemo(
    () => taxonomy?.alpineMassifs.map((m) => m.name) || [],
    [taxonomy]
  );

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-parchment px-6 text-center dark:bg-night-bg">
        <Loader2 className="h-6 w-6 animate-spin text-pine dark:text-emerald-400" />
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
            Faune France &amp; Alpes
          </h1>
          <p className="mt-1 text-xs text-ink-muted dark:text-night-muted">
            Chargement du catalogue naturaliste…
          </p>
        </div>
      </div>
    );
  }

  if (error || !taxonomy) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-parchment px-6 text-center dark:bg-night-bg">
        <AlertCircle className="h-8 w-8 text-[#8c3b32]" />
        <h1 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
          Erreur de chargement
        </h1>
        <p className="max-w-md text-sm text-ink-muted dark:text-night-muted">
          {error || 'Données introuvables. Lancez `npm run build:data` pour régénérer le catalogue.'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-parchment text-ink dark:bg-night-bg dark:text-night-ink">
      <Navbar
        activeView={activeView}
        onChangeView={(v) => {
          setActiveView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        totalBirds={taxonomy.stats.total}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeView === 'atlas' && (
          <AtlasView
            birds={birds}
            indexed={indexed}
            taxonomy={taxonomy}
            filters={filters}
            onUpdateFilters={updateFilters}
            onResetFilters={resetFilters}
            onJumpToTaxonomy={handleJumpToTaxonomy}
            onNavigate={(v) => {
              if (v === 'alps_briefing') {
                setPendingAlpsTab('briefing');
                setActiveView('alps');
              } else {
                setActiveView(v);
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        <Suspense fallback={<ViewFallback />}>
          {activeView === 'alps' && (
            <AlpineTransectView
              birds={birds}
              byId={byId}
              taxonomy={taxonomy}
              initialSubTab={pendingAlpsTab || undefined}
              onClearInitialSubTab={() => setPendingAlpsTab(null)}
              onStartBeltQuiz={handleStartBeltQuiz}
              onStartCustomQuiz={handleStartCustomQuiz}
              onFilterAtlasByBelt={handleFilterAtlasByBelt}
            />
          )}

          {activeView === 'tracking' && (
            <TrackingAndHideView birds={birds} byId={byId} />
          )}

          {activeView === 'learn' && (
            <LearnStudioView
              birds={birds}
              byId={byId}
              taxonomy={taxonomy}
              initialBeltQuiz={pendingBeltQuiz}
              onClearInitialBeltQuiz={() => setPendingBeltQuiz(null)}
              initialCustomQuiz={pendingCustomQuiz}
              onClearInitialCustomQuiz={() => setPendingCustomQuiz(null)}
              onJumpToCompare={handleJumpToCompare}
            />
          )}

          {activeView === 'compare' && (
            <ComparatorView birds={birds} byId={byId} taxonomy={taxonomy} />
          )}

          {activeView === 'identify' && <IdentifierWizard birds={birds} />}

          {activeView === 'taxonomy' && (
            <TaxonomyTreeView
              birds={birds}
              taxonomy={taxonomy}
              onExploreInAtlas={handleJumpToTaxonomy}
            />
          )}

          {activeView === 'guide' && (
            <GuideAndLogbookView
              birds={birds}
              byId={byId}
              taxonomy={taxonomy}
              onOpenTracking={() => {
                setActiveView('tracking');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </Suspense>
      </main>

      <footer className="mt-12 border-t border-stone py-6 dark:border-night-border">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-4 text-center text-xs text-ink-muted sm:flex-row sm:px-6 sm:text-left dark:text-night-muted">
          <div>
            <strong className="font-medium text-ink dark:text-night-ink">
              Faune · Atlas de France &amp; des Alpes
            </strong>{' '}
            · {taxonomy.stats.total} espèces · 6 classes · {taxonomy.generatedAt}
          </div>
          <div>
            Sources : Wikipédia FR, INPN, UICN, iNaturalist, OpenTopoMap
          </div>
        </div>
      </footer>

      {activeBird && (
        <Suspense fallback={null}>
          <SpeciesDetailModal
            bird={activeBird}
            byId={byId}
            contextIds={detailContextIds}
            massifOptions={massifOptions}
            onClose={closeBirdDetail}
            onSelectBird={(id) => openBirdDetail(id, detailContextIds)}
            onJumpToTaxonomy={handleJumpToTaxonomy}
            onJumpToCompare={handleJumpToCompare}
          />
        </Suspense>
      )}
    </div>
  );
};

export function App() {
  return (
    <UserStoreProvider>
      <AppShell />
    </UserStoreProvider>
  );
}

export default App;

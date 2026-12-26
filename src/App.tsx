import React, { useCallback, useMemo, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import type { AltitudeBeltId, AppView, FilterState } from './types/bird';
import { useBirdsData } from './hooks/useBirdsData';
import { UserStoreProvider, useUserStore } from './hooks/useUserStore';
import { Navbar } from './components/Navbar';
import { AtlasView } from './components/AtlasView';
import { AlpineTransectView } from './components/AlpineTransectView';
import { LearnStudioView } from './components/LearnStudioView';
import { ComparatorView } from './components/ComparatorView';
import { IdentifierWizard } from './components/IdentifierWizard';
import { TaxonomyTreeView } from './components/TaxonomyTreeView';
import { GuideAndLogbookView } from './components/GuideAndLogbookView';
import { SpeciesDetailModal } from './components/SpeciesDetailModal';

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
  sort: 'obs_fr',
};

const AppShell: React.FC = () => {
  const { birds, indexed, taxonomy, byId, loading, error } = useBirdsData();
  const { activeBirdId, detailContextIds, closeBirdDetail, openBirdDetail, setCompareList } =
    useUserStore();

  const [activeView, setActiveView] = useState<AppView>('atlas');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [pendingBeltQuiz, setPendingBeltQuiz] = useState<AltitudeBeltId | null>(null);

  const updateFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleJumpToTaxonomy = useCallback((order: string, family?: string) => {
    setFilters({ ...DEFAULT_FILTERS, order, family: family || '' });
    setActiveView('atlas');
    closeBirdDetail();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [closeBirdDetail]);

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
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-parchment px-6 text-center dark:bg-night-bg">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-pine text-white shadow-md">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
            Faune France &amp; Alpes
          </h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-night-muted">
            Chargement de l’atlas complet (oiseaux, mammifères, reptiles et amphibiens)...
          </p>
        </div>
      </div>
    );
  }

  if (error || !taxonomy) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-parchment px-6 text-center dark:bg-night-bg">
        <AlertCircle className="h-10 w-10 text-rose-600" />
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

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {activeView === 'atlas' && (
          <AtlasView
            indexed={indexed}
            taxonomy={taxonomy}
            filters={filters}
            onUpdateFilters={updateFilters}
            onResetFilters={resetFilters}
            onNavigate={(v) => {
              setActiveView(v);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'alps' && (
          <AlpineTransectView
            birds={birds}
            byId={byId}
            taxonomy={taxonomy}
            onStartBeltQuiz={handleStartBeltQuiz}
            onFilterAtlasByBelt={handleFilterAtlasByBelt}
          />
        )}

        {activeView === 'learn' && (
          <LearnStudioView
            birds={birds}
            byId={byId}
            taxonomy={taxonomy}
            initialBeltQuiz={pendingBeltQuiz}
            onClearInitialBeltQuiz={() => setPendingBeltQuiz(null)}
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
          <GuideAndLogbookView birds={birds} byId={byId} taxonomy={taxonomy} />
        )}
      </main>

      <footer className="mt-12 border-t border-stone bg-card/60 py-6 dark:border-night-border dark:bg-night-card/60">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-4 text-center text-xs text-ink-muted sm:flex-row sm:px-6 sm:text-left dark:text-night-muted">
          <div>
            <strong className="text-ink dark:text-night-ink">Faune France &amp; Alpes</strong> ·{' '}
            {taxonomy.stats.total} espèces ({taxonomy.stats.byClass.oiseau} oiseaux,{' '}
            {taxonomy.stats.byClass.mammifere} mammifères, {taxonomy.stats.byClass.reptile}{' '}
            reptiles, {taxonomy.stats.byClass.amphibien} amphibiens) · mis à jour le{' '}
            {taxonomy.generatedAt}
          </div>
          <div>
            Sources : Wikipédia FR (UICN France / INPN / AviList 2026) · iNaturalist API · Wikimedia Commons · OpenTopoMap
          </div>
        </div>
      </footer>

      {activeBird && (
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

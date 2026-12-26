import React from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import type {
  AltitudeBeltId,
  AnimalClass,
  BiogeoStatus,
  Difficulty,
  FilterState,
  HabitatId,
  OrderMeta,
  PresenceCode,
  SilhouetteId,
  SortOption,
} from '../types/bird';
import {
  ALTITUDE_BELT_LABELS,
  ANIMAL_CLASS_META,
  DIFFICULTY_META,
  HABITAT_LABELS,
  IUCN_META,
  SILHOUETTES_BY_CLASS,
  SILHOUETTE_LABELS,
} from '../data/constants';

interface FilterSidebarProps {
  filters: FilterState;
  orders: OrderMeta[];
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  activeCount: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filters,
  orders,
  onChange,
  onReset,
  searchInputRef,
  activeCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const visibleOrders = filters.animalClass
    ? orders.filter((o) => o.animalClass === filters.animalClass)
    : orders;
  const selectedOrder = visibleOrders.find((o) => o.name === filters.order);
  const families = selectedOrder
    ? selectedOrder.families
    : visibleOrders.flatMap((o) => o.families).sort((a, b) => a.name.localeCompare(b.name));
  const silhouetteOptions = filters.animalClass
    ? SILHOUETTES_BY_CLASS[filters.animalClass]
    : (Object.keys(SILHOUETTE_LABELS) as SilhouetteId[]);

  const content = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink dark:text-night-ink">
          <SlidersHorizontal className="h-4 w-4 text-pine dark:text-emerald-400" />
          <span>Filtres détaillés</span>
          {activeCount > 0 && (
            <span className="rounded-full bg-pine px-2 py-0.5 text-[10px] font-bold text-white dark:bg-emerald-700">
              {activeCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-pine hover:bg-pine-soft dark:text-emerald-300 dark:hover:bg-emerald-950/60"
            >
              <RotateCcw className="h-3 w-3" />
              Réinitialiser
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1 text-ink-muted hover:bg-stone lg:hidden dark:text-night-muted"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted dark:text-night-muted" />
        <input
          ref={searchInputRef}
          type="text"
          value={filters.query}
          onChange={(e) => onChange({ query: e.target.value })}
          placeholder="Rechercher un animal, latin... (/)"
          className="w-full rounded-xl border border-stone bg-parchment/60 py-2.5 pr-8 pl-9 text-sm text-ink placeholder:text-ink-muted/70 focus:border-pine focus:bg-card focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink dark:focus:border-emerald-600"
        />
        {filters.query && (
          <button
            type="button"
            onClick={() => onChange({ query: '' })}
            aria-label="Effacer la recherche"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-ink-muted hover:text-ink dark:text-night-muted"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Classe animale */}
      <div>
        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
          Classe animale
        </label>
        <select
          value={filters.animalClass}
          onChange={(e) =>
            onChange({
              animalClass: e.target.value as AnimalClass | '',
              order: '',
              family: '',
              silhouette: '',
              presence: '',
            })
          }
          className="w-full rounded-xl border border-stone bg-card px-3 py-2 text-xs font-medium text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
        >
            <option value="">Toute la faune (6 classes)</option>
          {(Object.keys(ANIMAL_CLASS_META) as AnimalClass[]).map((c) => (
            <option key={c} value={c}>
              {ANIMAL_CLASS_META[c].label}
            </option>
          ))}
        </select>
      </div>

      {/* Sort */}
      <div>
        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
          Trier par
        </label>
        <select
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value as SortOption })}
          className="w-full rounded-xl border border-stone bg-card px-3 py-2 text-xs font-medium text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
        >
          <option value="obs_fr">Fréquence en France</option>
          <option value="obs_alps">Fréquence dans les Alpes</option>
          <option value="taxonomic">Ordre taxonomique officiel (AviList)</option>
          <option value="name_fr">Nom français (A → Z)</option>
          <option value="name_sci">Nom scientifique (A → Z)</option>
          <option value="altitude">Altitude maximale (haut → bas)</option>
          <option value="iucn">Niveau de menace UICN France</option>
        </select>
      </div>

      {/* Order & Family */}
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
            Ordre ({visibleOrders.length})
          </label>
          <select
            value={filters.order}
            onChange={(e) => onChange({ order: e.target.value, family: '' })}
            className="w-full rounded-xl border border-stone bg-card px-3 py-2 text-xs text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
          >
            <option value="">Tous les ordres</option>
            {visibleOrders.map((o) => (
              <option key={o.name} value={o.name}>
                {o.fr} ({o.count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
            Famille ({families.length})
          </label>
          <select
            value={filters.family}
            onChange={(e) => onChange({ family: e.target.value })}
            className="w-full rounded-xl border border-stone bg-card px-3 py-2 text-xs text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
          >
            <option value="">Toutes les familles</option>
            {families.map((f) => (
              <option key={f.name} value={f.name}>
                {f.name} — {f.fr.slice(0, 28)} ({f.count})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Altitude belt */}
      <div>
        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
          Étage altitudinal (Alpes)
        </label>
        <select
          value={filters.altitudeBelt}
          onChange={(e) => onChange({ altitudeBelt: e.target.value as AltitudeBeltId | '' })}
          className="w-full rounded-xl border border-stone bg-card px-3 py-2 text-xs text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
        >
          <option value="">Tous les étages</option>
          {(Object.keys(ALTITUDE_BELT_LABELS) as AltitudeBeltId[]).map((id) => (
            <option key={id} value={id}>
              {ALTITUDE_BELT_LABELS[id]}
            </option>
          ))}
        </select>
      </div>

      {/* Habitat */}
      <div>
        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
          Milieu / Habitat
        </label>
        <select
          value={filters.habitat}
          onChange={(e) => onChange({ habitat: e.target.value as HabitatId | '' })}
          className="w-full rounded-xl border border-stone bg-card px-3 py-2 text-xs text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
        >
          <option value="">Tous les habitats</option>
          {(Object.keys(HABITAT_LABELS) as HabitatId[]).map((id) => (
            <option key={id} value={id}>
              {HABITAT_LABELS[id]}
            </option>
          ))}
        </select>
      </div>

      {/* Silhouette */}
      <div>
        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
          Groupe / Silhouette
        </label>
        <select
          value={filters.silhouette}
          onChange={(e) => onChange({ silhouette: e.target.value as SilhouetteId | '' })}
          className="w-full rounded-xl border border-stone bg-card px-3 py-2 text-xs text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
        >
          <option value="">Tous les groupes</option>
          {silhouetteOptions.map((id) => (
            <option key={id} value={id}>
              {SILHOUETTE_LABELS[id]}
            </option>
          ))}
        </select>
      </div>

      {/* Presence chips (oiseaux uniquement) */}
      {(!filters.animalClass || filters.animalClass === 'oiseau') && (
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
            Statut de présence (oiseaux)
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { val: '', label: 'Tous' },
              { val: 'NI', label: 'NI' },
              { val: 'HI', label: 'HI' },
              { val: 'PA', label: 'PA' },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => onChange({ presence: opt.val as PresenceCode | '' })}
                className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
                  filters.presence === opt.val
                    ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                    : 'border-stone bg-card text-ink-muted hover:border-pine/40 dark:border-night-border dark:bg-night-elevated dark:text-night-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[10px] text-ink-muted dark:text-night-muted">
            NI : Nicheur · HI : Hivernant · PA : Passage
          </p>
        </div>
      )}

      {/* Biogeography & IUCN */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
            Biogéo.
          </label>
          <select
            value={filters.biogeo}
            onChange={(e) => onChange({ biogeo: e.target.value as BiogeoStatus | '' })}
            className="w-full rounded-xl border border-stone bg-card px-2 py-2 text-xs text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
          >
            <option value="">Tous</option>
            <option value="autochtone">Autochtone</option>
            <option value="endemique">Endémique</option>
            <option value="introduit">Introduit</option>
            <option value="erratique">Erratique</option>
            <option value="disparu">Disparu</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
            UICN FR
          </label>
          <select
            value={filters.iucnFrance}
            onChange={(e) => onChange({ iucnFrance: e.target.value })}
            className="w-full rounded-xl border border-stone bg-card px-2 py-2 text-xs text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
          >
            <option value="">Tous</option>
            {['CR', 'EN', 'VU', 'NT', 'LC', 'DD', 'RE', 'NA'].map((code) => (
              <option key={code} value={code}>
                {code} — {IUCN_META[code]?.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Difficulty & Personal */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
            Niveau
          </label>
          <select
            value={filters.difficulty}
            onChange={(e) => onChange({ difficulty: e.target.value as Difficulty | '' })}
            className="w-full rounded-xl border border-stone bg-card px-2 py-2 text-xs text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
          >
            <option value="">Tous</option>
            {(Object.keys(DIFFICULTY_META) as Difficulty[]).map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_META[d].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
            Ma progression
          </label>
          <select
            value={filters.personal}
            onChange={(e) =>
              onChange({ personal: e.target.value as FilterState['personal'] })
            }
            className="w-full rounded-xl border border-stone bg-card px-2 py-2 text-xs text-ink focus:border-pine focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
          >
            <option value="">Tout</option>
            <option value="curated">Fiches complètes</option>
            <option value="mastered">Maîtrisées</option>
            <option value="unmastered">À apprendre</option>
            <option value="favorites">Favoris</option>
            <option value="observed">Observées</option>
            <option value="due">À réviser</option>
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-72 shrink-0 lg:block">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-stone bg-card p-4 shadow-xs dark:border-night-border dark:bg-night-card">
          {content}
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-80 max-w-[90vw] overflow-y-auto bg-card p-5 shadow-2xl dark:bg-night-card">
            {content}
            <button
              type="button"
              onClick={onCloseMobile}
              className="mt-5 w-full rounded-xl bg-pine py-2.5 text-sm font-semibold text-white dark:bg-emerald-700"
            >
              Afficher les résultats
            </button>
          </aside>
        </div>
      )}
    </>
  );
};

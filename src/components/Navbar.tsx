import React from 'react';
import {
  BookOpen,
  Compass,
  Footprints,
  GitCompareArrows,
  GraduationCap,
  Moon,
  Mountain,
  Search,
  Sun,
  WifiOff,
} from 'lucide-react';
import type { AppView } from '../types/bird';
import { useUserStore } from '../hooks/useUserStore';

interface NavbarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  totalBirds: number;
}

const NAV_ITEMS: {
  id: AppView;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'atlas', label: 'Atlas', shortLabel: 'Atlas', icon: Search },
  { id: 'alps', label: 'Alpes', shortLabel: 'Alpes', icon: Mountain },
  { id: 'tracking', label: 'Pistage & Affût', shortLabel: 'Pistage', icon: Footprints },
  { id: 'learn', label: 'Apprendre', shortLabel: 'Apprendre', icon: GraduationCap },
  { id: 'compare', label: 'Comparer', shortLabel: 'Comparer', icon: GitCompareArrows },
  { id: 'identify', label: 'Identifier', shortLabel: 'Identifier', icon: Compass },
  { id: 'guide', label: 'Carnet', shortLabel: 'Carnet', icon: BookOpen },
];

export const Navbar: React.FC<NavbarProps> = ({ activeView, onChangeView, totalBirds }) => {
  const {
    state,
    toggleDarkMode,
    compareIds,
    masteredCount,
    observedSpeciesCount,
    dueCount,
    syncStatus,
  } = useUserStore();

  const resolvedActive = activeView === 'taxonomy' ? 'atlas' : activeView;

  return (
    <header className="sticky top-0 z-40 border-b border-stone bg-parchment/95 backdrop-blur-sm dark:border-night-border dark:bg-night-bg/95">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="flex h-15 items-center justify-between gap-4">
          {/* Brand masthead */}
          <button
            onClick={() => onChangeView('atlas')}
            className="flex shrink-0 items-center gap-2.5 text-left transition-opacity hover:opacity-80"
          >
            <svg
              viewBox="0 0 28 28"
              className="h-6 w-6 text-pine dark:text-emerald-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 22 L11 8 L16 16 L20 11 L24 22 Z" />
              <line x1="2" y1="22" x2="26" y2="22" />
            </svg>
            <div className="leading-none">
              <div className="font-display text-lg font-semibold tracking-tight text-ink dark:text-night-ink">
                Faune
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-ink-muted dark:text-night-muted">
                France &amp; Alpes · {totalBirds || '1 320'} esp.
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden h-full items-center gap-1 lg:flex" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = resolvedActive === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onChangeView(item.id)}
                  className={`relative flex h-full shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-pine dark:text-emerald-400'
                      : 'text-ink-muted hover:text-ink dark:text-night-muted dark:hover:text-night-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                  <span>{item.label}</span>
                  {item.id === 'compare' && compareIds.length > 0 && (
                    <span className="ml-0.5 font-mono text-[10px] font-semibold text-ochre">
                      ({compareIds.length})
                    </span>
                  )}
                  {item.id === 'learn' && dueCount > 0 && (
                    <span className="ml-0.5 font-mono text-[10px] font-semibold text-glacier dark:text-sky-400">
                      ({dueCount})
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute right-2 bottom-0 left-2 h-0.5 bg-pine dark:bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right stats & theme toggle */}
          <div className="flex shrink-0 items-center gap-2.5">
            {syncStatus === 'offline' && (
              <span
                title="Mode hors-ligne actif"
                className="inline-flex items-center gap-1 rounded border border-amber-300/70 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
              >
                <WifiOff className="h-3 w-3" />
                Hors-ligne
              </span>
            )}
            <button
              onClick={() => onChangeView('guide')}
              title="Voir mon carnet et ma progression"
              className="hidden items-center gap-2 border-l border-stone pl-3 text-xs text-ink-muted transition-colors hover:text-ink sm:flex dark:border-night-border dark:text-night-muted dark:hover:text-night-ink"
            >
              <span className="font-mono text-ink dark:text-night-ink">{masteredCount}</span>
              <span>maîtrisées</span>
              <span className="opacity-40">·</span>
              <span className="font-mono text-ink dark:text-night-ink">{observedSpeciesCount}</span>
              <span>obs.</span>
            </button>
            <button
              onClick={toggleDarkMode}
              aria-label={state.darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-stone bg-card text-ink-muted transition-colors hover:border-stone-deep hover:text-ink dark:border-night-border dark:bg-night-card dark:text-night-muted dark:hover:text-night-ink"
            >
              {state.darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet horizontal scroll nav */}
        <nav className="flex gap-1 overflow-x-auto pb-2 lg:hidden" aria-label="Navigation mobile">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = resolvedActive === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeView(item.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                    : 'border-stone bg-card text-ink-muted dark:border-night-border dark:bg-night-card dark:text-night-muted'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{item.shortLabel}</span>
                {item.id === 'compare' && compareIds.length > 0 && (
                  <span className="font-mono text-[10px] opacity-85">({compareIds.length})</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

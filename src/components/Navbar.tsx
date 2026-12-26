import React from 'react';
import {
  BookOpen,
  Compass,
  GitCompareArrows,
  GraduationCap,
  Moon,
  Mountain,
  Network,
  Search,
  Sun,
} from 'lucide-react';
import type { AppView } from '../types/bird';
import { useUserStore } from '../hooks/useUserStore';

interface NavbarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  totalBirds: number;
}

const NAV_ITEMS: { id: AppView; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'atlas', label: 'Atlas', shortLabel: 'Atlas', icon: Search },
  { id: 'alps', label: 'Alpes & Altitude', shortLabel: 'Alpes', icon: Mountain },
  { id: 'learn', label: 'Apprendre', shortLabel: 'Apprendre', icon: GraduationCap },
  { id: 'compare', label: 'Comparer', shortLabel: 'Comparer', icon: GitCompareArrows },
  { id: 'identify', label: 'Identifier', shortLabel: 'Identifier', icon: Compass },
  { id: 'taxonomy', label: 'Taxonomie', shortLabel: 'Ordres', icon: Network },
  { id: 'guide', label: 'Guide & Carnet', shortLabel: 'Carnet', icon: BookOpen },
];

export const Navbar: React.FC<NavbarProps> = ({ activeView, onChangeView, totalBirds }) => {
  const { state, toggleDarkMode, compareIds, masteredCount, observedSpeciesCount, dueCount } = useUserStore();

  return (
    <header className="sticky top-0 z-40 border-b border-stone bg-parchment/90 backdrop-blur-md dark:border-night-border dark:bg-night-bg/90">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Logo */}
          <button
            onClick={() => onChangeView('atlas')}
            className="flex shrink-0 items-center gap-2.5 text-left transition-opacity hover:opacity-85"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pine text-white shadow-sm dark:bg-emerald-700">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 7h.01" />
                <path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20" />
                <path d="m20 7 2 .5-2 .5" />
                <path d="M10 18v3" />
                <path d="M14 17.75V21" />
                <path d="M7 18a6 6 0 0 0 3.84-10.61" />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="font-display text-lg font-semibold tracking-tight text-ink dark:text-night-ink">
                Avifaune
              </div>
              <div className="text-[11px] font-medium text-ink-muted dark:text-night-muted">
                France &amp; Alpes · {totalBirds || '645'} espèces
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onChangeView(item.id)}
                  className={`relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-pine text-white shadow-sm dark:bg-emerald-700'
                      : 'text-ink-muted hover:bg-stone/60 hover:text-ink dark:text-night-muted dark:hover:bg-night-elevated dark:hover:text-night-ink'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === 'compare' && compareIds.length > 0 && (
                    <span
                      className={`ml-0.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                        isActive ? 'bg-white text-pine' : 'bg-ochre text-white'
                      }`}
                    >
                      {compareIds.length}
                    </span>
                  )}
                  {item.id === 'learn' && dueCount > 0 && (
                    <span
                      className={`ml-0.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                        isActive ? 'bg-white text-pine' : 'bg-glacier text-white'
                      }`}
                    >
                      {dueCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right stats & theme toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => onChangeView('guide')}
              title="Voir mon carnet et ma progression"
              className="hidden items-center gap-2 rounded-full border border-stone bg-card px-3 py-1.5 text-xs font-medium text-ink shadow-xs transition-colors hover:border-pine/40 sm:flex dark:border-night-border dark:bg-night-card dark:text-night-ink"
            >
              <span className="inline-flex items-center gap-1 text-pine dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-pine dark:bg-emerald-400" />
                {masteredCount} maîtrisées
              </span>
              <span className="text-stone-deep dark:text-night-border">·</span>
              <span className="text-glacier dark:text-sky-400">
                {observedSpeciesCount} observées
              </span>
            </button>
            <button
              onClick={toggleDarkMode}
              aria-label={state.darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone bg-card text-ink transition-colors hover:bg-stone/50 dark:border-night-border dark:bg-night-card dark:text-night-ink dark:hover:bg-night-elevated"
            >
              {state.darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet horizontal scroll nav */}
        <nav className="flex gap-1 overflow-x-auto pb-2.5 lg:hidden" aria-label="Navigation mobile">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeView(item.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-pine text-white dark:bg-emerald-700'
                    : 'bg-card/70 text-ink-muted hover:text-ink dark:bg-night-card dark:text-night-muted'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.shortLabel}</span>
                {item.id === 'compare' && compareIds.length > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-ochre px-1 text-[9px] font-bold text-white">
                    {compareIds.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

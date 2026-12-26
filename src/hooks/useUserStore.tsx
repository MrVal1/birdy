import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { FieldSighting, SpeciesProgress, UserState } from '../types/bird';
import {
  applySm2Review,
  createEmptyProgress,
  DEFAULT_USER_STATE,
  loadUserState,
  saveUserState,
  updateStudyStreak,
} from '../services/storage';

interface UserStoreContextValue {
  state: UserState;
  compareIds: string[];
  activeBirdId: string | null;
  detailContextIds: string[];
  getProgress: (birdId: string) => SpeciesProgress;
  isObserved: (birdId: string) => boolean;
  toggleFavorite: (birdId: string) => void;
  toggleMastered: (birdId: string) => void;
  setPersonalNote: (birdId: string, note: string) => void;
  reviewCard: (birdId: string, quality: 0 | 1 | 2 | 3) => void;
  recordQuizResult: (correct: number, total: number, bestStreak: number) => void;
  addSighting: (sighting: Omit<FieldSighting, 'id'>) => void;
  deleteSighting: (id: string) => void;
  toggleDarkMode: () => void;
  importState: (newState: UserState) => void;
  resetAllProgress: () => void;
  toggleCompare: (birdId: string) => void;
  setCompareList: (ids: string[]) => void;
  clearCompare: () => void;
  openBirdDetail: (birdId: string, contextIds?: string[]) => void;
  closeBirdDetail: () => void;
  dueCount: number;
  masteredCount: number;
  observedSpeciesCount: number;
  favoritesCount: number;
}

const UserStoreContext = createContext<UserStoreContextValue | null>(null);

export const UserStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UserState>(() => loadUserState());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [activeBirdId, setActiveBirdId] = useState<string | null>(null);
  const [detailContextIds, setDetailContextIds] = useState<string[]>([]);

  useEffect(() => {
    saveUserState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.darkMode]);

  const getProgress = useCallback(
    (birdId: string): SpeciesProgress => state.progress[birdId] || createEmptyProgress(),
    [state.progress]
  );

  const observedSet = useMemo(() => {
    const s = new Set<string>();
    for (const item of state.sightings) s.add(item.birdId);
    return s;
  }, [state.sightings]);

  const isObserved = useCallback((birdId: string) => observedSet.has(birdId), [observedSet]);

  const toggleFavorite = useCallback((birdId: string) => {
    setState((prev) => {
      const cur = prev.progress[birdId] || createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [birdId]: { ...cur, favorite: !cur.favorite },
        },
      };
    });
  }, []);

  const toggleMastered = useCallback((birdId: string) => {
    setState((prev) => {
      const cur = prev.progress[birdId] || createEmptyProgress();
      const nextMastered = !cur.mastered;
      const streak = updateStudyStreak(prev);
      return {
        ...prev,
        ...streak,
        progress: {
          ...prev.progress,
          [birdId]: {
            ...cur,
            mastered: nextMastered,
            box: nextMastered ? Math.max(3, cur.box) : 0,
          },
        },
      };
    });
  }, []);

  const setPersonalNote = useCallback((birdId: string, note: string) => {
    setState((prev) => {
      const cur = prev.progress[birdId] || createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [birdId]: { ...cur, personalNote: note },
        },
      };
    });
  }, []);

  const reviewCard = useCallback((birdId: string, quality: 0 | 1 | 2 | 3) => {
    setState((prev) => {
      const updated = applySm2Review(prev.progress[birdId], quality);
      const streak = updateStudyStreak(prev);
      return {
        ...prev,
        ...streak,
        progress: {
          ...prev.progress,
          [birdId]: updated,
        },
      };
    });
  }, []);

  const recordQuizResult = useCallback((correct: number, total: number, bestStreak: number) => {
    setState((prev) => {
      const streak = updateStudyStreak(prev);
      return {
        ...prev,
        ...streak,
        quizStats: {
          totalQuizzes: prev.quizStats.totalQuizzes + 1,
          totalQuestions: prev.quizStats.totalQuestions + total,
          totalCorrect: prev.quizStats.totalCorrect + correct,
          bestStreak: Math.max(prev.quizStats.bestStreak, bestStreak),
        },
      };
    });
  }, []);

  const addSighting = useCallback((sighting: Omit<FieldSighting, 'id'>) => {
    const newItem: FieldSighting = {
      ...sighting,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    setState((prev) => ({
      ...prev,
      sightings: [newItem, ...prev.sightings],
    }));
  }, []);

  const deleteSighting = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      sightings: prev.sightings.filter((s) => s.id !== id),
    }));
  }, []);

  const toggleDarkMode = useCallback(() => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const importState = useCallback((newState: UserState) => {
    setState({
      ...DEFAULT_USER_STATE,
      ...newState,
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => ({ ...DEFAULT_USER_STATE, darkMode: prev.darkMode }));
  }, []);

  const toggleCompare = useCallback((birdId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(birdId)) return prev.filter((id) => id !== birdId);
      if (prev.length >= 3) return [...prev.slice(1), birdId];
      return [...prev, birdId];
    });
  }, []);

  const setCompareList = useCallback((ids: string[]) => {
    setCompareIds(ids.slice(0, 3));
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const openBirdDetail = useCallback((birdId: string, contextIds?: string[]) => {
    setActiveBirdId(birdId);
    if (contextIds && contextIds.length > 0) {
      setDetailContextIds(contextIds);
    }
  }, []);

  const closeBirdDetail = useCallback(() => setActiveBirdId(null), []);

  const stats = useMemo(() => {
    const now = Date.now();
    let dueCount = 0;
    let masteredCount = 0;
    let favoritesCount = 0;
    for (const p of Object.values(state.progress)) {
      if (p.mastered) masteredCount++;
      if (p.favorite) favoritesCount++;
      if (p.nextReview > 0 && p.nextReview <= now && !p.mastered) dueCount++;
    }
    return { dueCount, masteredCount, favoritesCount, observedSpeciesCount: observedSet.size };
  }, [state.progress, observedSet]);

  const value: UserStoreContextValue = {
    state,
    compareIds,
    activeBirdId,
    detailContextIds,
    getProgress,
    isObserved,
    toggleFavorite,
    toggleMastered,
    setPersonalNote,
    reviewCard,
    recordQuizResult,
    addSighting,
    deleteSighting,
    toggleDarkMode,
    importState,
    resetAllProgress,
    toggleCompare,
    setCompareList,
    clearCompare,
    openBirdDetail,
    closeBirdDetail,
    ...stats,
  };

  return <UserStoreContext.Provider value={value}>{children}</UserStoreContext.Provider>;
};

export function useUserStore(): UserStoreContextValue {
  const ctx = useContext(UserStoreContext);
  if (!ctx) throw new Error('useUserStore must be used inside UserStoreProvider');
  return ctx;
}

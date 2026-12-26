import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { FieldSighting, SpeciesProgress, SyncStatus, UserState } from '../types/bird';
import {
  applySm2Review,
  createEmptyProgress,
  DEFAULT_USER_STATE,
  loadUserState,
  saveUserState,
  updateStudyStreak,
} from '../services/storage';
import {
  getStoredSyncCode,
  mergeUserStates,
  pullRemoteState,
  pushRemoteState,
  setStoredSyncCode,
} from '../services/sync';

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
  syncCode: string;
  syncStatus: SyncStatus;
  lastSyncedAt: number | null;
  changeSyncCode: (code: string) => void;
  syncNow: () => Promise<void>;
}

const UserStoreContext = createContext<UserStoreContextValue | null>(null);

export const UserStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UserState>(() => loadUserState());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [activeBirdId, setActiveBirdId] = useState<string | null>(null);
  const [detailContextIds, setDetailContextIds] = useState<string[]>([]);
  const [syncCode, setSyncCode] = useState<string>(() => getStoredSyncCode());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const syncReadyRef = React.useRef(false);
  const pushTimerRef = React.useRef<number | null>(null);

  useEffect(() => {
    saveUserState(state);
  }, [state]);

  const syncNow = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    const pulled = await pullRemoteState(syncCode);
    if (!pulled.reachable) {
      setSyncStatus('local_only');
      return;
    }
    setState((current) => {
      const merged = pulled.state ? mergeUserStates(current, pulled.state) : { ...current, updatedAt: Date.now() };
      // Push asynchronously if merged differs or remote empty
      pushRemoteState(syncCode, merged).then((res) => {
        if (res.ok) {
          setSyncStatus('synced');
          setLastSyncedAt(res.updatedAt);
        } else {
          setSyncStatus('local_only');
        }
      });
      return merged;
    });
  }, [syncCode]);

  // Initial sync on mount & profile change
  useEffect(() => {
    syncReadyRef.current = false;
    syncNow().finally(() => {
      syncReadyRef.current = true;
    });
  }, [syncNow]);

  // Re-sync when coming back online
  useEffect(() => {
    const onOnline = () => syncNow();
    const onOffline = () => setSyncStatus('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncNow]);

  // Debounced background push on local state changes
  useEffect(() => {
    if (!syncReadyRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(async () => {
      const res = await pushRemoteState(syncCode, state);
      if (res.ok) {
        setSyncStatus('synced');
        setLastSyncedAt(res.updatedAt);
      } else {
        setSyncStatus('local_only');
      }
    }, 1500);
    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [state, syncCode]);

  const changeSyncCode = useCallback((code: string) => {
    const cleaned = setStoredSyncCode(code);
    setSyncCode(cleaned);
  }, []);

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
    syncCode,
    syncStatus,
    lastSyncedAt,
    changeSyncCode,
    syncNow,
  };

  return <UserStoreContext.Provider value={value}>{children}</UserStoreContext.Provider>;
};

export function useUserStore(): UserStoreContextValue {
  const ctx = useContext(UserStoreContext);
  if (!ctx) throw new Error('useUserStore must be used inside UserStoreProvider');
  return ctx;
}

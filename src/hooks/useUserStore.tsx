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
  getStoredProfilePin,
  getStoredSyncCode,
  mergeUserStates,
  pullRemoteState,
  pushRemoteState,
  setStoredProfilePin,
  setStoredSyncCode,
} from '../services/sync';
import { deleteRemotePhoto } from '../services/photos';

export interface ConfusionPair {
  targetId: string;
  wrongId: string;
  count: number;
}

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
  recordConfusion: (targetId: string, wrongPickedId: string) => void;
  recordActivityStat: (
    kind: 'handsFree' | 'tracksQuiz' | 'duelCorrect' | 'dailyDone',
    value?: number
  ) => void;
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
  nemesisIds: string[];
  topConfusionPairs: ConfusionPair[];
  syncCode: string;
  profilePin: string;
  syncStatus: SyncStatus;
  lastSyncedAt: number | null;
  changeSyncCode: (code: string, pin?: string) => void;
  setProfilePin: (pin: string) => void;
  syncNow: () => Promise<void>;
}

const UserStoreContext = createContext<UserStoreContextValue | null>(null);

export const UserStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UserState>(() => loadUserState());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [activeBirdId, setActiveBirdId] = useState<string | null>(null);
  const [detailContextIds, setDetailContextIds] = useState<string[]>([]);
  const [syncCode, setSyncCode] = useState<string>(() => getStoredSyncCode());
  const [profilePin, setProfilePinState] = useState<string>(() => getStoredProfilePin(getStoredSyncCode()));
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
    const pulled = await pullRemoteState(syncCode, profilePin);
    if (!pulled.reachable) {
      setSyncStatus('local_only');
      return;
    }
    if (pulled.pinRequired) {
      setSyncStatus('pin_required');
      return;
    }
    setState((current) => {
      const merged = pulled.state
        ? mergeUserStates(current, pulled.state)
        : { ...current, updatedAt: Date.now() };
      pushRemoteState(syncCode, merged, profilePin).then((res) => {
        if (res.pinRequired) {
          setSyncStatus('pin_required');
        } else if (res.ok) {
          setSyncStatus('synced');
          setLastSyncedAt(res.updatedAt);
        } else {
          setSyncStatus('local_only');
        }
      });
      return merged;
    });
  }, [syncCode, profilePin]);

  useEffect(() => {
    syncReadyRef.current = false;
    syncNow().finally(() => {
      syncReadyRef.current = true;
    });
  }, [syncNow]);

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

  useEffect(() => {
    if (!syncReadyRef.current || syncStatus === 'pin_required') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(async () => {
      const res = await pushRemoteState(syncCode, state, profilePin);
      if (res.pinRequired) {
        setSyncStatus('pin_required');
      } else if (res.ok) {
        setSyncStatus('synced');
        setLastSyncedAt(res.updatedAt);
      } else {
        setSyncStatus('local_only');
      }
    }, 1500);
    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [state, syncCode, profilePin, syncStatus]);

  const changeSyncCode = useCallback((code: string, pin?: string) => {
    const cleaned = setStoredSyncCode(code);
    setSyncCode(cleaned);
    if (pin !== undefined) {
      setStoredProfilePin(cleaned, pin);
      setProfilePinState(pin.trim());
    } else {
      setProfilePinState(getStoredProfilePin(cleaned));
    }
  }, []);

  const setProfilePin = useCallback(
    (pin: string) => {
      setStoredProfilePin(syncCode, pin);
      setProfilePinState(pin.trim());
    },
    [syncCode]
  );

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
        updatedAt: Date.now(),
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
        updatedAt: Date.now(),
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
        updatedAt: Date.now(),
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
        updatedAt: Date.now(),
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
        updatedAt: Date.now(),
        quizStats: {
          totalQuizzes: prev.quizStats.totalQuizzes + 1,
          totalQuestions: prev.quizStats.totalQuestions + total,
          totalCorrect: prev.quizStats.totalCorrect + correct,
          bestStreak: Math.max(prev.quizStats.bestStreak, bestStreak),
        },
      };
    });
  }, []);

  const recordConfusion = useCallback((targetId: string, wrongPickedId: string) => {
    if (!targetId || !wrongPickedId || targetId === wrongPickedId) return;
    setState((prev) => {
      const confusions = { ...(prev.confusions || {}) };
      const inner = { ...(confusions[targetId] || {}) };
      inner[wrongPickedId] = (inner[wrongPickedId] || 0) + 1;
      confusions[targetId] = inner;
      return {
        ...prev,
        confusions,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const recordActivityStat = useCallback(
    (kind: 'handsFree' | 'tracksQuiz' | 'duelCorrect' | 'dailyDone', value = 1) => {
      setState((prev) => {
        const streak = updateStudyStreak(prev);
        if (kind === 'handsFree') {
          return {
            ...prev,
            ...streak,
            handsFreeCompleted: (prev.handsFreeCompleted || 0) + value,
            updatedAt: Date.now(),
          };
        }
        if (kind === 'tracksQuiz') {
          return {
            ...prev,
            ...streak,
            tracksQuizPassed: Math.max(prev.tracksQuizPassed || 0, value),
            updatedAt: Date.now(),
          };
        }
        if (kind === 'duelCorrect') {
          return {
            ...prev,
            ...streak,
            duelCorrectCount: (prev.duelCorrectCount || 0) + value,
            updatedAt: Date.now(),
          };
        }
        const today = new Date().toISOString().slice(0, 10);
        return {
          ...prev,
          ...streak,
          dailyQuizDoneDate: today,
          updatedAt: Date.now(),
        };
      });
    },
    []
  );

  const addSighting = useCallback((sighting: Omit<FieldSighting, 'id'>) => {
    const newItem: FieldSighting = {
      ...sighting,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    setState((prev) => ({
      ...prev,
      updatedAt: Date.now(),
      sightings: [newItem, ...prev.sightings],
    }));
  }, []);

  const deleteSighting = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.sightings.find((s) => s.id === id);
        if (target?.photoId) {
          deleteRemotePhoto(target.photoId, syncCode, profilePin);
        }
        return {
          ...prev,
          updatedAt: Date.now(),
          sightings: prev.sightings.filter((s) => s.id !== id),
        };
      });
    },
    [syncCode, profilePin]
  );

  const toggleDarkMode = useCallback(() => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const importState = useCallback((newState: UserState) => {
    setState({
      ...DEFAULT_USER_STATE,
      ...newState,
      updatedAt: Date.now(),
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => ({ ...DEFAULT_USER_STATE, darkMode: prev.darkMode, updatedAt: Date.now() }));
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
    const wrongScores = new Map<string, number>();

    for (const [id, p] of Object.entries(state.progress)) {
      if (p.mastered) masteredCount++;
      if (p.favorite) favoritesCount++;
      if (p.nextReview > 0 && p.nextReview <= now && !p.mastered) dueCount++;
      if ((p.wrongCount || 0) > 0 && !p.mastered) {
        wrongScores.set(id, (wrongScores.get(id) || 0) + p.wrongCount);
      }
    }

    const pairs: ConfusionPair[] = [];
    for (const [targetId, inner] of Object.entries(state.confusions || {})) {
      for (const [wrongId, count] of Object.entries(inner || {})) {
        if (count > 0) {
          pairs.push({ targetId, wrongId, count });
          wrongScores.set(targetId, (wrongScores.get(targetId) || 0) + count * 2);
          wrongScores.set(wrongId, (wrongScores.get(wrongId) || 0) + count);
        }
      }
    }
    pairs.sort((a, b) => b.count - a.count);

    const nemesisIds = Array.from(wrongScores.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id)
      .slice(0, 30);

    return {
      dueCount,
      masteredCount,
      favoritesCount,
      observedSpeciesCount: observedSet.size,
      nemesisIds,
      topConfusionPairs: pairs.slice(0, 8),
    };
  }, [state.progress, state.confusions, observedSet]);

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
    recordConfusion,
    recordActivityStat,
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
    profilePin,
    syncStatus,
    lastSyncedAt,
    changeSyncCode,
    setProfilePin,
    syncNow,
  };

  return <UserStoreContext.Provider value={value}>{children}</UserStoreContext.Provider>;
};

export function useUserStore(): UserStoreContextValue {
  const ctx = useContext(UserStoreContext);
  if (!ctx) throw new Error('useUserStore must be used inside UserStoreProvider');
  return ctx;
}

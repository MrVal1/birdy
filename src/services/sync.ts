import type { FieldSighting, SpeciesProgress, UserState } from '../types/bird';
import { createEmptyProgress } from './storage';

const SYNC_CODE_KEY = 'faune_sync_code_v1';

export function getStoredSyncCode(): string {
  try {
    const raw = localStorage.getItem(SYNC_CODE_KEY);
    return raw && /^[a-zA-Z0-9_-]{2,48}$/.test(raw) ? raw : 'default';
  } catch {
    return 'default';
  }
}

export function setStoredSyncCode(code: string): string {
  const cleaned = code.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  const finalCode = cleaned.length >= 2 ? cleaned : 'default';
  try {
    localStorage.setItem(SYNC_CODE_KEY, finalCode);
  } catch {
    // ignore
  }
  return finalCode;
}

export function mergeUserStates(local: UserState, remote: UserState): UserState {
  const mergedProgress: Record<string, SpeciesProgress> = { ...local.progress };

  for (const [id, rp] of Object.entries(remote.progress || {})) {
    const lp = mergedProgress[id];
    if (!lp) {
      mergedProgress[id] = { ...createEmptyProgress(), ...rp };
      continue;
    }
    const useRemoteReview = (rp.nextReview || 0) >= (lp.nextReview || 0);
    mergedProgress[id] = {
      box: Math.max(lp.box || 0, rp.box || 0),
      ease: useRemoteReview ? rp.ease || lp.ease : lp.ease,
      intervalDays: Math.max(lp.intervalDays || 0, rp.intervalDays || 0),
      nextReview: Math.max(lp.nextReview || 0, rp.nextReview || 0),
      correctCount: Math.max(lp.correctCount || 0, rp.correctCount || 0),
      wrongCount: Math.max(lp.wrongCount || 0, rp.wrongCount || 0),
      mastered: Boolean(lp.mastered || rp.mastered),
      favorite: Boolean(lp.favorite || rp.favorite),
      personalNote:
        (rp.personalNote || '').length > (lp.personalNote || '').length
          ? rp.personalNote
          : lp.personalNote || '',
    };
  }

  const sightingMap = new Map<string, FieldSighting>();
  for (const s of [...(remote.sightings || []), ...(local.sightings || [])]) {
    if (s?.id && !sightingMap.has(s.id)) {
      sightingMap.set(s.id, s);
    }
  }
  const mergedSightings = Array.from(sightingMap.values()).sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );

  const lastStudyDate =
    (remote.lastStudyDate || '') > (local.lastStudyDate || '')
      ? remote.lastStudyDate
      : local.lastStudyDate;

  return {
    progress: mergedProgress,
    sightings: mergedSightings,
    streakDays: Math.max(local.streakDays || 0, remote.streakDays || 0),
    lastStudyDate,
    quizStats: {
      totalQuizzes: Math.max(local.quizStats?.totalQuizzes || 0, remote.quizStats?.totalQuizzes || 0),
      totalQuestions: Math.max(local.quizStats?.totalQuestions || 0, remote.quizStats?.totalQuestions || 0),
      totalCorrect: Math.max(local.quizStats?.totalCorrect || 0, remote.quizStats?.totalCorrect || 0),
      bestStreak: Math.max(local.quizStats?.bestStreak || 0, remote.quizStats?.bestStreak || 0),
    },
    darkMode: local.darkMode,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0, Date.now()),
  };
}

export async function pullRemoteState(
  profile: string
): Promise<{ reachable: boolean; state: UserState | null; updatedAt: number }> {
  try {
    const resp = await fetch(`/api/state?profile=${encodeURIComponent(profile)}`, {
      cache: 'no-store',
    });
    if (!resp.ok) return { reachable: false, state: null, updatedAt: 0 };
    const data = await resp.json();
    return {
      reachable: true,
      state: (data?.state as UserState | null) || null,
      updatedAt: Number(data?.updatedAt || 0),
    };
  } catch {
    return { reachable: false, state: null, updatedAt: 0 };
  }
}

export async function pushRemoteState(
  profile: string,
  state: UserState
): Promise<{ ok: boolean; updatedAt: number }> {
  try {
    const updatedAt = state.updatedAt || Date.now();
    const resp = await fetch(`/api/state?profile=${encodeURIComponent(profile)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, updatedAt }),
    });
    if (!resp.ok) return { ok: false, updatedAt: 0 };
    const data = await resp.json();
    return { ok: Boolean(data?.ok), updatedAt: Number(data?.updatedAt || updatedAt) };
  } catch {
    return { ok: false, updatedAt: 0 };
  }
}

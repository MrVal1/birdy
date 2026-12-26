import type { FieldSighting, SpeciesProgress, UserState } from '../types/bird';
import { createEmptyProgress } from './storage';

const SYNC_CODE_KEY = 'faune_sync_code_v1';
const PROFILE_PINS_KEY = 'faune_profile_pins_v1';

export interface RemoteProfileSummary {
  code: string;
  displayName: string;
  hasPin: boolean;
  updatedAt: number;
}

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

function readPinMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PROFILE_PINS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function getStoredProfilePin(profile: string): string {
  const map = readPinMap();
  return map[profile] || '';
}

export function setStoredProfilePin(profile: string, pin: string): void {
  try {
    const map = readPinMap();
    if (pin.trim()) map[profile] = pin.trim();
    else delete map[profile];
    localStorage.setItem(PROFILE_PINS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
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
    if (!s?.id) continue;
    const prev = sightingMap.get(s.id);
    if (!prev) {
      sightingMap.set(s.id, s);
    } else if (!prev.photoUrl && s.photoUrl) {
      sightingMap.set(s.id, { ...prev, photoUrl: s.photoUrl, photoId: s.photoId || prev.photoId });
    }
  }
  const mergedSightings = Array.from(sightingMap.values()).sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );

  // Merge confusion tracker (max per pair)
  const mergedConfusions: Record<string, Record<string, number>> = {};
  for (const src of [local.confusions || {}, remote.confusions || {}]) {
    for (const [targetId, pairs] of Object.entries(src)) {
      if (!mergedConfusions[targetId]) mergedConfusions[targetId] = {};
      for (const [wrongId, cnt] of Object.entries(pairs || {})) {
        mergedConfusions[targetId][wrongId] = Math.max(mergedConfusions[targetId][wrongId] || 0, cnt || 0);
      }
    }
  }

  const lastStudyDate =
    (remote.lastStudyDate || '') > (local.lastStudyDate || '')
      ? remote.lastStudyDate
      : local.lastStudyDate;

  const dailyQuizDoneDate =
    (remote.dailyQuizDoneDate || '') > (local.dailyQuizDoneDate || '')
      ? remote.dailyQuizDoneDate || null
      : local.dailyQuizDoneDate || null;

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
    confusions: mergedConfusions,
    handsFreeCompleted: Math.max(local.handsFreeCompleted || 0, remote.handsFreeCompleted || 0),
    tracksQuizPassed: Math.max(local.tracksQuizPassed || 0, remote.tracksQuizPassed || 0),
    duelCorrectCount: Math.max(local.duelCorrectCount || 0, remote.duelCorrectCount || 0),
    dailyQuizDoneDate,
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0, Date.now()),
  };
}

export async function pullRemoteState(
  profile: string,
  pin?: string
): Promise<{
  reachable: boolean;
  pinRequired?: boolean;
  hasPin?: boolean;
  state: UserState | null;
  updatedAt: number;
}> {
  try {
    const headers: Record<string, string> = {};
    if (pin) headers['X-Profile-Pin'] = pin;
    const resp = await fetch(`/api/state?profile=${encodeURIComponent(profile)}`, {
      cache: 'no-store',
      headers,
    });
    if (resp.status === 401) {
      return { reachable: true, pinRequired: true, hasPin: true, state: null, updatedAt: 0 };
    }
    if (!resp.ok) return { reachable: false, state: null, updatedAt: 0 };
    const data = await resp.json();
    return {
      reachable: true,
      pinRequired: false,
      hasPin: Boolean(data?.hasPin),
      state: (data?.state as UserState | null) || null,
      updatedAt: Number(data?.updatedAt || 0),
    };
  } catch {
    return { reachable: false, state: null, updatedAt: 0 };
  }
}

export async function pushRemoteState(
  profile: string,
  state: UserState,
  pin?: string
): Promise<{ ok: boolean; pinRequired?: boolean; updatedAt: number }> {
  try {
    const updatedAt = state.updatedAt || Date.now();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (pin) headers['X-Profile-Pin'] = pin;
    const resp = await fetch(`/api/state?profile=${encodeURIComponent(profile)}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ state, updatedAt }),
    });
    if (resp.status === 401) return { ok: false, pinRequired: true, updatedAt: 0 };
    if (!resp.ok) return { ok: false, updatedAt: 0 };
    const data = await resp.json();
    return { ok: Boolean(data?.ok), updatedAt: Number(data?.updatedAt || updatedAt) };
  } catch {
    return { ok: false, updatedAt: 0 };
  }
}

export async function listRemoteProfiles(): Promise<RemoteProfileSummary[]> {
  try {
    const resp = await fetch('/api/profiles', { cache: 'no-store' });
    if (!resp.ok) return [];
    const data = await resp.json();
    return Array.isArray(data?.profiles) ? (data.profiles as RemoteProfileSummary[]) : [];
  } catch {
    return [];
  }
}

export async function setRemoteProfilePin(
  profile: string,
  pin: string,
  currentPin?: string,
  displayName?: string
): Promise<{ ok: boolean; error?: string; hasPin?: boolean }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (currentPin) headers['X-Profile-Pin'] = currentPin;
    const resp = await fetch('/api/profiles/pin', {
      method: 'POST',
      headers,
      body: JSON.stringify({ profile, pin, currentPin: currentPin || undefined, displayName }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return { ok: false, error: data?.error || 'Erreur serveur' };
    }
    return { ok: true, hasPin: Boolean(data?.hasPin) };
  } catch {
    return { ok: false, error: 'Serveur hors-ligne' };
  }
}

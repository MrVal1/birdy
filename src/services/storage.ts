import type { FieldSighting, SpeciesProgress, UserState } from '../types/bird';

const STORAGE_KEY = 'avifaune_france_alpes_state_v1';

export const DEFAULT_USER_STATE: UserState = {
  progress: {},
  sightings: [],
  streakDays: 0,
  lastStudyDate: null,
  quizStats: {
    totalQuizzes: 0,
    totalQuestions: 0,
    totalCorrect: 0,
    bestStreak: 0,
  },
  darkMode: false,
  confusions: {},
  handsFreeCompleted: 0,
  tracksQuizPassed: 0,
  duelCorrectCount: 0,
  dailyQuizDoneDate: null,
};

export function createEmptyProgress(): SpeciesProgress {
  return {
    box: 0,
    ease: 2.5,
    intervalDays: 0,
    nextReview: 0,
    correctCount: 0,
    wrongCount: 0,
    mastered: false,
    favorite: false,
    personalNote: '',
  };
}

export function loadUserState(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_USER_STATE;
    const parsed = JSON.parse(raw) as Partial<UserState>;
    return {
      progress: parsed.progress || {},
      sightings: Array.isArray(parsed.sightings) ? parsed.sightings : [],
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      lastStudyDate: parsed.lastStudyDate || null,
      quizStats: {
        totalQuizzes: parsed.quizStats?.totalQuizzes || 0,
        totalQuestions: parsed.quizStats?.totalQuestions || 0,
        totalCorrect: parsed.quizStats?.totalCorrect || 0,
        bestStreak: parsed.quizStats?.bestStreak || 0,
      },
      darkMode: Boolean(parsed.darkMode),
      confusions: parsed.confusions && typeof parsed.confusions === 'object' ? parsed.confusions : {},
      handsFreeCompleted: typeof parsed.handsFreeCompleted === 'number' ? parsed.handsFreeCompleted : 0,
      tracksQuizPassed: typeof parsed.tracksQuizPassed === 'number' ? parsed.tracksQuizPassed : 0,
      duelCorrectCount: typeof parsed.duelCorrectCount === 'number' ? parsed.duelCorrectCount : 0,
      dailyQuizDoneDate: parsed.dailyQuizDoneDate || null,
    };
  } catch {
    return DEFAULT_USER_STATE;
  }
}

export function saveUserState(state: UserState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

/**
 * SM-2 simplifié pour les flashcards ornithologiques.
 * quality: 0 = À revoir, 1 = Difficile, 2 = Bien, 3 = Maîtrisé
 */
export function applySm2Review(
  prev: SpeciesProgress | undefined,
  quality: 0 | 1 | 2 | 3,
  nowMs: number = Date.now()
): SpeciesProgress {
  const base = prev ? { ...prev } : createEmptyProgress();
  const DAY = 24 * 60 * 60 * 1000;

  if (quality === 0) {
    base.box = 1;
    base.intervalDays = 0;
    base.nextReview = nowMs + 10 * 60 * 1000; // revoir dans 10 min
    base.ease = Math.max(1.3, base.ease - 0.2);
    base.wrongCount += 1;
    base.mastered = false;
  } else if (quality === 1) {
    base.box = Math.max(1, base.box);
    base.intervalDays = base.intervalDays === 0 ? 1 : Math.max(1, Math.round(base.intervalDays * 1.2));
    base.nextReview = nowMs + base.intervalDays * DAY;
    base.ease = Math.max(1.3, base.ease - 0.12);
    base.correctCount += 1;
  } else if (quality === 2) {
    base.box += 1;
    if (base.intervalDays === 0) base.intervalDays = 1;
    else if (base.intervalDays === 1) base.intervalDays = 4;
    else base.intervalDays = Math.round(base.intervalDays * base.ease);
    base.nextReview = nowMs + base.intervalDays * DAY;
    base.correctCount += 1;
    if (base.box >= 3 || base.intervalDays >= 7) base.mastered = true;
  } else {
    base.box = Math.max(3, base.box + 2);
    base.intervalDays = Math.max(14, Math.round((base.intervalDays || 4) * base.ease * 1.3));
    base.nextReview = nowMs + base.intervalDays * DAY;
    base.ease = Math.min(3.0, base.ease + 0.15);
    base.correctCount += 1;
    base.mastered = true;
  }

  return base;
}

export function updateStudyStreak(state: UserState): { streakDays: number; lastStudyDate: string } {
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastStudyDate === today) {
    return { streakDays: Math.max(1, state.streakDays), lastStudyDate: today };
  }
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const nextStreak = state.lastStudyDate === yesterday ? state.streakDays + 1 : 1;
  return { streakDays: nextStreak, lastStudyDate: today };
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportSightingsCsv(
  sightings: FieldSighting[],
  birdNameById: Map<string, { frenchName: string; scientificName: string }>
): void {
  const header = ['Date', 'Espèce', 'Nom scientifique', 'Lieu', 'Massif', 'Altitude (m)', 'Latitude', 'Longitude', 'Effectif', 'Notes'];
  const escape = (v: string | number | null | undefined) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const rows = sightings.map((s) => {
    const b = birdNameById.get(s.birdId);
    return [
      escape(s.date),
      escape(b?.frenchName || s.birdId),
      escape(b?.scientificName || ''),
      escape(s.location),
      escape(s.massif),
      escape(s.altitudeM),
      escape(s.lat),
      escape(s.lng),
      escape(s.count),
      escape(s.notes),
    ].join(';');
  });
  const csv = '\uFEFF' + [header.join(';'), ...rows].join('\r\n');
  downloadTextFile(`carnet-faune-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
}

export function exportSightingsGeoJson(
  sightings: FieldSighting[],
  birdNameById: Map<string, { frenchName: string; scientificName: string; classFr?: string }>
): void {
  const features = sightings
    .filter((s) => typeof s.lat === 'number' && typeof s.lng === 'number')
    .map((s) => {
      const b = birdNameById.get(s.birdId);
      const coords = s.altitudeM != null ? [s.lng!, s.lat!, s.altitudeM] : [s.lng!, s.lat!];
      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: coords },
        properties: {
          id: s.id,
          date: s.date,
          species: b?.frenchName || s.birdId,
          scientificName: b?.scientificName || '',
          class: b?.classFr || '',
          location: s.location,
          massif: s.massif,
          altitudeM: s.altitudeM,
          count: s.count,
          notes: s.notes,
        },
      };
    });
  const fc = { type: 'FeatureCollection', features };
  downloadTextFile(
    `carnet-faune-${new Date().toISOString().slice(0, 10)}.geojson`,
    JSON.stringify(fc, null, 2),
    'application/geo+json;charset=utf-8'
  );
}

export function exportSightingsGpx(
  sightings: FieldSighting[],
  birdNameById: Map<string, { frenchName: string; scientificName: string }>
): void {
  const esc = (str: string) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const wpts = sightings
    .filter((s) => typeof s.lat === 'number' && typeof s.lng === 'number')
    .map((s) => {
      const b = birdNameById.get(s.birdId);
      const ele = s.altitudeM != null ? `<ele>${s.altitudeM}</ele>` : '';
      const desc = `${s.date} · ×${s.count} · ${s.location}${s.massif ? ` (${s.massif})` : ''}${s.notes ? ` — ${s.notes}` : ''}`;
      return `  <wpt lat="${s.lat}" lon="${s.lng}">${ele}<time>${s.date}T12:00:00Z</time><name>${esc(b?.frenchName || s.birdId)}</name><desc>${esc(desc)}</desc></wpt>`;
    })
    .join('\n');
  const gpx = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Faune France &amp; Alpes" xmlns="http://www.topografix.com/GPX/1/1">\n${wpts}\n</gpx>`;
  downloadTextFile(
    `carnet-faune-${new Date().toISOString().slice(0, 10)}.gpx`,
    gpx,
    'application/gpx+xml;charset=utf-8'
  );
}

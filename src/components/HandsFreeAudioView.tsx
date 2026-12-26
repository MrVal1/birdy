import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Bird, TaxonomyData } from '../types/bird';
import { fetchInatSounds } from '../services/liveApis';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';

interface HandsFreeAudioViewProps {
  birds: Bird[];
  byId: Map<string, Bird>;
  taxonomy: TaxonomyData;
}

type Phase = 'idle' | 'loading' | 'listening' | 'revealed';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function speakFrench(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'fr-FR';
      utter.rate = 0.98;
      const voices = window.speechSynthesis.getVoices();
      const frVoice = voices.find((v) => v.lang.toLowerCase().startsWith('fr'));
      if (frVoice) utter.voice = frVoice;
      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    } catch {
      resolve();
    }
  });
}

export const HandsFreeAudioView: React.FC<HandsFreeAudioViewProps> = ({
  birds,
  byId,
  taxonomy,
}) => {
  const { reviewCard, recordActivityStat, openBirdDetail, nemesisIds } = useUserStore();
  const [deckKey, setDeckKey] = useState('alps_birds');
  const [waitSec, setWaitSec] = useState<3 | 5 | 8>(5);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);

  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [queue, setQueue] = useState<Bird[]>([]);
  const [idx, setIdx] = useState(0);
  const [countdown, setCountdown] = useState<number>(5);
  const [soundUrl, setSoundUrl] = useState<string | null>(null);
  const [completedCount, setCompletedCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const runningRef = useRef(false);

  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const pool = useMemo(() => {
    const withAudio = (list: Bird[]) => list.filter((b) => b.animalClass === 'oiseau' && Boolean(b.inatId));
    if (deckKey === 'nemesis') {
      const n = withAudio(nemesisIds.map((id) => byId.get(id)).filter((b): b is Bird => Boolean(b)));
      return n.length > 0 ? n : withAudio(birds.filter((b) => b.isCurated));
    }
    if (deckKey === 'alps_birds') {
      return withAudio(
        birds.filter((b) => b.inAlps && (b.alpineTier === 'specialiste' || b.alpineTier === 'montagnard' || b.isCurated))
      );
    }
    if (deckKey === 'beginner_birds') {
      return withAudio(birds.filter((b) => b.difficulty === 'debutant'));
    }
    if (deckKey.startsWith('path:')) {
      const pid = deckKey.slice(5);
      const path = taxonomy.learningPaths.find((p) => p.id === pid);
      if (path) {
        const res = withAudio(path.birdIds.map((id) => byId.get(id)).filter((b): b is Bird => Boolean(b)));
        if (res.length > 0) return res;
      }
    }
    return withAudio(birds.filter((b) => b.isCurated));
  }, [birds, byId, taxonomy.learningPaths, deckKey, nemesisIds]);

  const clearTimers = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const stopSession = useCallback(() => {
    runningRef.current = false;
    setRunning(false);
    setPhase('idle');
    clearTimers();
    audioRef.current?.pause();
    if (ttsSupported) window.speechSynthesis.cancel();
  }, [ttsSupported]);

  useEffect(() => {
    audioRef.current = new Audio();
    return () => {
      runningRef.current = false;
      clearTimers();
      audioRef.current?.pause();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const currentBird = queue[idx] || null;

  const playIndex = useCallback(
    async (list: Bird[], targetIdx: number) => {
      if (!runningRef.current || list.length === 0) return;
      clearTimers();
      audioRef.current?.pause();
      if (ttsSupported) window.speechSynthesis.cancel();

      const safeIdx = targetIdx % list.length;
      const bird = list[safeIdx];
      setIdx(safeIdx);
      setPhase('loading');
      setSoundUrl(null);
      setStatusMsg(null);

      try {
        const sounds = bird.inatId ? await fetchInatSounds(bird.inatId) : [];
        if (!runningRef.current) return;
        if (sounds.length === 0) {
          setStatusMsg(`Pas d’enregistrement pour ${bird.frenchName}, passage à la suivante…`);
          timerRef.current = window.setTimeout(() => playIndex(list, safeIdx + 1), 900);
          return;
        }

        const picked = sounds[Math.floor(Math.random() * Math.min(3, sounds.length))];
        setSoundUrl(picked.url);
        setPhase('listening');
        setCountdown(waitSec);

        if (audioRef.current) {
          audioRef.current.src = picked.url;
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {
            setStatusMsg('Lecture audio bloquée : touchez « Rejouer ».');
          });
        }

        let remaining = waitSec;
        intervalRef.current = window.setInterval(() => {
          remaining -= 1;
          setCountdown(Math.max(0, remaining));
          if (remaining <= 0 && intervalRef.current) {
            window.clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
        }, 1000);

        timerRef.current = window.setTimeout(async () => {
          if (!runningRef.current) return;
          audioRef.current?.pause();
          setPhase('revealed');
          setCompletedCount((c) => c + 1);
          recordActivityStat('handsFree', 1);

          if (ttsEnabled && ttsSupported) {
            const clue = bird.voiceDesc || bird.fieldMarks[0] || '';
            const shortClue = clue.split('.')[0];
            await speakFrench(`C’était : ${bird.frenchName}. ${shortClue}`);
          }
          if (!runningRef.current) return;
          if (autoAdvance) {
            timerRef.current = window.setTimeout(() => playIndex(list, safeIdx + 1), 3200);
          }
        }, waitSec * 1000);
      } catch {
        if (!runningRef.current) return;
        setStatusMsg('Erreur réseau audio, passage à la suivante…');
        timerRef.current = window.setTimeout(() => playIndex(list, safeIdx + 1), 1200);
      }
    },
    [waitSec, ttsEnabled, ttsSupported, autoAdvance, recordActivityStat]
  );

  const handleStart = () => {
    const shuffled = shuffle(pool);
    if (shuffled.length === 0) return;
    setQueue(shuffled);
    runningRef.current = true;
    setRunning(true);
    playIndex(shuffled, 0);
  };

  const handleNext = () => {
    if (!running || queue.length === 0) return;
    playIndex(queue, idx + 1);
  };

  const handleReplay = () => {
    if (!soundUrl || !audioRef.current) return;
    audioRef.current.src = soundUrl;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => {});
  };

  const handleSelfRate = (known: boolean) => {
    if (!currentBird) return;
    reviewCard(currentBird.id, known ? 2 : 0);
    handleNext();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="rounded-xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-pine dark:text-emerald-400">
              Voiture · Marche · Écoute active
            </div>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-ink dark:text-night-ink">
              Révision audio mains-libres
            </h2>
            <p className="mt-1 text-xs text-ink-muted dark:text-night-muted">
              Écoutez un chant réel, devinez pendant le compte à rebours, puis écoutez la réponse
              annoncée à voix haute en français.
            </p>
          </div>
          <div className="font-mono text-xs text-ink-muted dark:text-night-muted">
            {completedCount} écoutées (session)
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Sélection ({pool.length} espèces)
            </label>
            <select
              value={deckKey}
              disabled={running}
              onChange={(e) => setDeckKey(e.target.value)}
              className="w-full rounded-lg border border-stone bg-parchment/70 px-3 py-2 text-xs font-medium text-ink disabled:opacity-60 dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
            >
              <option value="alps_birds">Oiseaux alpins &amp; montagne</option>
              <option value="beginner_birds">Oiseaux communs (Débutant)</option>
              <option value="nemesis">Mes bêtes noires ({nemesisIds.length})</option>
              {taxonomy.learningPaths
                .filter((p) => !p.id.includes('mammif') && !p.id.includes('herpet') && !p.id.includes('poisson') && !p.id.includes('papillon'))
                .map((p) => (
                  <option key={p.id} value={`path:${p.id}`}>
                    {p.title}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Temps pour deviner
            </label>
            <div className="flex gap-1.5">
              {([3, 5, 8] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setWaitSec(sec)}
                  className={`flex-1 rounded-lg border py-2 font-mono text-xs font-medium ${
                    waitSec === sec
                      ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                      : 'border-stone bg-parchment text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                  }`}
                >
                  {sec} s
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-end gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink dark:text-night-ink">
              <input
                type="checkbox"
                checked={ttsEnabled}
                disabled={!ttsSupported}
                onChange={(e) => setTtsEnabled(e.target.checked)}
                className="accent-pine"
              />
              Annonce vocale FR {!ttsSupported ? '(indisponible)' : ''}
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink dark:text-night-ink">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => setAutoAdvance(e.target.checked)}
                className="accent-pine"
              />
              Enchaîner automatiquement
            </label>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-stone bg-card p-6 text-center dark:border-night-border dark:bg-night-card">
        {!running ? (
          <div className="space-y-4 py-6">
            <Headphones className="mx-auto h-10 w-10 text-pine dark:text-emerald-400" />
            <p className="mx-auto max-w-md text-sm text-ink-muted dark:text-night-muted">
              Appuyez sur Démarrer pour lancer la session audio continue. Idéal les yeux fermés ou
              en marchant sur le sentier.
            </p>
            <button
              type="button"
              onClick={handleStart}
              className="inline-flex items-center gap-2 rounded-lg bg-pine px-6 py-3 text-sm font-semibold text-white hover:bg-pine-dark dark:bg-emerald-700"
            >
              <Play className="h-4 w-4" />
              Démarrer la session mains-libres
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {phase === 'loading' && (
              <div className="flex flex-col items-center justify-center gap-2 py-10 text-sm text-ink-muted">
                <Loader2 className="h-6 w-6 animate-spin text-pine dark:text-emerald-400" />
                Chargement de l’enregistrement suivant…
              </div>
            )}

            {phase === 'listening' && (
              <div className="space-y-4 py-6">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-pine bg-pine-soft/50 font-mono text-3xl font-semibold text-pine dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {countdown}s
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-sm font-medium text-ink dark:text-night-ink">
                    <Volume2 className="h-4 w-4 text-ochre" />
                    Écoutez attentivement… quelle est cette espèce ?
                  </div>
                  <p className="mt-1 text-xs text-ink-muted dark:text-night-muted">
                    Révélation vocale et visuelle dans {countdown} seconde{countdown > 1 ? 's' : ''}.
                  </p>
                </div>
              </div>
            )}

            {phase === 'revealed' && currentBird && (
              <div className="space-y-4 text-left">
                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <div className="h-28 w-36 shrink-0 overflow-hidden rounded-lg border border-stone dark:border-night-border">
                    <BirdImage bird={currentBird} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-pine dark:text-emerald-400">
                      Réponse
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                      {currentBird.frenchName}
                    </h3>
                    <p className="text-xs italic text-ink-muted dark:text-night-muted">
                      {currentBird.scientificName} · {currentBird.family}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                      {currentBird.voiceDesc || currentBird.fieldMarks[0] || currentBird.briefDescription}
                    </p>
                    <button
                      type="button"
                      onClick={() => openBirdDetail(currentBird.id)}
                      className="mt-2 text-xs font-medium text-pine hover:underline dark:text-emerald-400"
                    >
                      Ouvrir la fiche complète →
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSelfRate(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#8c3b32]/40 bg-[#f6eae8] py-2.5 text-xs font-medium text-[#702b24] hover:opacity-90 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
                  >
                    <VolumeX className="h-3.5 w-3.5" />
                    À revoir (SM-2)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelfRate(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-pine py-2.5 text-xs font-medium text-white hover:bg-pine-dark dark:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Je l’avais reconnue
                  </button>
                </div>
              </div>
            )}

            {statusMsg && <p className="text-xs text-ink-muted dark:text-night-muted">{statusMsg}</p>}

            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-stone pt-4 dark:border-night-border">
              <button
                type="button"
                onClick={handleReplay}
                disabled={!soundUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone bg-parchment px-3.5 py-2 text-xs font-medium text-ink hover:border-pine disabled:opacity-40 dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Rejouer le chant
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone bg-parchment px-3.5 py-2 text-xs font-medium text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Suivante
              </button>
              <button
                type="button"
                onClick={stopSession}
                className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-parchment hover:opacity-90 dark:bg-night-ink dark:text-night-bg"
              >
                <Pause className="h-3.5 w-3.5" />
                Arrêter
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

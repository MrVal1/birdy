import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  Feather,
  Flame,
  GitCompareArrows,
  Headphones,
  HelpCircle,
  Layers,
  Mountain,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import type { AltitudeBeltId, Bird, LearningPath, TaxonomyData } from '../types/bird';
import { ALTITUDE_BELT_LABELS, DIFFICULTY_META } from '../data/constants';
import { TRICKY_PLUMAGES, type PlumageCategory, type TrickyPlumageEntry } from '../data/plumageData';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';
import { AudioPlayer } from './AudioPlayer';
import { HandsFreeAudioView } from './HandsFreeAudioView';

interface LearnStudioViewProps {
  birds: Bird[];
  byId: Map<string, Bird>;
  taxonomy: TaxonomyData;
  initialBeltQuiz?: AltitudeBeltId | null;
  onClearInitialBeltQuiz?: () => void;
  initialCustomQuiz?: { ids: string[]; label: string } | null;
  onClearInitialCustomQuiz?: () => void;
  onJumpToCompare?: (ids: string[]) => void;
}

type LearnTab = 'paths' | 'plumages' | 'flashcards' | 'quiz' | 'handsfree';
type QuizMode = 'photo' | 'silhouette' | 'plumage' | 'clue' | 'alpine' | 'audio' | 'duel';
type FlashMode = 'photo_to_name' | 'name_to_marks' | 'audio_to_name';

interface QuizQuestion {
  target: Bird;
  options: Bird[];
  prompt: string;
  mode: QuizMode;
  correctLabel?: string;
  optionLabels?: string[];
  correctIdx: number;
  plumageEntry?: TrickyPlumageEntry;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const LearnStudioView: React.FC<LearnStudioViewProps> = ({
  birds,
  byId,
  taxonomy,
  initialBeltQuiz,
  onClearInitialBeltQuiz,
  initialCustomQuiz,
  onClearInitialCustomQuiz,
  onJumpToCompare,
}) => {
  const {
    state,
    getProgress,
    reviewCard,
    recordQuizResult,
    recordConfusion,
    recordActivityStat,
    openBirdDetail,
    dueCount,
    masteredCount,
    nemesisIds,
    topConfusionPairs,
  } = useUserStore();

  const [tab, setTab] = useState<LearnTab>('paths');
  const [plumageFilter, setPlumageFilter] = useState<'all' | PlumageCategory>('all');
  const [customDeck, setCustomDeck] = useState<{ ids: string[]; label: string } | null>(null);

  // Flashcards state
  const [deckKey, setDeckKey] = useState<string>('path:oiseaux_alpes');
  const [flashMode, setFlashMode] = useState<FlashMode>('photo_to_name');
  const [deckIndex, setDeckIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Quiz state
  const [quizMode, setQuizMode] = useState<QuizMode>('photo');
  const [quizDeckKey, setQuizDeckKey] = useState<string>('alps_specialists');
  const [quizLength, setQuizLength] = useState<10 | 20>(10);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[] | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Handle jump from Alpine transect quiz button
  useEffect(() => {
    if (initialBeltQuiz) {
      setTab('quiz');
      setQuizMode('photo');
      setQuizDeckKey(`belt:${initialBeltQuiz}`);
      onClearInitialBeltQuiz?.();
    }
  }, [initialBeltQuiz, onClearInitialBeltQuiz]);

  const resolveDeck = (key: string): Bird[] => {
    if (key.startsWith('path:')) {
      const pid = key.slice(5);
      const path = taxonomy.learningPaths.find((p) => p.id === pid);
      if (path) {
        return path.birdIds.map((id) => byId.get(id)).filter((b): b is Bird => Boolean(b));
      }
    }
    if (key.startsWith('belt:')) {
      const bid = key.slice(5) as AltitudeBeltId;
      return birds.filter((b) => b.inAlps && b.altitudeBelts.includes(bid));
    }
    if (key === 'alps_specialists') {
      return birds.filter((b) => b.alpineTier === 'specialiste' || b.alpineTier === 'montagnard');
    }
    if (key === 'class:oiseau' || key === 'class:mammifere' || key === 'class:reptile' || key === 'class:amphibien' || key === 'class:poisson' || key === 'class:papillon') {
      const cls = key.slice(6);
      return birds.filter((b) => b.animalClass === cls && b.isRegular);
    }
    if (key === 'beginner') {
      return birds.filter((b) => b.difficulty === 'debutant' && b.isRegular);
    }
    if (key === 'curated') {
      return birds.filter((b) => b.isCurated);
    }
    if (key === 'favorites') {
      return birds.filter((b) => getProgress(b.id).favorite);
    }
    if (key === 'nemesis') {
      const list = nemesisIds.map((id) => byId.get(id)).filter((b): b is Bird => Boolean(b));
      return list.length > 0 ? list : birds.filter((b) => b.isCurated).slice(0, 12);
    }
    if (key === 'custom:briefing' && customDeck) {
      return customDeck.ids.map((id) => byId.get(id)).filter((b): b is Bird => Boolean(b));
    }
    if (key === 'due') {
      const now = Date.now();
      return birds.filter((b) => {
        const p = getProgress(b.id);
        return p.nextReview > 0 && p.nextReview <= now && !p.mastered;
      });
    }
    return birds.filter((b) => b.isRegular && b.photoUrl);
  };

  const flashDeck = useMemo(() => {
    const raw = resolveDeck(deckKey).filter((b) =>
      flashMode === 'audio_to_name' ? Boolean(b.inatId) : true
    );
    return raw.length > 0 ? raw : birds.filter((b) => b.isCurated).slice(0, 20);
  }, [deckKey, flashMode, birds, state.progress]);

  const currentCard = flashDeck[deckIndex % Math.max(1, flashDeck.length)];

  // Space to flip flashcard
  useEffect(() => {
    if (tab !== 'flashcards') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab]);

  const handleReview = (quality: 0 | 1 | 2 | 3) => {
    if (!currentCard) return;
    reviewCard(currentCard.id, quality);
    setFlipped(false);
    setTimeout(() => {
      setDeckIndex((i) => (i + 1) % flashDeck.length);
    }, 120);
  };

  const startPathFlashcards = (p: LearningPath) => {
    setDeckKey(`path:${p.id}`);
    setDeckIndex(0);
    setFlipped(false);
    setTab('flashcards');
  };

  const startPathQuiz = (p: LearningPath) => {
    setQuizDeckKey(`path:${p.id}`);
    setQuizMode('photo');
    setTab('quiz');
    generateQuiz(`path:${p.id}`, 'photo', 10);
  };

  const generateQuiz = (dKey = quizDeckKey, mode = quizMode, length = quizLength) => {
    let pool = resolveDeck(dKey);
    if (mode === 'audio') {
      pool = pool.filter((b) => Boolean(b.inatId));
    }
    if (mode === 'duel') {
      const duelPool = birds.filter((b) => b.confusions.length > 0);
      pool = duelPool.length >= 4 ? duelPool : birds.filter((b) => b.isCurated);
    }
    if (mode === 'silhouette') {
      // Priorité aux rapaces diurnes, planeurs alpins et espèces à silhouette marquée
      const silPool = pool.filter(
        (b) =>
          b.photoUrl &&
          (b.silhouette === 'rapace_diurne' ||
            b.silhouette === 'rapace_nocturne' ||
            b.silhouette === 'corvide' ||
            b.silhouette === 'ongule_montagne' ||
            b.silhouette === 'papillon_jour' ||
            b.isCurated)
      );
      pool = silPool.length >= 6 ? silPool : pool.filter((b) => Boolean(b.photoUrl));
    }
    if (mode === 'alpine') {
      pool = birds.filter((b) => b.inAlps && b.isCurated && b.altitudeBelts.length > 0);
    }
    if (pool.length < 4) {
      pool = birds.filter((b) => b.isCurated);
    }

    if (mode === 'plumage') {
      const entries = shuffle(TRICKY_PLUMAGES).slice(0, Math.min(length, TRICKY_PLUMAGES.length));
      const questions: QuizQuestion[] = [];
      for (const entry of entries) {
        const target = byId.get(entry.speciesId);
        if (!target) continue;
        const distractors = entry.distractorIds
          .map((id) => byId.get(id))
          .filter((b): b is Bird => Boolean(b) && b!.id !== target.id)
          .slice(0, 3);
        while (distractors.length < 3) {
          const cand = birds.find(
            (b) => b.animalClass === target.animalClass && b.id !== target.id && !distractors.some((d) => d.id === b.id)
          );
          if (!cand) break;
          distractors.push(cand);
        }
        const options = shuffle([target, ...distractors]);
        questions.push({
          target,
          options,
          prompt: `Plumage / morphologie difficile : ${entry.morphTitle}`,
          mode: 'plumage',
          correctIdx: options.findIndex((o) => o.id === target.id),
          plumageEntry: entry,
        });
      }
      setQuizQuestions(questions);
      setQIdx(0);
      setSelectedOpt(null);
      setScore(0);
      setStreak(0);
      setBestSessionStreak(0);
      setQuizFinished(false);
      return;
    }

  const targets = shuffle(pool).slice(0, Math.min(length, pool.length));
    const questions: QuizQuestion[] = targets.map((target) => {
      if (mode === 'alpine') {
        const beltKeys: AltitudeBeltId[] = ['nival', 'alpin', 'subalpin', 'montagnard', 'collineen'];
        const mainBelt = target.altitudeBelts[target.altitudeBelts.length - 1] || 'montagnard';
        const optionLabels = beltKeys.map((k) => ALTITUDE_BELT_LABELS[k]);
        return {
          target,
          options: [target],
          prompt: `Jusqu’à quel étage altitudinal principal peut-on observer « ${target.frenchName} » ?`,
          mode,
          optionLabels,
          correctIdx: beltKeys.indexOf(mainBelt),
        };
      }

      // Intelligent distractors: prefer same confusions, then same family/order/class!
      const distractorSet = new Map<string, Bird>();
      for (const c of target.confusions) {
        const cb = byId.get(c.id);
        if (cb && cb.id !== target.id && cb.animalClass === target.animalClass) distractorSet.set(cb.id, cb);
      }
      const sameFamily = shuffle(
        birds.filter((b) => b.family === target.family && b.id !== target.id && b.isRegular)
      );
      for (const f of sameFamily) {
        if (distractorSet.size >= 3) break;
        distractorSet.set(f.id, f);
      }
      const sameOrder = shuffle(
        birds.filter((b) => b.order === target.order && b.id !== target.id && b.isRegular)
      );
      for (const o of sameOrder) {
        if (distractorSet.size >= 3) break;
        distractorSet.set(o.id, o);
      }
      const sameClass = shuffle(
        birds.filter((b) => b.animalClass === target.animalClass && b.id !== target.id && b.isRegular)
      );
      for (const sc of sameClass) {
        if (distractorSet.size >= 3) break;
        distractorSet.set(sc.id, sc);
      }
      for (const fallback of shuffle(pool)) {
        if (distractorSet.size >= 3) break;
        if (fallback.id !== target.id) distractorSet.set(fallback.id, fallback);
      }

      const distractors = Array.from(distractorSet.values()).slice(0, 3);
      const options = shuffle([target, ...distractors]);
      const correctIdx = options.findIndex((o) => o.id === target.id);

      const prompt =
        mode === 'silhouette'
          ? 'Contre-jour : reconnaissez cette espèce à sa silhouette.'
          : mode === 'clue'
          ? 'Quelle espèce correspond à cet indice de terrain ?'
          : mode === 'audio'
          ? 'Écoutez cet enregistrement : de quelle espèce s’agit-il ?'
          : mode === 'duel'
          ? 'Duel d’espèces proches : identifiez précisément ce spécimen.'
          : 'Quelle est cette espèce ?';

      return { target, options, prompt, mode, correctIdx };
    });

    setQuizQuestions(questions);
    setQIdx(0);
    setSelectedOpt(null);
    setScore(0);
    setStreak(0);
    setBestSessionStreak(0);
    setQuizFinished(false);
  };

  // Handle jump from Briefing Rando Alpes
  useEffect(() => {
    if (initialCustomQuiz && initialCustomQuiz.ids.length >= 4) {
      setCustomDeck(initialCustomQuiz);
      setTab('quiz');
      setQuizMode('photo');
      setQuizDeckKey('custom:briefing');
      const customPool = initialCustomQuiz.ids
        .map((id) => byId.get(id))
        .filter((b): b is Bird => Boolean(b));
      const targets = shuffle(customPool).slice(0, Math.min(10, customPool.length));
      const qs: QuizQuestion[] = targets.map((target) => {
        const distractors = shuffle(
          customPool.filter((b) => b.id !== target.id && b.animalClass === target.animalClass)
        ).slice(0, 3);
        while (distractors.length < 3) {
          const fb = customPool.find((b) => b.id !== target.id && !distractors.some((d) => d.id === b.id));
          if (!fb) break;
          distractors.push(fb);
        }
        const options = shuffle([target, ...distractors]);
        return {
          target,
          options,
          prompt: `${initialCustomQuiz.label} — quelle est cette espèce ?`,
          mode: 'photo',
          correctIdx: options.findIndex((o) => o.id === target.id),
        };
      });
      setQuizQuestions(qs);
      setQIdx(0);
      setSelectedOpt(null);
      setScore(0);
      setStreak(0);
      setBestSessionStreak(0);
      setQuizFinished(false);
      onClearInitialCustomQuiz?.();
    }
  }, [initialCustomQuiz, byId, onClearInitialCustomQuiz]);

  const handleSelectOption = (idx: number) => {
    if (selectedOpt !== null || !quizQuestions) return;
    setSelectedOpt(idx);
    const q = quizQuestions[qIdx];
    const ok = idx === q.correctIdx;
    if (ok) {
      setScore((s) => s + 1);
      setStreak((st) => {
        const next = st + 1;
        setBestSessionStreak((b) => Math.max(b, next));
        return next;
      });
      reviewCard(q.target.id, 2);
      if (q.mode === 'duel' || q.mode === 'plumage') {
        recordActivityStat('duelCorrect', 1);
      }
    } else {
      setStreak(0);
      reviewCard(q.target.id, 0);
      const pickedBird = q.options[idx];
      if (q.mode !== 'alpine' && pickedBird && pickedBird.id !== q.target.id) {
        recordConfusion(q.target.id, pickedBird.id);
      }
    }
  };

  const handleNextQuestion = () => {
    if (!quizQuestions) return;
    if (qIdx + 1 >= quizQuestions.length) {
      setQuizFinished(true);
      recordQuizResult(score, quizQuestions.length, bestSessionStreak);
    } else {
      setQIdx((i) => i + 1);
      setSelectedOpt(null);
    }
  };

  const accuracy =
    state.quizStats.totalQuestions > 0
      ? Math.round((state.quizStats.totalCorrect / state.quizStats.totalQuestions) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Editorial studio header */}
      <header className="border-b border-stone pb-5 dark:border-night-border">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-pine dark:text-emerald-400">
          Apprentissage · Répétition espacée SM-2
        </div>
        <div className="mt-1 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl dark:text-night-ink">
              Apprendre la faune
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted dark:text-night-muted">
              {taxonomy.learningPaths.length} parcours thématiques guidés sur les 6 classes,
              cartes mémoire SM-2 et quiz multi-modes dont contre-jour et audio.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-5 text-xs">
            <div>
              <div className="font-mono text-lg font-semibold text-ink dark:text-night-ink">
                {masteredCount}
              </div>
              <div className="text-ink-muted dark:text-night-muted">Maîtrisées</div>
            </div>
            <div className="h-7 w-px bg-stone dark:bg-night-border" />
            <div>
              <div className="font-mono text-lg font-semibold text-glacier dark:text-sky-400">
                {dueCount}
              </div>
              <div className="text-ink-muted dark:text-night-muted">À réviser</div>
            </div>
            <div className="h-7 w-px bg-stone dark:bg-night-border" />
            <div>
              <div className="inline-flex items-center gap-1 font-mono text-lg font-semibold text-ochre dark:text-amber-300">
                <Flame className="h-3.5 w-3.5" />
                {state.streakDays}
              </div>
              <div className="text-ink-muted dark:text-night-muted">Jours</div>
            </div>
          </div>
        </div>

        {/* Sub-nav */}
        <div className="mt-5 flex flex-wrap gap-1.5">
          {[
            { id: 'paths' as LearnTab, label: `Parcours (${taxonomy.learningPaths.length})`, icon: Layers },
            { id: 'plumages' as LearnTab, label: `Plumages difficiles (${TRICKY_PLUMAGES.length})`, icon: Feather },
            { id: 'flashcards' as LearnTab, label: `Cartes SM-2${dueCount ? ` (${dueCount})` : ''}`, icon: BookOpen },
            { id: 'quiz' as LearnTab, label: 'Quiz multi-modes', icon: HelpCircle },
            { id: 'handsfree' as LearnTab, label: 'Audio mains-libres', icon: Headphones },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                    : 'border-stone bg-card text-ink-muted hover:text-ink dark:border-night-border dark:bg-night-card dark:text-night-muted'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* 1. PARCOURS GUIDÉS */}
      {tab === 'paths' && (
        <div className="space-y-6">
          {/* Mes bêtes noires — tracker de confusions personnelles */}
          {topConfusionPairs.length > 0 && (
            <section className="rounded-xl border border-[#8a5422]/35 bg-ochre-soft/50 p-4 dark:border-amber-800/50 dark:bg-amber-950/25">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#8a5422] dark:text-amber-300" />
                  <div>
                    <h2 className="font-display text-lg font-semibold text-ink dark:text-night-ink">
                      Mes bêtes noires ({nemesisIds.length} espèces à consolider)
                    </h2>
                    <p className="text-xs text-ink-muted dark:text-night-muted">
                      Paires confondues lors de vos derniers quiz — révisables en 1 clic.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeckKey('nemesis');
                    setDeckIndex(0);
                    setFlipped(false);
                    setTab('flashcards');
                  }}
                  className="rounded-lg bg-[#8a5422] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                >
                  Réviser mes bêtes noires
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {topConfusionPairs.slice(0, 6).map((pair) => {
                  const a = byId.get(pair.targetId);
                  const b = byId.get(pair.wrongId);
                  if (!a || !b) return null;
                  return (
                    <div
                      key={`${pair.targetId}-${pair.wrongId}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-stone bg-card px-2.5 py-1.5 text-xs dark:border-night-border dark:bg-night-card"
                    >
                      <span className="font-medium text-ink dark:text-night-ink">{a.frenchName}</span>
                      <span className="text-ink-muted">↔</span>
                      <span className="text-ink-muted dark:text-night-muted">{b.frenchName}</span>
                      <span className="font-mono text-[10px] text-[#8a5422] dark:text-amber-300">
                        ×{pair.count}
                      </span>
                      {onJumpToCompare && (
                        <button
                          type="button"
                          onClick={() => onJumpToCompare([a.id, b.id])}
                          title="Comparer côte à côte"
                          className="text-pine hover:opacity-75 dark:text-emerald-400"
                        >
                          <GitCompareArrows className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {taxonomy.learningPaths.map((p) => {
            const total = p.birdIds.length;
            const done = p.birdIds.filter((id) => getProgress(id).mastered).length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const dm = DIFFICULTY_META[p.level];
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-stone bg-card p-5 shadow-xs transition-all hover:border-pine/40 dark:border-night-border dark:bg-night-card"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.id.includes('alpes') || p.id.includes('sommets') ? (
                        <Mountain className="h-4.5 w-4.5" />
                      ) : (
                        <Mountain className="h-4 w-4" />
                      )}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${dm.className}`}>
                      {dm.label}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-ink dark:text-night-ink">
                    {p.title}
                  </h3>
                  <p className="text-xs font-medium text-ink-muted dark:text-night-muted">{p.subtitle}</p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                    {p.description}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-stone/70 pt-3 dark:border-night-border">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] font-medium">
                      <span className="text-ink-muted dark:text-night-muted">
                        {done} / {total} maîtrisées
                      </span>
                      <span className="font-mono font-semibold text-ink dark:text-night-ink">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-stone/70 dark:bg-night-elevated">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: p.color }}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startPathFlashcards(p)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-pine-soft py-2 text-xs font-semibold text-pine hover:bg-pine hover:text-white dark:bg-emerald-950/70 dark:text-emerald-300 dark:hover:bg-emerald-700"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Flashcards
                    </button>
                    <button
                      type="button"
                      onClick={() => startPathQuiz(p)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone bg-parchment py-2 text-xs font-semibold text-ink hover:border-pine hover:text-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Quiz
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* 1b. PLUMAGES DIFFICILES (Mâle / Femelle / Juvénile / Hiver) */}
      {tab === 'plumages' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone pb-3 dark:border-night-border">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all' as const, label: `Tous (${TRICKY_PLUMAGES.length})` },
                { id: 'dimorphisme' as const, label: 'Dimorphisme Mâle / Femelle' },
                { id: 'juvenile' as const, label: 'Juvéniles' },
                { id: 'hiver' as const, label: 'Mues d’hiver & éclipse' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPlumageFilter(f.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    plumageFilter === f.id
                      ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                      : 'border-stone bg-card text-ink-muted hover:text-ink dark:border-night-border dark:bg-night-card dark:text-night-muted'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setQuizMode('plumage');
                setTab('quiz');
                generateQuiz('alps_specialists', 'plumage', 10);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-pine px-3.5 py-2 text-xs font-medium text-white hover:bg-pine-dark dark:bg-emerald-700"
            >
              <Play className="h-3.5 w-3.5" />
              Quiz Femelles &amp; Hivernaux
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {TRICKY_PLUMAGES.filter((e) => plumageFilter === 'all' || e.category === plumageFilter).map((entry) => {
              const bird = byId.get(entry.speciesId);
              if (!bird) return null;
              return (
                <article
                  key={entry.id}
                  className="flex flex-col rounded-xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card"
                >
                  <div className="flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => openBirdDetail(bird.id)}
                      className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-stone/70 dark:border-night-border"
                    >
                      <BirdImage bird={bird} className="h-full w-full" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <span className="rounded bg-stone/70 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ink-muted dark:bg-night-elevated dark:text-night-muted">
                        {entry.category === 'dimorphisme'
                          ? 'Dimorphisme M/F'
                          : entry.category === 'juvenile'
                          ? 'Juvénile'
                          : 'Plumage d’hiver'}
                      </span>
                      <button
                        type="button"
                        onClick={() => openBirdDetail(bird.id)}
                        className="mt-1 block text-left font-display text-lg font-semibold text-ink hover:text-pine dark:text-night-ink"
                      >
                        {bird.frenchName}
                      </button>
                      <p className="text-xs font-medium text-pine dark:text-emerald-400">
                        {entry.morphTitle}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs text-ink-muted dark:text-night-muted">
                    <strong className="text-ink dark:text-night-ink">Référence adulte :</strong>{' '}
                    {entry.adultStandard}
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-ink/90 dark:text-night-ink/90">
                    {entry.trickyTraits.map((t, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-pine dark:bg-emerald-400" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-3 text-[11px] font-medium text-[#6d451d] dark:text-amber-200">
                    Règle clé : {entry.keyRule}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. FLASHCARDS SM-2 */}
      {tab === 'flashcards' && (
        <div className="mx-auto max-w-2xl space-y-5">
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
            <select
              value={deckKey}
              onChange={(e) => {
                setDeckKey(e.target.value);
                setDeckIndex(0);
                setFlipped(false);
              }}
              className="rounded-xl border border-stone bg-parchment px-3 py-2 text-xs font-semibold text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
            >
              <option value="due">À réviser aujourd’hui ({dueCount})</option>
              <option value="nemesis">Mes bêtes noires ({nemesisIds.length})</option>
              <option value="alps_specialists">Toute la faune alpine &amp; montagne</option>
              <option value="class:mammifere">Mammifères de France &amp; Alpes</option>
              <option value="class:reptile">Reptiles de France</option>
              <option value="class:amphibien">Amphibiens de France</option>
              <option value="class:poisson">Poissons d’eau douce de France</option>
              <option value="class:papillon">Papillons de jour de France &amp; Alpes</option>
              <option value="class:oiseau">Oiseaux de France &amp; Alpes</option>
              <option value="beginner">Incontournables (Débutant)</option>
              <option value="curated">Toutes les fiches enrichies</option>
              <option value="favorites">Mes favoris</option>
              {taxonomy.learningPaths.map((p) => (
                <option key={p.id} value={`path:${p.id}`}>
                  Parcours : {p.title}
                </option>
              ))}
            </select>

            <div className="flex gap-1 rounded-xl border border-stone bg-parchment p-1 dark:border-night-border dark:bg-night-elevated">
              {[
                { id: 'photo_to_name' as FlashMode, label: 'Photo → Nom' },
                { id: 'name_to_marks' as FlashMode, label: 'Nom → Critères' },
                { id: 'audio_to_name' as FlashMode, label: 'Audio → Nom' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setFlashMode(m.id);
                    setFlipped(false);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    flashMode === m.id
                      ? 'bg-card text-ink shadow-xs dark:bg-night-card dark:text-night-ink'
                      : 'text-ink-muted'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {currentCard && (
            <div className="space-y-4">
              <div className="text-center text-xs font-medium text-ink-muted dark:text-night-muted">
                Carte <span className="font-mono font-semibold text-ink dark:text-night-ink">{deckIndex + 1}</span> / {flashDeck.length} · Touche <kbd className="rounded border border-stone bg-card px-1.5 py-0.5 font-mono text-[10px]">Espace</kbd> pour retourner
              </div>

              <div
                className="perspective-1000 cursor-pointer"
                onClick={() => setFlipped((f) => !f)}
              >
                <div
                  className={`transform-style-3d relative min-h-[390px] w-full transition-transform duration-500 ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* RECTO */}
                  <div className="backface-hidden absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-stone bg-card shadow-sm dark:border-night-border dark:bg-night-card">
                    {flashMode === 'photo_to_name' && (
                      <>
                        <BirdImage bird={currentCard} eager className="h-72 w-full" imgClassName="object-cover" />
                        <div className="flex flex-1 flex-col items-center justify-center p-5 text-center">
                          <span className="text-xs font-medium text-ink-muted dark:text-night-muted">
                            {currentCard.familyFr} · {currentCard.alpineTier === 'specialiste' ? 'Spécialiste alpin' : 'France'}
                          </span>
                          <p className="mt-2 font-display text-lg font-semibold text-pine dark:text-emerald-300">
                            Cliquez pour révéler l’espèce
                          </p>
                        </div>
                      </>
                    )}
                    {flashMode === 'name_to_marks' && (
                      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                        <span className="mb-2 rounded-full bg-pine-soft px-3 py-1 text-xs font-semibold text-pine dark:bg-emerald-950/60 dark:text-emerald-300">
                          {currentCard.orderFr} › {currentCard.family}
                        </span>
                        <h3 className="font-display text-4xl font-semibold text-ink dark:text-night-ink">
                          {currentCard.frenchName}
                        </h3>
                        <p className="mt-1 italic text-ink-muted dark:text-night-muted">
                          {currentCard.scientificName}
                        </p>
                        <p className="mt-6 text-sm text-ink-muted dark:text-night-muted">
                          Rappelez-vous son plumage, sa voix, son habitat et son altitude avant de retourner !
                        </p>
                      </div>
                    )}
                    {flashMode === 'audio_to_name' && (
                      <div
                        className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-pine-soft text-pine dark:bg-emerald-950/60 dark:text-emerald-300">
                          <Volume2 className="h-8 w-8" />
                        </div>
                        <h3 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                          Quel oiseau chante ici ?
                        </h3>
                        <div className="w-full max-w-md text-left">
                          <AudioPlayer bird={currentCard} compact />
                        </div>
                        <button
                          type="button"
                          onClick={() => setFlipped(true)}
                          className="mt-2 rounded-xl bg-pine px-4 py-2 text-xs font-semibold text-white"
                        >
                          Révéler la réponse
                        </button>
                      </div>
                    )}
                  </div>

                  {/* VERSO */}
                  <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-2xl border border-pine/30 bg-card p-6 shadow-sm dark:border-emerald-700/50 dark:bg-night-card">
                    <div className="flex items-start gap-4">
                      <BirdImage bird={currentCard} className="h-24 w-32 shrink-0 rounded-xl" />
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                          {currentCard.frenchName}
                        </h3>
                        <p className="text-xs italic text-ink-muted dark:text-night-muted">
                          {currentCard.scientificName} · {currentCard.family}
                        </p>
                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                          {currentCard.briefDescription}
                        </p>
                      </div>
                    </div>

                    {currentCard.fieldMarks.length > 0 && (
                      <div className="mt-4 rounded-xl bg-pine-soft/60 p-3.5 dark:bg-emerald-950/40">
                        <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-pine dark:text-emerald-300">
                          Critères clés
                        </div>
                        <ul className="space-y-1 text-xs text-ink dark:text-night-ink">
                          {currentCard.fieldMarks.slice(0, 3).map((m, i) => (
                            <li key={i}>• {m}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {currentCard.voiceDesc && (
                      <p className="mt-3 text-xs text-ink-muted dark:text-night-muted">
                        <strong className="text-ink dark:text-night-ink">Voix :</strong> {currentCard.voiceDesc}
                      </p>
                    )}

                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openBirdDetail(currentCard.id);
                        }}
                        className="text-xs font-semibold text-pine hover:underline dark:text-emerald-400"
                      >
                        Ouvrir la fiche complète →
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* SM-2 Rating buttons */}
              <div className="grid grid-cols-4 gap-2">
                {[
                  { q: 0 as const, label: 'À revoir', sub: '10 min', cls: 'bg-rose-600 hover:bg-rose-700 text-white' },
                  { q: 1 as const, label: 'Difficile', sub: '1 jour', cls: 'bg-amber-600 hover:bg-amber-700 text-white' },
                  { q: 2 as const, label: 'Bien', sub: '4 jours', cls: 'bg-glacier hover:opacity-90 text-white' },
                  { q: 3 as const, label: 'Maîtrisé', sub: '14+ jours', cls: 'bg-pine hover:bg-pine-dark text-white' },
                ].map((btn) => (
                  <button
                    key={btn.q}
                    type="button"
                    onClick={() => handleReview(btn.q)}
                    className={`rounded-xl px-2 py-2.5 text-center transition-transform active:scale-95 ${btn.cls}`}
                  >
                    <div className="text-xs font-bold sm:text-sm">{btn.label}</div>
                    <div className="text-[10px] opacity-85">{btn.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. QUIZ MULTI-MODES */}
      {tab === 'quiz' && (
        <div className="mx-auto max-w-3xl space-y-5">
          {!quizQuestions || quizFinished ? (
            <div className="space-y-6 rounded-xl border border-stone bg-card p-6 sm:p-7 dark:border-night-border dark:bg-night-card">
              {quizFinished && quizQuestions && (
                <div className="rounded-2xl border border-pine/25 bg-pine-soft/60 p-5 text-center dark:border-emerald-800/50 dark:bg-emerald-950/35">
                  <Award className="mx-auto h-10 w-10 text-ochre" />
                  <h3 className="mt-2 font-display text-2xl font-semibold text-ink dark:text-night-ink">
                    Session terminée : {score} / {quizQuestions.length}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted dark:text-night-muted">
                    Meilleure série : {bestSessionStreak} · Précision globale : {accuracy}%
                  </p>
                </div>
              )}

              <div>
                <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                  Configurer votre session de quiz
                </h2>
                <p className="mt-1 text-xs text-ink-muted dark:text-night-muted">
                  Les distracteurs sont choisis intelligemment parmi les sosies et la même famille !
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    Mode de quiz
                  </label>
                  <select
                    value={quizMode}
                    onChange={(e) => setQuizMode(e.target.value as QuizMode)}
                    className="w-full rounded-xl border border-stone bg-parchment px-3 py-2.5 text-sm font-medium text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <option value="photo">Photo → Identifier l’espèce</option>
                    <option value="silhouette">Contre-jour / Silhouette en vol</option>
                    <option value="plumage">Femelles, Juvéniles &amp; Hivernaux</option>
                    <option value="clue">Indices &amp; description → Espèce</option>
                    <option value="alpine">Étage altitudinal des Alpes</option>
                    <option value="duel">Duel de sosies (ne pas confondre)</option>
                    <option value="audio">Chant &amp; cris (audio réel)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    Thème / Sélection
                  </label>
                  <select
                    value={quizDeckKey}
                    onChange={(e) => setQuizDeckKey(e.target.value)}
                    className="w-full rounded-xl border border-stone bg-parchment px-3 py-2.5 text-sm font-medium text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <option value="alps_specialists">Toute la faune alpine &amp; montagne</option>
                    <option value="nemesis">Mes bêtes noires ({nemesisIds.length})</option>
                    {customDeck && (
                      <option value="custom:briefing">Sortie : {customDeck.label}</option>
                    )}
                    <option value="class:mammifere">Mammifères de France &amp; Alpes</option>
                    <option value="class:reptile">Reptiles de France</option>
                    <option value="class:amphibien">Amphibiens de France</option>
                    <option value="class:poisson">Poissons d’eau douce de France</option>
                    <option value="class:papillon">Papillons de jour de France &amp; Alpes</option>
                    <option value="class:oiseau">Oiseaux de France &amp; Alpes</option>
                    <option value="beginner">Incontournables (Débutant)</option>
                    <option value="curated">Toutes les fiches enrichies ({taxonomy.stats.curated})</option>
                    <option value="belt:nival">Étage Nival (&gt; 2 800 m)</option>
                    <option value="belt:alpin">Étage Alpin (2 200 – 2 800 m)</option>
                    <option value="belt:subalpin">Étage Subalpin (1 600 – 2 200 m)</option>
                    <option value="belt:montagnard">Étage Montagnard (800 – 1 600 m)</option>
                    <option value="belt:collineen">Étage Collinéen (&lt; 800 m)</option>
                    {taxonomy.learningPaths.map((p) => (
                      <option key={p.id} value={`path:${p.id}`}>
                        Parcours : {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {[10, 20].map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setQuizLength(len as 10 | 20)}
                      className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
                        quizLength === len
                          ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                          : 'border-stone bg-parchment text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                      }`}
                    >
                      {len} questions
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => generateQuiz()}
                  className="inline-flex items-center gap-2 rounded-xl bg-pine px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-pine-dark dark:bg-emerald-700"
                >
                  <Play className="h-4 w-4" />
                  Lancer le quiz
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const q = quizQuestions[qIdx];
              const labels = q.optionLabels || q.options.map((o) => o.frenchName);
              return (
                <div className="space-y-5 rounded-xl border border-stone bg-card p-6 dark:border-night-border dark:bg-night-card">
                  {/* Progress */}
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-xs font-semibold text-ink-muted dark:text-night-muted">
                      Question <span className="font-mono text-ink dark:text-night-ink">{qIdx + 1}</span> / {quizQuestions.length}
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <span className="text-pine dark:text-emerald-400">Score : {score}</span>
                      <span className="text-ochre">Série : {streak}</span>
                      <button
                        type="button"
                        onClick={() => setQuizQuestions(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone px-2 py-1 text-[11px] text-ink-muted hover:text-ink dark:border-night-border"
                      >
                        <RotateCcw className="h-3 w-3" /> Quitter
                      </button>
                    </div>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-stone/70 dark:bg-night-elevated">
                    <div
                      className="h-full rounded-full bg-pine transition-all duration-300 dark:bg-emerald-600"
                      style={{ width: `${((qIdx + 1) / quizQuestions.length) * 100}%` }}
                    />
                  </div>

                  <h3 className="font-display text-xl font-semibold text-ink dark:text-night-ink">
                    {q.prompt}
                  </h3>

                  {/* Stimulus */}
                  {(q.mode === 'photo' || q.mode === 'duel' || q.mode === 'alpine') && (
                    <BirdImage
                      bird={q.target}
                      eager
                      className="mx-auto aspect-[16/10] max-h-72 w-full rounded-2xl border border-stone dark:border-night-border"
                      imgClassName="object-cover"
                    />
                  )}
                  {q.mode === 'silhouette' && (
                    <div className="relative mx-auto aspect-[16/10] max-h-72 w-full overflow-hidden rounded-2xl border border-stone bg-gradient-to-b from-[#6d9ac0] via-[#b7d1e3] to-[#f1e4c8] dark:border-night-border">
                      <BirdImage
                        bird={q.target}
                        eager
                        className="h-full w-full bg-transparent"
                        imgClassName={`object-cover transition-all duration-700 ${
                          selectedOpt === null ? 'brightness-0 contrast-200 opacity-90' : 'brightness-100 contrast-100 opacity-100'
                        }`}
                      />
                      {selectedOpt === null && (
                        <div className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-black/65 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                          Mode Contre-jour · photo révélée après réponse
                        </div>
                      )}
                    </div>
                  )}
                  {q.mode === 'plumage' && q.plumageEntry && (
                    <div className="rounded-xl border border-stone bg-[#f2efe8] p-5 text-sm leading-relaxed text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink">
                      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-pine dark:text-emerald-400">
                        {q.plumageEntry.category === 'dimorphisme'
                          ? 'Dimorphisme Mâle / Femelle'
                          : q.plumageEntry.category === 'juvenile'
                          ? 'Plumage juvénile'
                          : 'Plumage d’hiver / éclipse'}
                      </div>
                      <p className="font-medium">{q.plumageEntry.quizScenario}</p>
                      {selectedOpt !== null && (
                        <p className="mt-2 border-t border-stone pt-2 text-xs text-ink-muted dark:border-night-border dark:text-night-muted">
                          {q.plumageEntry.keyRule}
                        </p>
                      )}
                    </div>
                  )}
                  {q.mode === 'clue' && (
                    <div className="rounded-2xl border border-pine/25 bg-pine-soft/50 p-5 text-sm leading-relaxed text-ink dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-night-ink">
                      {q.target.fieldMarks.length > 0 ? (
                        <ul className="space-y-1.5">
                          {q.target.fieldMarks.slice(0, 3).map((m, i) => (
                            <li key={i}>• {m}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>
                          {q.target.briefDescription.replace(
                            new RegExp(q.target.frenchName, 'gi'),
                            'Cet oiseau'
                          )}
                        </p>
                      )}
                    </div>
                  )}
                  {q.mode === 'audio' && <AudioPlayer bird={q.target} compact />}

                  {/* Options */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {labels.map((label, idx) => {
                      const isCorrect = idx === q.correctIdx;
                      const isSelected = idx === selectedOpt;
                      let cls =
                        'border-stone bg-parchment/70 text-ink hover:border-pine hover:bg-pine-soft/50 dark:border-night-border dark:bg-night-elevated dark:text-night-ink';
                      if (selectedOpt !== null) {
                        if (isCorrect) {
                          cls = 'border-emerald-600 bg-emerald-600 text-white';
                        } else if (isSelected) {
                          cls = 'border-rose-600 bg-rose-600 text-white';
                        } else {
                          cls = 'border-stone/60 bg-parchment/30 text-ink-muted opacity-60 dark:border-night-border';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={selectedOpt !== null}
                          onClick={() => handleSelectOption(idx)}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-all ${cls}`}
                        >
                          <span>{label}</span>
                          {selectedOpt !== null && isCorrect && <Check className="h-4 w-4 shrink-0" />}
                          {selectedOpt !== null && isSelected && !isCorrect && (
                            <X className="h-4 w-4 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Immediate feedback */}
                  {selectedOpt !== null && (
                    <div className="space-y-3 rounded-2xl border border-stone bg-parchment/70 p-4 dark:border-night-border dark:bg-night-elevated">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-base font-semibold text-ink dark:text-night-ink">
                          {q.target.frenchName}{' '}
                          <span className="text-xs font-normal italic text-ink-muted">
                            ({q.target.scientificName})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => openBirdDetail(q.target.id)}
                          className="text-xs font-semibold text-pine hover:underline dark:text-emerald-400"
                        >
                          Voir la fiche →
                        </button>
                      </div>
                      <p className="text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                        {q.target.fieldMarks[0] || q.target.briefDescription}
                      </p>
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="w-full rounded-xl bg-pine py-2.5 text-sm font-semibold text-white hover:bg-pine-dark dark:bg-emerald-700"
                      >
                        {qIdx + 1 >= quizQuestions.length ? 'Voir mon résultat' : 'Question suivante →'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* 4. AUDIO MAINS-LIBRES */}
      {tab === 'handsfree' && (
        <HandsFreeAudioView birds={birds} byId={byId} taxonomy={taxonomy} />
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, HelpCircle, X } from 'lucide-react';
import type { Bird } from '../types/bird';
import { ANIMAL_CLASS_META } from '../data/constants';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';

interface SpeciesOfTheDayProps {
  birds: Bird[];
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export const SpeciesOfTheDay: React.FC<SpeciesOfTheDayProps> = ({ birds }) => {
  const { openBirdDetail, state, recordActivityStat } = useUserStore();
  const [hidden, setHidden] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  const todayKey = new Date().toISOString().slice(0, 10);
  const currentMonth = new Date().getMonth() + 1;

  const daily = useMemo(() => {
    const curatedActive = birds.filter(
      (b) => b.isCurated && b.photoUrl && b.activeMonths?.includes(currentMonth)
    );
    const pool = curatedActive.length >= 10 ? curatedActive : birds.filter((b) => b.isCurated && b.photoUrl);
    if (pool.length === 0) return null;

    const h = hashString(todayKey);
    const target = pool[h % pool.length];

    // 2 distracteurs de la même classe
    const sameClass = pool.filter((b) => b.id !== target.id && b.animalClass === target.animalClass);
    const d1 = sameClass[(h >> 3) % Math.max(1, sameClass.length)] || pool[(h + 1) % pool.length];
    const d2 = sameClass[(h >> 5) % Math.max(1, sameClass.length)] || pool[(h + 2) % pool.length];
    const uniqueOpts = [target, d1, d2].filter(
      (item, i, arr) => item && arr.findIndex((x) => x.id === item.id) === i
    );
    while (uniqueOpts.length < 3 && pool.length >= 3) {
      const cand = pool[(h + uniqueOpts.length * 7) % pool.length];
      if (!uniqueOpts.some((x) => x.id === cand.id)) uniqueOpts.push(cand);
    }

    // Rotation déterministe des options
    const shift = h % uniqueOpts.length;
    const options = [...uniqueOpts.slice(shift), ...uniqueOpts.slice(0, shift)];

    const clue =
      target.fieldMarks[0] ||
      (target.voiceDesc ? target.voiceDesc.split('.')[0] : target.briefDescription);

    return { target, options, clue };
  }, [birds, todayKey, currentMonth]);

  if (!daily || hidden) return null;

  const { target, options, clue } = daily;
  const doneToday = state.dailyQuizDoneDate === todayKey;
  const classMeta = ANIMAL_CLASS_META[target.animalClass];

  return (
    <section className="rounded-xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => openBirdDetail(target.id)}
          className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-stone/70 bg-stone/30 dark:border-night-border"
        >
          <BirdImage bird={target} className="h-full w-full" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted dark:text-night-muted">
            <span className="text-pine dark:text-emerald-400">Espèce du jour</span>
            <span>·</span>
            <span className="font-mono normal-case">{todayKey}</span>
            <span>·</span>
            <span>{classMeta.singular}</span>
            {doneToday && (
              <span className="inline-flex items-center gap-0.5 rounded bg-pine-soft px-1.5 py-0.2 normal-case text-pine dark:bg-emerald-950/60 dark:text-emerald-300">
                <Check className="h-2.5 w-2.5" /> Question faite
              </span>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
            <button
              type="button"
              onClick={() => openBirdDetail(target.id)}
              className="font-display text-xl font-semibold text-ink hover:text-pine dark:text-night-ink"
            >
              {target.frenchName}
            </button>
            <span className="text-xs italic text-ink-muted dark:text-night-muted">
              {target.scientificName}
            </span>
          </div>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
            {target.funFact || target.fieldTip || target.briefDescription}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
          <button
            type="button"
            onClick={() => setQuizOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-pine/35 bg-pine-soft/60 px-3 py-1.5 text-xs font-medium text-pine hover:bg-pine hover:text-white dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {quizOpen ? 'Fermer la question' : 'Question éclair'}
          </button>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => openBirdDetail(target.id)}
              className="inline-flex items-center gap-1 font-medium text-pine hover:underline dark:text-emerald-400"
            >
              Fiche <ArrowRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setHidden(true)}
              aria-label="Masquer l'espèce du jour"
              className="text-ink-muted hover:text-ink dark:text-night-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {quizOpen && (
        <div className="mt-4 space-y-2.5 border-t border-stone/70 pt-3.5 dark:border-night-border">
          <div className="text-xs text-ink dark:text-night-ink">
            <strong>Indice de terrain :</strong> « {clue} » — de quelle espèce s’agit-il ?
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {options.map((opt) => {
              const isChosen = picked === opt.id;
              const isCorrect = opt.id === target.id;
              let cls =
                'border-stone bg-parchment/60 text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink';
              if (picked) {
                if (isCorrect) {
                  cls =
                    'border-pine bg-pine-soft text-pine dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                } else if (isChosen) {
                  cls =
                    'border-[#8c3b32] bg-[#f6eae8] text-[#702b24] dark:border-red-700 dark:bg-red-950/40 dark:text-red-200';
                } else {
                  cls = 'border-stone/60 opacity-50 dark:border-night-border';
                }
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => {
                    setPicked(opt.id);
                    recordActivityStat('dailyDone');
                  }}
                  className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${cls}`}
                >
                  {opt.frenchName}
                </button>
              );
            })}
          </div>
          {picked && (
            <p className="text-[11px] text-ink-muted dark:text-night-muted">
              {picked === target.id ? 'Exact ! ' : `C’était ${target.frenchName}. `}
              {target.fieldTip || target.briefDescription}
            </p>
          )}
        </div>
      )}
    </section>
  );
};

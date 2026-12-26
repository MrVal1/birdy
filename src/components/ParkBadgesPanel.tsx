import React, { useMemo } from 'react';
import { Check } from 'lucide-react';
import type { Bird } from '../types/bird';
import { evaluateParkCrests, type EvaluatedCrest } from '../data/parkBadgesAndLaw';
import { useUserStore } from '../hooks/useUserStore';

interface ParkBadgesPanelProps {
  birds: Bird[];
  byId: Map<string, Bird>;
}

const CrestSvg: React.FC<{ crest: EvaluatedCrest }> = ({ crest }) => {
  const fill = crest.unlocked ? crest.color : 'transparent';
  const stroke = crest.unlocked ? crest.color : 'currentColor';
  const opacity = crest.unlocked ? 1 : 0.35;

  const shapePath =
    crest.shape === 'shield'
      ? 'M50 8 L88 20 L84 62 Q78 82 50 94 Q22 82 16 62 L12 20 Z'
      : crest.shape === 'diamond'
      ? 'M50 6 L92 50 L50 94 L8 50 Z'
      : crest.shape === 'hexagon'
      ? 'M50 6 L90 28 L90 72 L50 94 L10 72 L10 28 Z'
      : '';

  return (
    <svg viewBox="0 0 100 100" className="h-20 w-20 shrink-0 text-ink dark:text-night-ink" aria-hidden="true">
      {crest.shape === 'circle' ? (
        <>
          <circle cx="50" cy="50" r="42" fill={fill} stroke={stroke} strokeWidth="2.5" opacity={opacity} />
          <circle cx="50" cy="50" r="35" fill="none" stroke={crest.unlocked ? '#f7f5f0' : stroke} strokeWidth="1" strokeDasharray="3 2" opacity={crest.unlocked ? 0.6 : 0.25} />
        </>
      ) : (
        <>
          <path d={shapePath} fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" opacity={opacity} />
          <path
            d={shapePath}
            transform="translate(50 50) scale(0.84) translate(-50 -50)"
            fill="none"
            stroke={crest.unlocked ? '#f7f5f0' : stroke}
            strokeWidth="1"
            strokeDasharray="3 2"
            opacity={crest.unlocked ? 0.6 : 0.25}
          />
        </>
      )}
      {/* Simple mountain / emblem motif inside */}
      <g
        fill="none"
        stroke={crest.unlocked ? '#f7f5f0' : 'currentColor'}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={crest.unlocked ? 0.95 : 0.4}
      >
        {crest.id === 'big-five-alpes' && <path d="M26 62 L42 36 L52 50 L62 32 L74 62 Z" />}
        {crest.id === 'survivants-neiges' && (
          <>
            <line x1="50" y1="28" x2="50" y2="72" />
            <line x1="28" y1="50" x2="72" y2="50" />
            <line x1="34" y1="34" x2="66" y2="66" />
            <line x1="66" y1="34" x2="34" y2="66" />
          </>
        )}
        {crest.id === 'maitre-sosies' && (
          <>
            <circle cx="42" cy="50" r="13" />
            <circle cx="58" cy="50" r="13" />
          </>
        )}
        {crest.id === 'oreille-or' && (
          <>
            <path d="M40 62 C34 52, 34 38, 46 34 C58 30, 68 40, 62 54 C58 62, 50 66, 48 70" />
            <path d="M46 48 Q52 44 54 52" />
          </>
        )}
        {crest.id === 'herpetologue' && <path d="M32 62 Q40 36 52 50 T68 38" />}
        {crest.id === 'pisteur-alpes' && (
          <>
            <ellipse cx="42" cy="36" rx="5" ry="7" />
            <ellipse cx="58" cy="36" rx="5" ry="7" />
            <ellipse cx="29" cy="50" rx="5" ry="6" />
            <ellipse cx="71" cy="50" rx="5" ry="6" />
            <ellipse cx="50" cy="64" rx="10" ry="8" />
          </>
        )}
      </g>
    </svg>
  );
};

export const ParkBadgesPanel: React.FC<ParkBadgesPanelProps> = ({ birds, byId }) => {
  const { state, openBirdDetail } = useUserStore();
  const crests = useMemo(() => evaluateParkCrests(birds, state), [birds, state]);
  const unlockedCount = crests.filter((c) => c.unlocked).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-stone pb-3 dark:border-night-border">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
            Écussons de Parcs Nationaux
          </h2>
          <p className="text-xs text-ink-muted dark:text-night-muted">
            Collection sobre de repères naturalistes débloqués au fil de vos observations et révisions.
          </p>
        </div>
        <div className="font-mono text-xs text-pine dark:text-emerald-400">
          {unlockedCount} / {crests.length} écussons obtenus
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {crests.map((crest) => {
          const pct = crest.target > 0 ? Math.min(100, Math.round((crest.current / crest.target) * 100)) : 0;
          return (
            <article
              key={crest.id}
              className={`flex flex-col rounded-xl border p-4 transition-colors ${
                crest.unlocked
                  ? 'border-pine/40 bg-card dark:border-emerald-700/60 dark:bg-night-card'
                  : 'border-stone bg-card/80 dark:border-night-border dark:bg-night-card/80'
              }`}
            >
              <div className="flex items-start gap-4">
                <CrestSvg crest={crest} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-ink-muted dark:text-night-muted">
                    <span>{crest.motto}</span>
                    {crest.unlocked && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-pine-soft px-1.5 py-0.2 normal-case text-pine dark:bg-emerald-950/60 dark:text-emerald-300">
                        <Check className="h-2.5 w-2.5" /> Obtenu
                      </span>
                    )}
                  </div>
                  <h3 className="mt-0.5 font-display text-lg font-semibold text-ink dark:text-night-ink">
                    {crest.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted dark:text-night-muted">
                    {crest.subtitle}
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-ink-muted dark:text-night-muted">
                  <span>Progression</span>
                  <span>
                    {crest.current} / {crest.target}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-stone dark:bg-night-elevated">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: crest.color }}
                  />
                </div>
              </div>

              {crest.items.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1 border-t border-stone/70 pt-2.5 dark:border-night-border">
                  {crest.items.map((item) => {
                    const exists = byId.has(item.id);
                    return exists ? (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openBirdDetail(item.id)}
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                          item.done
                            ? 'border-pine/30 bg-pine-soft text-pine dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'border-stone bg-parchment/60 text-ink-muted hover:border-pine dark:border-night-border dark:bg-night-elevated'
                        }`}
                      >
                        {item.done ? '✓ ' : ''}
                        {item.label}
                      </button>
                    ) : (
                      <span
                        key={item.id}
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                          item.done
                            ? 'border-pine/30 bg-pine-soft text-pine dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'border-stone bg-parchment/60 text-ink-muted dark:border-night-border dark:bg-night-elevated'
                        }`}
                      >
                        {item.done ? '✓ ' : ''}
                        {item.label}
                      </span>
                    );
                  })}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};

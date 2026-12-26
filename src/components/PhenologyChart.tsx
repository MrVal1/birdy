import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { Bird, PhenologyData } from '../types/bird';
import { fetchInatPhenology } from '../services/liveApis';
import { MONTH_LABELS_SHORT } from '../data/constants';

interface PhenologyChartProps {
  bird: Bird;
}

export const PhenologyChart: React.FC<PhenologyChartProps> = ({ bird }) => {
  const [data, setData] = useState<PhenologyData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    if (!bird.inatId) return;
    setLoading(true);
    fetchInatPhenology(bird.inatId)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bird.inatId]);

  if (!bird.inatId) return null;

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-stone bg-parchment/50 p-4 text-xs text-ink-muted dark:border-night-border dark:bg-night-elevated dark:text-night-muted">
        <Loader2 className="h-4 w-4 animate-spin text-pine" />
        Calcul de la phénologie mensuelle (France &amp; Alpes)...
      </div>
    );
  }

  if (!data) return null;

  const totalFr = data.france.reduce((a, b) => a + b, 0);
  const totalAlps = data.alps.reduce((a, b) => a + b, 0);

  if (totalFr === 0 && totalAlps === 0) return null;

  const W = 540;
  const H = 150;
  const padL = 12;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const colW = innerW / 12;

  return (
    <div className="rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-semibold text-ink dark:text-night-ink">
            Phénologie d’observation (Jan → Déc)
          </h4>
          <p className="text-[11px] text-ink-muted dark:text-night-muted">
            Activité relative mensuelle basée sur les observations iNaturalist
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-pine dark:text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-pine dark:bg-emerald-500" />
            France ({totalFr.toLocaleString('fr-FR')})
          </span>
          {totalAlps > 0 && (
            <span className="inline-flex items-center gap-1.5 text-glacier dark:text-sky-300">
              <span className="h-2.5 w-2.5 rounded-sm bg-glacier dark:bg-sky-400" />
              Alpes ({totalAlps.toLocaleString('fr-FR')})
            </span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Graphique de phénologie mensuelle">
        {/* Baseline */}
        <line
          x1={padL}
          y1={padT + innerH}
          x2={W - padR}
          y2={padT + innerH}
          stroke="currentColor"
          className="text-stone dark:text-night-border"
          strokeWidth="1"
        />

        {MONTH_LABELS_SHORT.map((label, i) => {
          const frRatio = data.france[i] / data.maxFrance;
          const alpsRatio = totalAlps > 0 ? data.alps[i] / data.maxAlps : 0;
          const frH = Math.max(data.france[i] > 0 ? 3 : 0, frRatio * innerH);
          const alpsH = Math.max(data.alps[i] > 0 ? 3 : 0, alpsRatio * innerH);
          const xBase = padL + i * colW;
          const barW = totalAlps > 0 ? colW * 0.34 : colW * 0.56;

          return (
            <g key={label}>
              <rect
                x={totalAlps > 0 ? xBase + colW * 0.14 : xBase + colW * 0.22}
                y={padT + innerH - frH}
                width={barW}
                height={frH}
                rx="3"
                className="fill-pine/85 dark:fill-emerald-500/85"
              >
                <title>{`France — ${label} : ${data.france[i]} obs.`}</title>
              </rect>
              {totalAlps > 0 && (
                <rect
                  x={xBase + colW * 0.52}
                  y={padT + innerH - alpsH}
                  width={barW}
                  height={alpsH}
                  rx="3"
                  className="fill-glacier/90 dark:fill-sky-400/90"
                >
                  <title>{`Alpes — ${label} : ${data.alps[i]} obs.`}</title>
                </rect>
              )}
              <text
                x={xBase + colW / 2}
                y={H - 8}
                textAnchor="middle"
                className="fill-ink-muted text-[10px] font-medium dark:fill-night-muted"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Backpack,
  Compass,
  GraduationCap,
  MapPin,
  Mountain,
  ShieldCheck,
} from 'lucide-react';
import type { AltitudeBeltId, Bird, TaxonomyData } from '../types/bird';
import { PARK_REGULATIONS } from '../data/parkBadgesAndLaw';
import { useUserStore } from '../hooks/useUserStore';
import { BirdCard } from './BirdCard';
import { HikeBriefingView } from './HikeBriefingView';

interface AlpineTransectViewProps {
  birds: Bird[];
  byId: Map<string, Bird>;
  taxonomy: TaxonomyData;
  initialSubTab?: 'transect' | 'briefing';
  onClearInitialSubTab?: () => void;
  onStartBeltQuiz: (beltId: AltitudeBeltId) => void;
  onStartCustomQuiz: (ids: string[], label: string) => void;
  onFilterAtlasByBelt: (beltId: AltitudeBeltId) => void;
}

export const AlpineTransectView: React.FC<AlpineTransectViewProps> = ({
  birds,
  byId,
  taxonomy,
  initialSubTab,
  onClearInitialSubTab,
  onStartBeltQuiz,
  onStartCustomQuiz,
  onFilterAtlasByBelt,
}) => {
  const { openBirdDetail } = useUserStore();
  const [subTab, setSubTab] = useState<'transect' | 'briefing'>(initialSubTab || 'transect');
  const [activeBeltId, setActiveBeltId] = useState<AltitudeBeltId>('subalpin');
  const [classFilter, setClassFilter] = useState<'all' | 'oiseau' | 'mammifere' | 'herpeto' | 'poispap'>('all');
  const [panelTab, setPanelTab] = useState<'fauna' | 'flora'>('fauna');

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      onClearInitialSubTab?.();
    }
  }, [initialSubTab, onClearInitialSubTab]);

  const activeBelt = useMemo(
    () => taxonomy.alpineBelts.find((b) => b.id === activeBeltId) || taxonomy.alpineBelts[2],
    [taxonomy.alpineBelts, activeBeltId]
  );

  const matchClass = (b: Bird) => {
    if (classFilter === 'all') return true;
    if (classFilter === 'herpeto') return b.animalClass === 'reptile' || b.animalClass === 'amphibien';
    if (classFilter === 'poispap') return b.animalClass === 'poisson' || b.animalClass === 'papillon';
    return b.animalClass === classFilter;
  };

  const activeFlora = taxonomy.alpineFloraByBelt?.[activeBelt.id] || [];

  const beltBirds = useMemo(() => {
    const list = birds.filter(
      (b) => b.inAlps && b.altitudeBelts.includes(activeBelt.id) && matchClass(b)
    );
    return list.sort((a, b) => {
      const score = (x: Bird) =>
        (x.alpineTier === 'specialiste' ? 40 : x.alpineTier === 'montagnard' ? 20 : 0) +
        (x.isCurated ? 10 : 0);
      return score(b) - score(a) || b.obsAlps - a.obsAlps;
    });
  }, [birds, activeBelt.id, classFilter]);

  const emblematicBirds = useMemo(
    () =>
      activeBelt.emblematicIds
        .map((id) => byId.get(id))
        .filter((b): b is Bird => Boolean(b))
        .filter((b) => matchClass(b)),
    [activeBelt.emblematicIds, byId, classFilter]
  );

  const beltContextIds = useMemo(() => beltBirds.map((b) => b.id), [beltBirds]);

  // Bandes verticales du SVG (du haut = nival au bas = collinéen)
  const bands: { id: AltitudeBeltId; y: number; h: number; label: string; alt: string; fill: string }[] = [
    { id: 'nival', y: 0, h: 72, label: 'Nival', alt: '> 2 800 m', fill: '#5B84A6' },
    { id: 'alpin', y: 72, h: 74, label: 'Alpin', alt: '2 200 – 2 800 m', fill: '#4A7C6F' },
    { id: 'subalpin', y: 146, h: 76, label: 'Subalpin', alt: '1 600 – 2 200 m', fill: '#2E6B56' },
    { id: 'montagnard', y: 222, h: 76, label: 'Montagnard', alt: '800 – 1 600 m', fill: '#1F5C4A' },
    { id: 'collineen', y: 298, h: 72, label: 'Collinéen & Vallées', alt: '< 800 m', fill: '#6F8D51' },
  ];

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <header className="border-b border-stone pb-5 dark:border-night-border">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-glacier dark:text-sky-400">
          Alpes françaises · Départements 74, 73, 38, 05, 04, 06
        </div>
        <div className="mt-1 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl dark:text-night-ink">
              Transect altitudinal des Alpes
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted dark:text-night-muted">
              Sélectionnez un étage pour consulter la végétation indicatrice, la quiétude hivernale
              et les espèces recensées (oiseaux, mammifères, reptiles, amphibiens, poissons et papillons).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-stone bg-card p-0.5 dark:border-night-border dark:bg-night-card">
              <button
                type="button"
                onClick={() => setSubTab('transect')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  subTab === 'transect'
                    ? 'bg-ink text-parchment dark:bg-night-ink dark:text-night-bg'
                    : 'text-ink-muted hover:text-ink dark:text-night-muted'
                }`}
              >
                <Mountain className="h-3.5 w-3.5" />
                Transect &amp; Massifs
              </button>
              <button
                type="button"
                onClick={() => setSubTab('briefing')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  subTab === 'briefing'
                    ? 'bg-pine text-white dark:bg-emerald-700'
                    : 'text-ink-muted hover:text-ink dark:text-night-muted'
                }`}
              >
                <Backpack className="h-3.5 w-3.5" />
                Briefing Rando Alpes
              </button>
            </div>
            {subTab === 'transect' && (
              <button
                type="button"
                onClick={() => onStartBeltQuiz(activeBelt.id)}
                className="inline-flex items-center gap-2 rounded-lg bg-glacier px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
              >
                <GraduationCap className="h-4 w-4" />
                Quiz étage {activeBelt.name.replace('Étage ', '')}
              </button>
            )}
          </div>
        </div>
      </header>

      {subTab === 'briefing' ? (
        <HikeBriefingView
          birds={birds}
          taxonomy={taxonomy}
          onStartCustomQuiz={onStartCustomQuiz}
        />
      ) : (
        <>
      <section className="rounded-xl border border-stone bg-card p-4 sm:p-6 dark:border-night-border dark:bg-night-card">
        {/* Interactive SVG Transect */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-stone bg-[#eaf2f8] dark:border-night-border dark:bg-[#13202a]">
              <svg viewBox="0 0 800 370" className="h-auto w-full select-none" role="img" aria-label="Coupe interactive des étages altitudinaux des Alpes">
                <defs>
                  <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9ec2de" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#eef5f8" stopOpacity="0.1" />
                  </linearGradient>
                  <clipPath id="mountainClip">
                    <path d="M0,370 L0,318 L95,295 L190,235 L270,210 L355,142 L430,82 L505,18 L555,58 L615,35 L685,120 L745,215 L800,250 L800,370 Z" />
                  </clipPath>
                </defs>

                {/* Sky */}
                <rect width="800" height="370" fill="url(#skyGrad)" />

                {/* Interactive belt strips behind & inside mountain */}
                {bands.map((b) => {
                  const isActive = activeBeltId === b.id;
                  return (
                    <g
                      key={b.id}
                      className="cursor-pointer transition-opacity"
                      onClick={() => setActiveBeltId(b.id)}
                    >
                      <rect
                        x="0"
                        y={b.y}
                        width="800"
                        height={b.h}
                        fill={b.fill}
                        opacity={isActive ? 0.22 : 0.06}
                      />
                      <line
                        x1="0"
                        y1={b.y + b.h}
                        x2="800"
                        y2={b.y + b.h}
                        stroke={b.fill}
                        strokeDasharray="4 4"
                        strokeOpacity={isActive ? 0.85 : 0.35}
                        strokeWidth={isActive ? 2 : 1}
                      />
                    </g>
                  );
                })}

                {/* Mountain silhouette clipped by bands */}
                <g clipPath="url(#mountainClip)">
                  {bands.map((b) => {
                    const isActive = activeBeltId === b.id;
                    return (
                      <rect
                        key={`m-${b.id}`}
                        x="0"
                        y={b.y}
                        width="800"
                        height={b.h}
                        fill={b.fill}
                        opacity={isActive ? 1 : 0.72}
                        className="cursor-pointer transition-all duration-200"
                        onClick={() => setActiveBeltId(b.id)}
                      />
                    );
                  })}
                  {/* Snow cap */}
                  <path
                    d="M445,70 L505,18 L555,58 L615,35 L645,72 L595,62 L555,82 L505,54 L468,78 Z"
                    fill="#ffffff"
                    opacity="0.88"
                    className="pointer-events-none"
                  />
                  {/* Subtle ridge shadow */}
                  <path
                    d="M505,18 L525,110 L565,200 L535,300 L590,370 L800,370 L800,250 L615,35 Z"
                    fill="#0d1c18"
                    opacity="0.16"
                    className="pointer-events-none"
                  />
                  {/* Symbolic conifers at subalpin/montagnard */}
                  {[265, 290, 315, 340, 375, 405, 435, 470, 560, 595, 635].map((x, i) => (
                    <polygon
                      key={x}
                      points={`${x},${220 - (i % 3) * 14} ${x - 8},${245 - (i % 3) * 14} ${x + 8},${245 - (i % 3) * 14}`}
                      fill="#133329"
                      opacity="0.45"
                      className="pointer-events-none"
                    />
                  ))}
                  {/* Valley lake */}
                  <ellipse cx="115" cy="346" rx="75" ry="12" fill="#2b5b84" opacity="0.65" className="pointer-events-none" />
                </g>

                {/* Mountain outline */}
                <path
                  d="M0,318 L95,295 L190,235 L270,210 L355,142 L430,82 L505,18 L555,58 L615,35 L685,120 L745,215 L800,250"
                  fill="none"
                  stroke="#1b2823"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                  className="pointer-events-none"
                />

                {/* Left interactive labels */}
                {bands.map((b) => {
                  const isActive = activeBeltId === b.id;
                  return (
                    <g
                      key={`lbl-${b.id}`}
                      onClick={() => setActiveBeltId(b.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x="14"
                        y={b.y + 16}
                        width="174"
                        height="40"
                        rx="10"
                        fill={isActive ? b.fill : 'rgba(255,255,255,0.92)'}
                        stroke={b.fill}
                        strokeWidth={isActive ? 2 : 1}
                      />
                      <text
                        x="26"
                        y={b.y + 33}
                        fontSize="13"
                        fontWeight="700"
                        fill={isActive ? '#ffffff' : '#1b2823'}
                      >
                        {b.label}
                      </text>
                      <text
                        x="26"
                        y={b.y + 48}
                        fontSize="10.5"
                        fontWeight="500"
                        fill={isActive ? 'rgba(255,255,255,0.9)' : '#52615b'}
                      >
                        {b.alt}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Active belt info panel */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-4 rounded-2xl border border-stone bg-parchment/70 p-5 dark:border-night-border dark:bg-night-elevated">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className="inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-white"
                    style={{ backgroundColor: activeBelt.color }}
                  >
                    {activeBelt.rangeLabel}
                  </span>
                  <h2 className="mt-1.5 font-display text-2xl font-semibold text-ink dark:text-night-ink">
                    {activeBelt.name}
                  </h2>
                </div>
                <div className="text-right">
                  <div className="font-mono text-2xl font-semibold text-ink dark:text-night-ink">
                    {beltBirds.length}
                  </div>
                  <div className="text-[10px] text-ink-muted dark:text-night-muted">espèces alpines</div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                <div>
                  <strong className="text-ink dark:text-white">Milieux &amp; flore :</strong>{' '}
                  {activeBelt.vegetation}
                </div>
                <div>
                  <strong className="text-ink dark:text-white">Climat :</strong> {activeBelt.climate}
                </div>
                <div>
                  <strong className="text-ink dark:text-white">Saisonnalité :</strong>{' '}
                  {activeBelt.seasonality}
                </div>
                <div className="rounded-xl bg-pine-soft/80 p-3 text-pine dark:bg-emerald-950/50 dark:text-emerald-200">
                  <strong className="inline-flex items-center gap-1">
                    <Compass className="h-3.5 w-3.5" /> Conseil terrain :
                  </strong>{' '}
                  {activeBelt.observationTip}
                </div>
                <div className="rounded-xl border border-amber-200 bg-ochre-soft/80 p-3 text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
                  <strong className="inline-flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" /> Quiétude &amp; éthique :
                  </strong>{' '}
                  {activeBelt.quietnessWarning}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onFilterAtlasByBelt(activeBelt.id)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-pine bg-card py-2.5 text-sm font-semibold text-pine transition-colors hover:bg-pine hover:text-white dark:border-emerald-700 dark:bg-night-card dark:text-emerald-300 dark:hover:bg-emerald-700 dark:hover:text-white"
            >
              Ouvrir les {beltBirds.length} espèces dans l’Atlas filtré
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Emblematic species & Indicator flora of selected belt */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPanelTab('fauna')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm ${
                panelTab === 'fauna'
                  ? 'bg-pine text-white dark:bg-emerald-700'
                  : 'border border-stone bg-card text-ink dark:border-night-border dark:bg-night-card dark:text-night-ink'
              }`}
            >
              <Compass className="h-4 w-4" />
              Faune emblématique ({emblematicBirds.length})
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('flora')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm ${
                panelTab === 'flora'
                  ? 'bg-pine text-white dark:bg-emerald-700'
                  : 'border border-stone bg-card text-ink dark:border-night-border dark:bg-night-card dark:text-night-ink'
              }`}
            >
              Flore indicatrice ({activeFlora.length})
            </button>
          </div>
          {panelTab === 'fauna' && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all' as const, label: 'Toute la faune' },
                { id: 'oiseau' as const, label: 'Oiseaux' },
                { id: 'mammifere' as const, label: 'Mammifères' },
                { id: 'herpeto' as const, label: 'Reptiles & Amph.' },
                { id: 'poispap' as const, label: 'Poissons & Pap.' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setClassFilter(opt.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    classFilter === opt.id
                      ? 'border-glacier bg-glacier text-white'
                      : 'border-stone bg-card text-ink-muted hover:text-ink dark:border-night-border dark:bg-night-card dark:text-night-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {panelTab === 'flora' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeFlora.map((fl) => (
              <div
                key={fl.name}
                className="flex flex-col justify-between rounded-2xl border border-stone bg-card p-5 shadow-xs dark:border-night-border dark:bg-night-card"
              >
                <div>
                  <span className="rounded-full bg-pine-soft px-2.5 py-0.5 font-mono text-[10px] font-semibold text-pine dark:bg-emerald-950/60 dark:text-emerald-300">
                    {fl.altitude}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-semibold text-ink dark:text-night-ink">
                    {fl.name}
                  </h3>
                  <p className="text-xs italic text-ink-muted dark:text-night-muted">
                    {fl.scientificName}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                    {fl.description}
                  </p>
                </div>
                <div className="mt-3 rounded-xl bg-ochre-soft/75 p-3 text-xs text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
                  <strong>Lien faune :</strong> {fl.faunaLink}
                </div>
              </div>
            ))}
          </div>
        ) : emblematicBirds.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {emblematicBirds.map((bird) => (
              <BirdCard
                key={bird.id}
                bird={bird}
                onOpen={(b) => openBirdDetail(b.id, beltContextIds)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-deep p-8 text-center text-sm text-ink-muted dark:border-night-border">
            Aucune espèce emblématique de ce groupe à cet étage — cliquez sur « Ouvrir dans l’Atlas » pour voir toute la liste.
          </div>
        )}
      </section>

      {/* Alpine massifs */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
            Grands massifs &amp; parcs ornithologiques des Alpes
          </h2>
          <p className="text-sm text-ink-muted dark:text-night-muted">
            Où observer les oiseaux alpins les plus mythiques de France et à quelle saison ?
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {taxonomy.alpineMassifs.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between rounded-2xl border border-stone bg-card p-5 shadow-xs dark:border-night-border dark:bg-night-card"
            >
              <div>
                <div className="mb-2 flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-glacier-soft px-2.5 py-0.5 text-[10px] font-semibold text-glacier dark:bg-sky-950/60 dark:text-sky-200">
                    <MapPin className="h-3 w-3" />
                    {m.departments}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-ink-muted dark:text-night-muted">
                    {m.altitude}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-ink dark:text-night-ink">
                  {m.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                  {m.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {m.highlights.map((name) => {
                    const found = birds.find((b) => b.frenchName === name);
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => found && openBirdDetail(found.id)}
                        className="rounded-lg bg-pine-soft px-2 py-1 text-[11px] font-medium text-pine transition-colors hover:bg-pine hover:text-white dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-700"
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
                {PARK_REGULATIONS[m.id] && (
                  <div className="mt-3 rounded-lg border border-stone/70 bg-parchment/60 p-2.5 text-[11px] leading-snug text-ink-muted dark:border-night-border dark:bg-night-elevated/60 dark:text-night-muted">
                    <div className="font-semibold text-ink dark:text-night-ink">
                      {PARK_REGULATIONS[m.id].status}
                    </div>
                    <div className="mt-0.5">
                      Chiens : {PARK_REGULATIONS[m.id].dogs}
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-4 border-t border-stone/70 pt-2.5 text-[11px] text-ink-muted dark:border-night-border dark:text-night-muted">
                <strong className="text-ink dark:text-night-ink">Meilleure période :</strong>{' '}
                {m.bestSeason}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ethics card */}
      <section className="rounded-xl border border-pine/25 bg-pine-soft/50 p-6 dark:border-emerald-800/40 dark:bg-emerald-950/25">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-pine dark:text-emerald-400" />
          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-semibold text-pine dark:text-emerald-300">
              Code éthique en montagne
            </h3>
            <ul className="grid grid-cols-1 gap-1.5 text-xs leading-relaxed text-ink sm:grid-cols-2 dark:text-night-ink">
              <li>• Ne jamais diffuser la position précise d’un nid sensible (Aigle, Gypaète, Grand-duc, Tétras).</li>
              <li>• En hiver, contournez impérativement les zones d’hivernage balisées pour la faune sauvage.</li>
              <li>• Respectez les interdictions chiens/drones en cœur de Parc national et réserves naturelles.</li>
              <li>• Ne nourrissez jamais les Chocards ni les Niverolles avec des aliments salés ou industriels.</li>
              <li>• Limitez la repasse (diffusion de chants audio) qui épuise et stresse les oiseaux nicheurs.</li>
              <li>• Observez à bonne distance aux jumelles plutôt que de poursuivre un individu farouche.</li>
            </ul>
          </div>
        </div>
      </section>
        </>
      )}
    </div>
  );
};

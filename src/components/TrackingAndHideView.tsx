import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Footprints,
  Leaf,
  Route,
  Wind,
} from 'lucide-react';
import type { Bird } from '../types/bird';
import {
  AFFUT_SCHEDULE,
  ALERT_SIGNALS,
  ANATOMICAL_TRACKS,
  FIELD_SIGNS_CATALOG,
  HABITAT_STRATEGIES,
  HIDE_PRINCIPLES,
  PASSAGE_FEATURES,
  SPRUCE_CONES_DATA,
  type SignCategory,
  type SpruceConeItem,
} from '../data/trackingData';
import { useUserStore } from '../hooks/useUserStore';
import { TracksGuide } from './TracksGuide';

interface TrackingAndHideViewProps {
  birds: Bird[];
  byId: Map<string, Bird>;
}

type TrackingTab = 'affut' | 'passages' | 'empreintes' | 'indices';

const ThermalWindDiagram: React.FC<{ period: 'matin' | 'soir' }> = ({ period }) => {
  const isMorning = period === 'matin';

  return (
    <svg
      viewBox="0 0 760 270"
      className="h-auto w-full rounded-lg border border-stone bg-[#efeae0] dark:border-night-border dark:bg-[#141e1a]"
      role="img"
      aria-label={
        isMorning
          ? 'Schéma des brises thermiques montantes le matin'
          : 'Schéma des brises thermiques descendantes le soir'
      }
    >
      <defs>
        <marker
          id="windArrowGood"
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="3"
          orient="auto"
        >
          <path d="M0,0 L0,6 L6,3 Z" fill="#1f5c4a" />
        </marker>
        <marker
          id="windArrowScent"
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="3"
          orient="auto"
        >
          <path d="M0,0 L0,6 L6,3 Z" fill="#8c3b32" />
        </marker>
      </defs>

      {/* Sky subtle horizon */}
      <rect x="0" y="0" width="760" height="270" fill="none" />

      {/* Sun / dusk indicator */}
      <circle
        cx={isMorning ? 620 : 120}
        cy={isMorning ? 48 : 88}
        r={isMorning ? 20 : 17}
        fill={isMorning ? '#c97a1b' : '#8a5422'}
        opacity={isMorning ? 0.85 : 0.65}
      />
      <text
        x={isMorning ? 620 : 120}
        y={isMorning ? 84 : 122}
        textAnchor="middle"
        fontSize="11"
        fill="currentColor"
        className="fill-ink-muted dark:fill-night-muted"
      >
        {isMorning ? 'Soleil réchauffe la pente' : 'Versant refroidi au crépuscule'}
      </text>

      {/* Mountain slope profile */}
      <path
        d="M0,270 L0,232 L130,225 L260,188 L420,126 L560,82 L680,108 L760,92 L760,270 Z"
        fill="#d8d1c2"
        className="dark:fill-[#223029]"
        stroke="#8d8473"
        strokeWidth="1.2"
      />
      <path
        d="M420,126 L560,82 L630,97 L530,138 Z"
        fill="#e5dfd2"
        className="dark:fill-[#2a3b33]"
        opacity="0.7"
      />

      {/* Forest silhouettes in valley */}
      {[100, 118, 138, 182, 200, 218].map((x, i) => {
        const y = i < 3 ? 226 : 206;
        return (
          <path
            key={x}
            d={`M${x},${y} L${x + 6},${y - 20} L${x + 12},${y} Z`}
            fill="#4d6759"
            opacity="0.75"
          />
        );
      })}

      {/* Animal position (Chamois/Cerf at mid-slope) */}
      <g transform="translate(420, 112)">
        <circle cx="0" cy="0" r="10" fill="#1b2823" className="dark:fill-night-ink" />
        <text x="0" y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#f7f5f0" className="dark:fill-night-bg">
          F
        </text>
        <text
          x="0"
          y="-18"
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          className="fill-ink dark:fill-night-ink"
        >
          Faune (Chamois / Cerf)
        </text>
      </g>

      {/* Thermal wind arrows */}
      {isMorning ? (
        <>
          {/* Rising upslope breeze (anabatic) */}
          <path
            d="M170,192 Q280,152 385,112"
            fill="none"
            stroke="#1f5c4a"
            strokeWidth="2.4"
            markerEnd="url(#windArrowGood)"
          />
          <path
            d="M450,94 Q505,74 555,58"
            fill="none"
            stroke="#1f5c4a"
            strokeWidth="2.2"
            strokeDasharray="6 4"
            markerEnd="url(#windArrowGood)"
          />
          <text x="242" y="138" fontSize="11" fontWeight="600" fill="#1f5c4a">
            Brise montante (anabatique)
          </text>

          {/* GOOD observer position (upslope above animal) */}
          <g transform="translate(550, 74)">
            <circle cx="0" cy="0" r="9" fill="#1f5c4a" />
            <text x="0" y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">
              ✓
            </text>
            <text x="0" y="-16" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1f5c4a">
              Poste idéal (amont)
            </text>
          </g>

          {/* BAD observer position (downslope - scent rises to animal) */}
          <g transform="translate(275, 180)">
            <circle cx="0" cy="0" r="9" fill="#8c3b32" />
            <text x="0" y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">
              ✕
            </text>
            <text x="0" y="24" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#8c3b32">
              À éviter : odeur portée vers l’animal
            </text>
          </g>

          {/* Scent cone from bad position */}
          <path
            d="M284,175 L408,118 L398,104 Z"
            fill="#8c3b32"
            opacity="0.16"
          />
          <path
            d="M284,175 Q340,148 398,120"
            fill="none"
            stroke="#8c3b32"
            strokeWidth="1.5"
            strokeDasharray="3 3"
            markerEnd="url(#windArrowScent)"
          />
        </>
      ) : (
        <>
          {/* Falling downslope breeze (catabatic) */}
          <path
            d="M555,62 Q488,88 438,106"
            fill="none"
            stroke="#1f5c4a"
            strokeWidth="2.4"
            markerEnd="url(#windArrowGood)"
          />
          <path
            d="M398,120 Q305,156 205,194"
            fill="none"
            stroke="#1f5c4a"
            strokeWidth="2.2"
            strokeDasharray="6 4"
            markerEnd="url(#windArrowGood)"
          />
          <text x="208" y="148" fontSize="11" fontWeight="600" fill="#1f5c4a">
            Brise descendante froide (catabatique)
          </text>

          {/* GOOD observer position (downslope below animal) */}
          <g transform="translate(260, 185)">
            <circle cx="0" cy="0" r="9" fill="#1f5c4a" />
            <text x="0" y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">
              ✓
            </text>
            <text x="0" y="24" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1f5c4a">
              Poste idéal (aval du vent)
            </text>
          </g>

          {/* BAD observer position (upslope - scent falls on animal) */}
          <g transform="translate(555, 72)">
            <circle cx="0" cy="0" r="9" fill="#8c3b32" />
            <text x="0" y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">
              ✕
            </text>
            <text x="0" y="-16" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#8c3b32">
              À éviter : odeur rabattue sur l’animal
            </text>
          </g>

          {/* Scent cone from bad position */}
          <path
            d="M546,75 L430,112 L440,126 Z"
            fill="#8c3b32"
            opacity="0.16"
          />
          <path
            d="M546,75 Q495,92 438,111"
            fill="none"
            stroke="#8c3b32"
            strokeWidth="1.5"
            strokeDasharray="3 3"
            markerEnd="url(#windArrowScent)"
          />
        </>
      )}

      {/* Legend */}
      <g transform="translate(18, 22)">
        <line x1="0" y1="0" x2="22" y2="0" stroke="#1f5c4a" strokeWidth="2.4" />
        <text x="28" y="4" fontSize="10.5" className="fill-ink dark:fill-night-ink">
          Sens du vent &amp; approche favorable
        </text>
        <line x1="0" y1="18" x2="22" y2="18" stroke="#8c3b32" strokeWidth="2" strokeDasharray="3 3" />
        <text x="28" y="22" fontSize="10.5" className="fill-ink dark:fill-night-ink">
          Cône d’odeur (détection par la faune)
        </text>
      </g>
    </svg>
  );
};

const SpruceConeSvg: React.FC<{ id: SpruceConeItem['id'] }> = ({ id }) => {
  switch (id) {
    case 'ecureuil':
      return (
        <svg viewBox="0 0 80 110" className="h-24 w-16 text-ink dark:text-night-ink">
          {/* Tige centrale effilochée */}
          <rect x="36" y="18" width="8" height="80" rx="3" fill="#8d6e4c" />
          {/* Lambeaux d'écailles déchiquetées */}
          {[36, 48, 60, 72, 84].map((y, i) => (
            <g key={y}>
              <path d={`M36 ${y} L${24 + (i % 2) * 3} ${y - 6} L36 ${y + 4} Z`} fill="#6b4d32" />
              <path d={`M44 ${y + 3} L${56 - (i % 2) * 2} ${y - 3} L44 ${y + 8} Z`} fill="#6b4d32" />
            </g>
          ))}
          {/* Toupet intact au sommet */}
          <path d="M40 12 C28 18, 25 32, 32 34 L48 34 C55 32, 52 18, 40 12 Z" fill="#523a24" />
        </svg>
      );
    case 'mulot':
      return (
        <svg viewBox="0 0 80 110" className="h-24 w-16 text-ink dark:text-night-ink">
          {/* Tige centrale très lisse et rasée */}
          <rect x="35" y="20" width="10" height="78" rx="4" fill="#9c7e5b" />
          <line x1="35" y1="36" x2="45" y2="36" stroke="#6b4d32" strokeWidth="1" opacity="0.5" />
          <line x1="35" y1="50" x2="45" y2="50" stroke="#6b4d32" strokeWidth="1" opacity="0.5" />
          <line x1="35" y1="64" x2="45" y2="64" stroke="#6b4d32" strokeWidth="1" opacity="0.5" />
          <line x1="35" y1="78" x2="45" y2="78" stroke="#6b4d32" strokeWidth="1" opacity="0.5" />
          <path d="M40 14 C31 19, 29 28, 34 30 L46 30 C51 28, 49 19, 40 14 Z" fill="#523a24" />
        </svg>
      );
    case 'bec_croise':
      return (
        <svg viewBox="0 0 80 110" className="h-24 w-16 text-ink dark:text-night-ink">
          {/* Cône entier avec écailles fendues et ébouriffées */}
          <ellipse cx="40" cy="56" rx="19" ry="38" fill="#5b3f28" />
          {[32, 46, 60, 74].map((y) => (
            <g key={y} stroke="#f7f5f0" strokeWidth="1.3" opacity="0.7">
              <path d={`M23 ${y} L34 ${y - 6} L37 ${y + 3}`} fill="none" />
              <path d={`M57 ${y} L46 ${y - 6} L43 ${y + 3}`} fill="none" />
              <line x1="40" y1={y - 5} x2="40" y2={y + 7} stroke="#d9c9b4" strokeWidth="1.5" />
            </g>
          ))}
        </svg>
      );
    case 'pic_epeiche':
      return (
        <svg viewBox="0 0 80 110" className="h-24 w-16 text-ink dark:text-night-ink">
          {/* Fissure d'écorce (« forge ») */}
          <path d="M18 10 L18 102 L30 102 L33 58 L26 10 Z" fill="#463d34" />
          <path d="M62 10 L62 102 L50 102 L47 58 L54 10 Z" fill="#463d34" />
          {/* Cône coincé et martelé */}
          <path d="M40 20 L28 42 L31 82 L40 90 L49 82 L52 42 Z" fill="#7c5636" />
          <path d="M30 48 L22 44 M50 52 L58 46 M31 66 L23 64 M49 70 L57 66" stroke="#8a6240" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
};

export const TrackingAndHideView: React.FC<TrackingAndHideViewProps> = ({ birds, byId }) => {
  const { openBirdDetail } = useUserStore();
  const [tab, setTab] = useState<TrackingTab>('affut');
  const [windPeriod, setWindPeriod] = useState<'matin' | 'soir'>('matin');
  const [signFilter, setSignFilter] = useState<'all' | SignCategory>('all');

  const filteredSigns = useMemo(
    () =>
      signFilter === 'all'
        ? FIELD_SIGNS_CATALOG
        : FIELD_SIGNS_CATALOG.filter((s) => s.category === signFilter),
    [signFilter]
  );

  const tabs: {
    id: TrackingTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'affut', label: 'Affût & Approche', icon: Wind },
    { id: 'passages', label: 'Passages & Coulées', icon: Route },
    { id: 'empreintes', label: `Empreintes (${ANATOMICAL_TRACKS.length})`, icon: Footprints },
    { id: 'indices', label: 'Indices de présence', icon: Leaf },
  ];

  return (
    <div className="space-y-6">
      {/* Editorial header */}
      <header className="border-b border-stone pb-5 dark:border-night-border">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-pine dark:text-emerald-400">
          École de terrain
        </div>
        <div className="mt-1 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl dark:text-night-ink">
              Pistage, affût &amp; lecture des indices
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted dark:text-night-muted">
              Comprendre le vent et les horaires d’activité, repérer les coulées de passage,
              identifier {ANATOMICAL_TRACKS.length} empreintes à l’échelle et lire les traces d’alimentation.
            </p>
          </div>
          <nav className="flex flex-wrap gap-1.5" aria-label="Sections Pistage et Affût">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors sm:text-sm ${
                    active
                      ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                      : 'border-stone bg-card text-ink-muted hover:border-stone-deep hover:text-ink dark:border-night-border dark:bg-night-card dark:text-night-muted'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* 1. AFFÛT & APPROCHE */}
      {tab === 'affut' && (
        <div className="space-y-8">
          {/* Wind diagram */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                  Le vent en montagne : brises thermiques &amp; cône d’odeur
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted dark:text-night-muted">
                  En versant dégagé, le sens du vent s’inverse entre le matin et le soir. Un mauvais
                  placement fait fuir les ongulés avant même de les apercevoir.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-stone bg-card p-1 dark:border-night-border dark:bg-night-card">
                <button
                  type="button"
                  onClick={() => setWindPeriod('matin')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    windPeriod === 'matin'
                      ? 'bg-pine text-white dark:bg-emerald-700'
                      : 'text-ink-muted hover:text-ink dark:text-night-muted'
                  }`}
                >
                  Matin (brise montante)
                </button>
                <button
                  type="button"
                  onClick={() => setWindPeriod('soir')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    windPeriod === 'soir'
                      ? 'bg-glacier text-white'
                      : 'text-ink-muted hover:text-ink dark:text-night-muted'
                  }`}
                >
                  Soir (brise descendante)
                </button>
              </div>
            </div>

            <ThermalWindDiagram period={windPeriod} />

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-lg border border-stone bg-card p-3.5 dark:border-night-border dark:bg-night-card">
                <div className="font-semibold text-pine dark:text-emerald-400">
                  Matin (9 h – 16 h) — Air montant
                </div>
                <p className="mt-1 leading-relaxed text-ink-muted dark:text-night-muted">
                  Le soleil réchauffe la vallée et les pentes : l’air chaud s’élève le long du
                  versant. Abordez les secteurs fréquentés par le <strong>haut</strong> ou latéralement.
                </p>
              </div>
              <div className="rounded-lg border border-stone bg-card p-3.5 dark:border-night-border dark:bg-night-card">
                <div className="font-semibold text-glacier dark:text-sky-400">
                  Soir &amp; pré-aube — Air descendant
                </div>
                <p className="mt-1 leading-relaxed text-ink-muted dark:text-night-muted">
                  Le versant refroidit plus vite que la vallée : l’air froid retombe vers le fond.
                  Postez-vous en <strong>aval</strong> de la lisière ou du gagnage attendu.
                </p>
              </div>
            </div>
          </section>

          {/* 24h Activity clock */}
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                Horloge d’activité sur 24 heures
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted dark:text-night-muted">
                Repères indicatifs en période estivale ; en hiver, les phases de nourrissage se
                concentrent davantage vers la mi-journée.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
              {AFFUT_SCHEDULE.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-col rounded-xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card"
                >
                  <div
                    className="h-1 w-10 rounded-full"
                    style={{ backgroundColor: slot.color }}
                  />
                  <div className="mt-2.5 font-mono text-[11px] font-medium text-ink-muted dark:text-night-muted">
                    {slot.range}
                  </div>
                  <h3 className="mt-0.5 font-display text-base font-semibold text-ink dark:text-night-ink">
                    {slot.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                    {slot.activity}
                  </p>
                  <p className="mt-2 flex-1 text-[11px] leading-relaxed text-ink-muted dark:text-night-muted">
                    <strong className="font-medium text-ink dark:text-night-ink">Stratégie :</strong>{' '}
                    {slot.strategy}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1 border-t border-stone/70 pt-2.5 dark:border-night-border">
                    {slot.species.map((sp) => {
                      const exists = byId.has(sp.id);
                      return exists ? (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => openBirdDetail(sp.id)}
                          className="rounded border border-stone bg-parchment px-1.5 py-0.5 text-[10px] font-medium text-ink transition-colors hover:border-pine hover:text-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                        >
                          {sp.name}
                        </button>
                      ) : (
                        <span
                          key={sp.id}
                          className="rounded border border-stone bg-parchment px-1.5 py-0.5 text-[10px] text-ink-muted"
                        >
                          {sp.name}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Principles & Alert signals */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                Principes d’affût &amp; d’approche silencieuse
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {HIDE_PRINCIPLES.map((p) => (
                  <div
                    key={p.title}
                    className="rounded-xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card"
                  >
                    <h3 className="font-display text-base font-semibold text-ink dark:text-night-ink">
                      {p.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                      {p.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 lg:col-span-5">
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                Signaux d’alerte &amp; éthique
              </h2>
              <div className="divide-y divide-stone/80 rounded-xl border border-stone bg-card dark:divide-night-border dark:border-night-border dark:bg-night-card">
                {ALERT_SIGNALS.map((a) => (
                  <div key={a.species} className="p-4 text-xs">
                    <div className="font-semibold text-ink dark:text-night-ink">{a.species}</div>
                    <p className="mt-0.5 text-ink/90 dark:text-night-ink/90">{a.signal}</p>
                    <p className="mt-1 text-pine dark:text-emerald-400">{a.action}</p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-ink-muted dark:text-night-muted">
                En hiver alpin, chaque fuite coûte de précieuses réserves caloriques aux gallinacés
                (Tétras lyre, Lagopède) et aux ongulés. Respectez strictement les zones de quiétude balisées.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* 2. PASSAGES & COULÉES */}
      {tab === 'passages' && (
        <div className="space-y-8">
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                Lire les passages dans le paysage
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted dark:text-night-muted">
                Les animaux sauvages n’errent pas au hasard : ils optimisent leurs déplacements selon
                le relief, le couvert et les ressources.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {PASSAGE_FEATURES.map((f, idx) => (
                <article
                  key={f.id}
                  className="flex flex-col rounded-xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card"
                >
                  <div className="font-mono text-[11px] font-medium text-pine dark:text-emerald-400">
                    0{idx + 1}
                  </div>
                  <h3 className="mt-1 font-display text-lg font-semibold text-ink dark:text-night-ink">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                    <strong className="font-medium">À repérer :</strong> {f.clue}
                  </p>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                    {f.howToRead}
                  </p>
                  <div className="mt-3 border-t border-stone/70 pt-2.5 text-[11px] text-ink-muted dark:border-night-border dark:text-night-muted">
                    <strong className="font-medium text-ink dark:text-night-ink">Espèces :</strong>{' '}
                    {f.target}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-pine dark:text-emerald-400" />
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                Choisir son poste selon le milieu
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {HABITAT_STRATEGIES.map((hs) => (
                <div
                  key={hs.habitat}
                  className="rounded-xl border border-stone bg-card p-5 text-xs leading-relaxed dark:border-night-border dark:bg-night-card"
                >
                  <h3 className="font-display text-lg font-semibold text-ink dark:text-night-ink">
                    {hs.habitat}
                  </h3>
                  <div className="mt-3 space-y-2 text-ink-muted dark:text-night-muted">
                    <p>
                      <strong className="font-medium text-ink dark:text-night-ink">Où :</strong>{' '}
                      {hs.where}
                    </p>
                    <p>
                      <strong className="font-medium text-ink dark:text-night-ink">Quand :</strong>{' '}
                      {hs.bestTiming}
                    </p>
                    <p className="border-t border-stone/70 pt-2 text-pine dark:border-night-border dark:text-emerald-400">
                      {hs.tip}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 3. EMPREINTES */}
      {tab === 'empreintes' && <TracksGuide birds={birds} />}

      {/* 4. INDICES DE PRÉSENCE */}
      {tab === 'indices' && (
        <div className="space-y-8">
          {/* Spruce cones plate */}
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                Planche comparative : 4 façons de décortiquer un cône d’épicéa
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted dark:text-night-muted">
                Un des exercices les plus fiables en forêt de conifères et en étage subalpin.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SPRUCE_CONES_DATA.map((cone) => {
                const exists = byId.has(cone.speciesId);
                return (
                  <div
                    key={cone.id}
                    className="flex flex-col rounded-xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card"
                  >
                    <div className="mx-auto flex h-28 w-full items-center justify-center rounded-lg border border-stone/70 bg-[#f2efe8] dark:border-night-border dark:bg-night-elevated">
                      <SpruceConeSvg id={cone.id} />
                    </div>
                    <div className="mt-3 text-[11px] font-medium uppercase tracking-wider text-pine dark:text-emerald-400">
                      {cone.species}
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-ink dark:text-night-ink">
                      {cone.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                      {cone.description}
                    </p>
                    <p className="mt-1.5 flex-1 text-[11px] leading-relaxed text-ink-muted dark:text-night-muted">
                      {cone.clue}
                    </p>
                    {exists && (
                      <button
                        type="button"
                        onClick={() => openBirdDetail(cone.speciesId)}
                        className="mt-3 inline-flex items-center gap-1 self-start text-[11px] font-medium text-pine hover:underline dark:text-emerald-400"
                      >
                        Voir la fiche <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Other signs catalog */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-semibold text-ink dark:text-night-ink">
                Autres indices de présence
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all' as const, label: 'Tous' },
                  { id: 'alimentation' as const, label: 'Alimentation' },
                  { id: 'crottes' as const, label: 'Laissées & pelotes' },
                  { id: 'gites' as const, label: 'Terriers & gîtes' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSignFilter(f.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      signFilter === f.id
                        ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                        : 'border-stone bg-card text-ink-muted hover:text-ink dark:border-night-border dark:bg-night-card dark:text-night-muted'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredSigns.map((sign) => {
                const exists = sign.speciesId ? byId.has(sign.speciesId) : false;
                return (
                  <article
                    key={sign.id}
                    className="flex flex-col rounded-xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-medium uppercase tracking-wider text-ink-muted dark:text-night-muted">
                      <span>
                        {sign.category === 'alimentation'
                          ? 'Alimentation'
                          : sign.category === 'crottes'
                          ? 'Laissée / pelote'
                          : 'Terrier / loge'}
                      </span>
                      <span className="font-mono normal-case">{sign.size}</span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-ink dark:text-night-ink">
                      {sign.title}
                    </h3>
                    <div className="text-xs font-medium text-pine dark:text-emerald-400">
                      {sign.species}
                    </div>
                    <p className="mt-2 flex-1 text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                      {sign.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone/70 pt-2.5 text-[11px] text-ink-muted dark:border-night-border dark:text-night-muted">
                      <span className="truncate">{sign.where}</span>
                      {exists && sign.speciesId && (
                        <button
                          type="button"
                          onClick={() => openBirdDetail(sign.speciesId!)}
                          className="shrink-0 font-medium text-pine hover:underline dark:text-emerald-400"
                        >
                          Fiche →
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

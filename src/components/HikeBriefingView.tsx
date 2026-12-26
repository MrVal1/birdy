import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  GraduationCap,
  MapPin,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import type { Bird, TaxonomyData } from '../types/bird';
import { ANIMAL_CLASS_META, MONTH_LABELS_FULL, SEASONAL_HINTS, normalizeText } from '../data/constants';
import { PARK_REGULATIONS } from '../data/parkBadgesAndLaw';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';

interface HikeBriefingViewProps {
  birds: Bird[];
  taxonomy: TaxonomyData;
  onStartCustomQuiz: (ids: string[], label: string) => void;
}

const ALT_PRESETS = [
  { label: 'Vallée & forêt', min: 800, max: 1600 },
  { label: 'Balcon subalpin', min: 1400, max: 2300 },
  { label: 'Haute montagne', min: 1800, max: 3000 },
  { label: 'Grande sortie alpine', min: 1500, max: 2700 },
];

export const HikeBriefingView: React.FC<HikeBriefingViewProps> = ({
  birds,
  taxonomy,
  onStartCustomQuiz,
}) => {
  const { openBirdDetail, addSighting, state } = useUserStore();
  const [massifId, setMassifId] = useState(taxonomy.alpineMassifs[0]?.id || 'vanoise');
  const [altMin, setAltMin] = useState(1500);
  const [altMax, setAltMax] = useState(2700);
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [classMode, setClassMode] = useState<'all' | 'oiseau_mamm' | 'oiseau' | 'mammifere'>('all');
  const [justChecked, setJustChecked] = useState<Record<string, boolean>>({});

  const massif = useMemo(
    () => taxonomy.alpineMassifs.find((m) => m.id === massifId) || taxonomy.alpineMassifs[0],
    [taxonomy.alpineMassifs, massifId]
  );

  const regulation = PARK_REGULATIONS[massif.id];
  const todayStr = new Date().toISOString().slice(0, 10);

  const checkedTodayIds = useMemo(() => {
    const s = new Set<string>(Object.keys(justChecked).filter((k) => justChecked[k]));
    for (const item of state.sightings) {
      if (item.date === todayStr && item.massif === massif.name) {
        s.add(item.birdId);
      }
    }
    return s;
  }, [state.sightings, todayStr, massif.name, justChecked]);

  // Sélection raisonnée de 18 espèces probables pour la randonnée
  const briefingList = useMemo(() => {
    const low = Math.min(altMin, altMax);
    const high = Math.max(altMin, altMax);
    const highlightNorms = massif.highlights.map((h) => normalizeText(h));

    const candidates = birds.filter((b) => {
      if (!b.inAlps || !b.isRegular) return false;
      if (classMode === 'oiseau' && b.animalClass !== 'oiseau') return false;
      if (classMode === 'mammifere' && b.animalClass !== 'mammifere') return false;
      if (classMode === 'oiseau_mamm' && b.animalClass !== 'oiseau' && b.animalClass !== 'mammifere') {
        return false;
      }
      // Recouvrement altitudinal
      const overlap = Math.min(b.altitudeMax, high) - Math.max(b.altitudeMin, low);
      if (overlap < -150) return false;
      return true;
    });

    const scored = candidates.map((b) => {
      let score = 0;
      const bNorm = normalizeText(b.frenchName);
      if (highlightNorms.some((hn) => hn === bNorm || bNorm.includes(hn) || hn.includes(bNorm))) {
        score += 90;
      }
      if (b.activeMonths?.includes(month)) score += 35;
      else score -= 45;
      if (b.alpineTier === 'specialiste') score += 38;
      else if (b.alpineTier === 'montagnard') score += 22;
      if (b.isCurated) score += 16;

      const overlap = Math.max(0, Math.min(b.altitudeMax, high) - Math.max(b.altitudeMin, low));
      score += Math.min(25, overlap / 45);
      score += Math.min(20, Math.log10(Math.max(1, b.obsAlps)) * 7);

      // Éviter la monoculture de passereaux si tout est sélectionné
      if (classMode === 'all' && b.animalClass === 'mammifere') score += 8;
      if (classMode === 'all' && b.animalClass === 'papillon' && month >= 5 && month <= 9) score += 12;
      if (classMode === 'all' && (b.animalClass === 'amphibien' || b.animalClass === 'reptile') && month >= 4 && month <= 9) {
        score += 10;
      }

      return { bird: b, score };
    });

    scored.sort((a, b) => b.score - a.score);

    // Garantir une sélection représentative (max 18)
    const picked: Bird[] = [];
    const seen = new Set<string>();
    for (const item of scored) {
      if (picked.length >= 18) break;
      if (!seen.has(item.bird.id)) {
        seen.add(item.bird.id);
        picked.push(item.bird.id ? item.bird : item.bird);
      }
    }
    return picked;
  }, [birds, massif.highlights, altMin, altMax, month, classMode]);

  const checkedCount = briefingList.filter((b) => checkedTodayIds.has(b.id)).length;
  const lowAlt = Math.min(altMin, altMax);
  const highAlt = Math.max(altMin, altMax);
  const midAlt = Math.round((lowAlt + highAlt) / 2);

  const handleToggleCheck = (bird: Bird) => {
    if (checkedTodayIds.has(bird.id)) return;
    setJustChecked((prev) => ({ ...prev, [bird.id]: true }));
    addSighting({
      birdId: bird.id,
      date: todayStr,
      location: `Sortie ${massif.name} (${lowAlt}–${highAlt} m)`,
      massif: massif.name,
      altitudeM: midAlt,
      count: 1,
      notes: 'Coché depuis Briefing Rando Alpes',
    });
  };

  return (
    <div className="space-y-6">
      {/* Configuration panel (hidden when printing) */}
      <section className="no-print space-y-4 rounded-xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-pine dark:text-emerald-400">
              Préparateur de sortie
            </div>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-ink dark:text-night-ink">
              Briefing Rando Alpes
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted dark:text-night-muted">
              Générez une fiche-mémo des 18 espèces probables selon votre massif, votre tranche
              d’altitude et le mois. Chaque case cochée alimente directement votre Carnet.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                onStartCustomQuiz(
                  briefingList.map((b) => b.id),
                  `Briefing ${massif.name} (${lowAlt}–${highAlt} m)`
                )
              }
              disabled={briefingList.length < 4}
              className="inline-flex items-center gap-1.5 rounded-lg bg-pine px-3.5 py-2 text-xs font-medium text-white hover:bg-pine-dark disabled:opacity-50 dark:bg-emerald-700"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Quiz express pré-rando
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone bg-parchment px-3.5 py-2 text-xs font-medium text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimer / PDF de poche
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Massif / Parc
            </label>
            <select
              value={massifId}
              onChange={(e) => setMassifId(e.target.value)}
              className="w-full rounded-lg border border-stone bg-parchment/70 px-3 py-2 text-xs font-medium text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
            >
              {taxonomy.alpineMassifs.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Altitude départ → sommet
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={200}
                max={3800}
                step={100}
                value={altMin}
                onChange={(e) => setAltMin(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-stone bg-parchment/70 px-2.5 py-2 font-mono text-xs text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
              />
              <span className="text-xs text-ink-muted">→</span>
              <input
                type="number"
                min={300}
                max={4200}
                step={100}
                value={altMax}
                onChange={(e) => setAltMax(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-stone bg-parchment/70 px-2.5 py-2 font-mono text-xs text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Mois de la sortie
            </label>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="w-full rounded-lg border border-stone bg-parchment/70 px-3 py-2 text-xs font-medium text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
            >
              {MONTH_LABELS_FULL.map((label, i) => (
                <option key={label} value={i + 1}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Faune ciblée
            </label>
            <select
              value={classMode}
              onChange={(e) => setClassMode(e.target.value as typeof classMode)}
              className="w-full rounded-lg border border-stone bg-parchment/70 px-3 py-2 text-xs font-medium text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
            >
              <option value="all">Toute la faune</option>
              <option value="oiseau_mamm">Oiseaux &amp; Mammifères</option>
              <option value="oiseau">Oiseaux uniquement</option>
              <option value="mammifere">Mammifères uniquement</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ALT_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setAltMin(p.min);
                setAltMax(p.max);
              }}
              className="rounded-md border border-stone px-2.5 py-1 text-[11px] text-ink-muted transition-colors hover:border-pine hover:text-pine dark:border-night-border dark:text-night-muted"
            >
              {p.label} ({p.min}–{p.max} m)
            </button>
          ))}
        </div>
      </section>

      {/* Printable pocket memo sheet */}
      <div className="print-sheet space-y-5">
        {/* Print-only header */}
        <div className="hidden border-b-2 border-ink pb-2 print:block">
          <div className="flex items-baseline justify-between">
            <h1 className="font-display text-xl font-bold">
              Briefing Rando — {massif.name}
            </h1>
            <span className="font-mono text-xs">
              {lowAlt}–{highAlt} m · {MONTH_LABELS_FULL[month - 1]}
            </span>
          </div>
          <p className="mt-1 text-[10px] text-ink-muted">{SEASONAL_HINTS[month]}</p>
        </div>

        {/* Park regulation card */}
        {regulation && (
          <section className="rounded-xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card print:rounded-none print:border print:p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 text-[#8a5422] dark:text-amber-300" />
                <div>
                  <h3 className="font-display text-base font-semibold text-ink dark:text-night-ink print:text-sm">
                    {massif.name} — {regulation.status}
                  </h3>
                  <div className="flex items-center gap-1 text-[11px] text-ink-muted dark:text-night-muted">
                    <MapPin className="h-3 w-3" />
                    Départements {massif.departments} · {massif.altitude}
                  </div>
                </div>
              </div>
              <a
                href={regulation.officialUrl}
                target="_blank"
                rel="noreferrer"
                className="no-print inline-flex items-center gap-1 text-xs font-medium text-pine hover:underline dark:text-emerald-400"
              >
                Site officiel <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-stone/70 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-4 dark:border-night-border print:grid-cols-2 print:gap-1 print:text-[10px]">
              <div>
                <strong className="text-ink dark:text-night-ink">Chiens : </strong>
                <span className="text-ink-muted dark:text-night-muted">{regulation.dogs}</span>
              </div>
              <div>
                <strong className="text-ink dark:text-night-ink">Drones : </strong>
                <span className="text-ink-muted dark:text-night-muted">{regulation.drones}</span>
              </div>
              <div>
                <strong className="text-ink dark:text-night-ink">Bivouac : </strong>
                <span className="text-ink-muted dark:text-night-muted">{regulation.bivouac}</span>
              </div>
              <div>
                <strong className="text-ink dark:text-night-ink">Quiétude : </strong>
                <span className="text-ink-muted dark:text-night-muted">{regulation.quietness}</span>
              </div>
            </div>
          </section>
        )}

        {/* Checklist header */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-2 dark:border-night-border">
          <div className="text-sm text-ink dark:text-night-ink">
            <strong>{briefingList.length} espèces probables</strong> · {MONTH_LABELS_FULL[month - 1]} ·{' '}
            <span className="font-mono">{lowAlt.toLocaleString('fr-FR')}–{highAlt.toLocaleString('fr-FR')} m</span>
          </div>
          <div className="font-mono text-xs text-pine dark:text-emerald-400">
            Checklist du jour : {checkedCount} / {briefingList.length} cochées
          </div>
        </div>

        {/* Checklist grid (2 compact columns on print) */}
        <div className="print-grid grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {briefingList.map((b) => {
            const done = checkedTodayIds.has(b.id);
            const clsMeta = ANIMAL_CLASS_META[b.animalClass];
            return (
              <div
                key={b.id}
                className={`flex items-start gap-3 rounded-xl border p-3 transition-colors print:rounded-none print:border-stone print:p-2 ${
                  done
                    ? 'border-pine/50 bg-pine-soft/40 dark:border-emerald-700 dark:bg-emerald-950/30'
                    : 'border-stone bg-card dark:border-night-border dark:bg-night-card'
                }`}
              >
                {/* Print checkbox square */}
                <div className="mt-1 hidden h-3.5 w-3.5 shrink-0 border border-ink print:block" />

                {/* Interactive thumbnail (screen) */}
                <button
                  type="button"
                  onClick={() => openBirdDetail(b.id)}
                  className="no-print h-14 w-16 shrink-0 overflow-hidden rounded-md bg-stone/30"
                >
                  <BirdImage bird={b} className="h-full w-full" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openBirdDetail(b.id)}
                      className="text-left"
                    >
                      <div className="font-display text-sm font-semibold leading-snug text-ink hover:text-pine dark:text-night-ink print:text-xs">
                        {b.frenchName}
                      </div>
                      <div className="text-[10px] text-ink-muted dark:text-night-muted">
                        <span className="italic">{b.scientificName}</span> · {clsMeta.singular} ·{' '}
                        {b.altitudeMin.toLocaleString('fr-FR')}–{b.altitudeMax.toLocaleString('fr-FR')} m
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleCheck(b)}
                      disabled={done}
                      title={done ? 'Enregistrée dans votre carnet du jour' : 'Cocher comme vue (ajoute au carnet)'}
                      className={`no-print inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        done
                          ? 'border-pine bg-pine text-white dark:border-emerald-600 dark:bg-emerald-700'
                          : 'border-stone bg-parchment text-ink hover:border-pine hover:text-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {done ? 'Vu' : 'Cocher'}
                    </button>
                  </div>

                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-ink-muted dark:text-night-muted print:line-clamp-none print:text-[9px]">
                    {b.fieldMarks[0] || b.briefDescription}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

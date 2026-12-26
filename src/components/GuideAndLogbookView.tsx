import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Eye,
  Feather,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AnimalClass, Bird, TaxonomyData, UserState } from '../types/bird';
import {
  ANATOMY_ZONES,
  ANIMAL_CLASS_META,
  FAUNA_FIELD_GUIDES,
  GLOSSARY_TERMS,
  IUCN_META,
  normalizeText,
} from '../data/constants';
import { downloadTextFile, exportSightingsCsv } from '../services/storage';
import { useUserStore } from '../hooks/useUserStore';

interface GuideAndLogbookViewProps {
  birds: Bird[];
  byId: Map<string, Bird>;
  taxonomy: TaxonomyData;
}

export const GuideAndLogbookView: React.FC<GuideAndLogbookViewProps> = ({
  birds,
  byId,
  taxonomy,
}) => {
  const {
    state,
    addSighting,
    deleteSighting,
    importState,
    openBirdDetail,
    masteredCount,
    observedSpeciesCount,
    favoritesCount,
  } = useUserStore();

  const [tab, setTab] = useState<'logbook' | 'anatomy' | 'glossary'>('logbook');
  const [anatomySub, setAnatomySub] = useState<'guides' | 'bird_svg'>('guides');
  const [selectedZoneId, setSelectedZoneId] = useState('calotte');
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Quick sighting form
  const [birdQuery, setBirdQuery] = useState('');
  const [pickedBirdId, setPickedBirdId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [massif, setMassif] = useState('');
  const [alt, setAlt] = useState('');
  const [count, setCount] = useState('1');
  const [notes, setNotes] = useState('');

  const activeZone = ANATOMY_ZONES.find((z) => z.id === selectedZoneId) || ANATOMY_ZONES[0];

  const birdSuggestions = useMemo(() => {
    const q = normalizeText(birdQuery);
    if (!q || pickedBirdId) return [];
    return birds
      .filter((b) => normalizeText(b.frenchName).includes(q) || normalizeText(b.scientificName).includes(q))
      .slice(0, 6);
  }, [birds, birdQuery, pickedBirdId]);

  const filteredGlossary = useMemo(() => {
    const q = normalizeText(glossaryQuery);
    if (!q) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (g) => normalizeText(g.term).includes(q) || normalizeText(g.def).includes(q) || normalizeText(g.cat).includes(q)
    );
  }, [glossaryQuery]);

  const handleAddSighting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickedBirdId) return;
    addSighting({
      birdId: pickedBirdId,
      date,
      location: location.trim() || 'Observation terrain',
      massif,
      altitudeM: alt ? Number(alt) : null,
      count: Math.max(1, Number(count) || 1),
      notes: notes.trim(),
    });
    setBirdQuery('');
    setPickedBirdId('');
    setLocation('');
    setAlt('');
    setCount('1');
    setNotes('');
  };

  const handleExportJson = () => {
    downloadTextFile(
      `avifaune-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(state, null, 2),
      'application/json'
    );
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as UserState;
        importState(parsed);
        setImportMsg('Sauvegarde importée avec succès !');
      } catch {
        setImportMsg('Fichier JSON invalide.');
      }
    };
    reader.readAsText(file);
  };

  const alpsObservedCount = useMemo(() => {
    const seen = new Set<string>();
    for (const s of state.sightings) {
      const b = byId.get(s.birdId);
      if (b?.inAlps) seen.add(b.id);
    }
    return seen.size;
  }, [state.sightings, byId]);

  const observedByClass = useMemo(() => {
    const sets: Record<AnimalClass, Set<string>> = {
      oiseau: new Set(),
      mammifere: new Set(),
      reptile: new Set(),
      amphibien: new Set(),
    };
    for (const s of state.sightings) {
      const b = byId.get(s.birdId);
      if (b) sets[b.animalClass].add(b.id);
    }
    return {
      oiseau: sets.oiseau.size,
      mammifere: sets.mammifere.size,
      reptile: sets.reptile.size,
      amphibien: sets.amphibien.size,
    };
  }, [state.sightings, byId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-3xl border border-stone bg-card p-6 shadow-xs sm:p-8 dark:border-night-border dark:bg-night-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl dark:text-night-ink">
              Guide Naturaliste &amp; Carnet de Terrain
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted dark:text-night-muted">
              Consignez vos observations d’oiseaux, mammifères, reptiles et amphibiens, exportez
              votre carnet et consultez nos clés de terrain et notre glossaire.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'logbook' as const, label: 'Mon Carnet & Stats', icon: Eye },
              { id: 'anatomy' as const, label: 'Clés & Anatomie', icon: Feather },
              { id: 'glossary' as const, label: 'Glossaire & UICN', icon: BookOpen },
            ].map((t) => {
              const Icon = t.icon;
              const observedByClass = useMemo(() => {
    const sets: Record<AnimalClass, Set<string>> = {
      oiseau: new Set(),
      mammifere: new Set(),
      reptile: new Set(),
      amphibien: new Set(),
    };
    for (const s of state.sightings) {
      const b = byId.get(s.birdId);
      if (b) sets[b.animalClass].add(b.id);
    }
    return {
      oiseau: sets.oiseau.size,
      mammifere: sets.mammifere.size,
      reptile: sets.reptile.size,
      amphibien: sets.amphibien.size,
    };
  }, [state.sightings, byId]);

  return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    tab === t.id
                      ? 'bg-pine text-white dark:bg-emerald-700'
                      : 'border border-stone bg-parchment text-ink hover:border-pine/40 dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 1. CARNET DE TERRAIN */}
      {tab === 'logbook' && (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
              <div className="font-mono text-2xl font-bold text-pine dark:text-emerald-400">
                {observedSpeciesCount}
              </div>
              <div className="text-xs text-ink-muted dark:text-night-muted">
                Espèces observées / {taxonomy.stats.total}
              </div>
            </div>
            <div className="rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
              <div className="font-mono text-2xl font-bold text-glacier dark:text-sky-400">
                {alpsObservedCount}
              </div>
              <div className="text-xs text-ink-muted dark:text-night-muted">
                Espèces alpines observées
              </div>
            </div>
            <div className="rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
              <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                {masteredCount}
              </div>
              <div className="text-xs text-ink-muted dark:text-night-muted">
                Espèces maîtrisées (quiz/SM-2)
              </div>
            </div>
            <div className="rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
              <div className="font-mono text-2xl font-bold text-ochre dark:text-amber-300">
                {favoritesCount}
              </div>
              <div className="text-xs text-ink-muted dark:text-night-muted">Favoris enregistrés</div>
            </div>
          </div>

          {/* Mini breakdown by class */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(['oiseau', 'mammifere', 'reptile', 'amphibien'] as AnimalClass[]).map((c) => (
              <div
                key={c}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold ${ANIMAL_CLASS_META[c].badgeClass}`}
              >
                <span>{ANIMAL_CLASS_META[c].label}</span>
                <span className="font-mono">
                  {observedByClass[c]} / {taxonomy.stats.byClass[c]}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Add sighting form */}
            <div className="rounded-2xl border border-stone bg-card p-5 lg:col-span-5 dark:border-night-border dark:bg-night-card">
              <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold text-ink dark:text-night-ink">
                <Plus className="h-5 w-5 text-pine" />
                Nouvelle observation
              </h2>
              <form onSubmit={handleAddSighting} className="space-y-3">
                <div className="relative">
                  <label className="mb-1 block text-xs font-semibold text-ink-muted">Espèce *</label>
                  <input
                    type="text"
                    value={birdQuery}
                    onChange={(e) => {
                      setBirdQuery(e.target.value);
                      setPickedBirdId('');
                    }}
                    placeholder="Tapez un nom d’oiseau..."
                    required
                    className="w-full rounded-xl border border-stone bg-parchment/70 px-3 py-2 text-sm text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  />
                  {birdSuggestions.length > 0 && (
                    <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-stone bg-card shadow-lg dark:border-night-border dark:bg-night-card">
                      {birdSuggestions.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setPickedBirdId(b.id);
                            setBirdQuery(b.frenchName);
                          }}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-pine-soft dark:hover:bg-night-elevated"
                        >
                          <span className="font-semibold text-ink dark:text-night-ink">{b.frenchName}</span>
                          <span className="italic text-ink-muted">{b.scientificName}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-muted">Date</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-xl border border-stone bg-parchment/70 px-3 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-muted">Effectif</label>
                    <input
                      type="number"
                      min="1"
                      value={count}
                      onChange={(e) => setCount(e.target.value)}
                      className="w-full rounded-xl border border-stone bg-parchment/70 px-3 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-muted">Lieu / Col / Commune *</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ex. : Lac d’Annecy, Col de l’Iseran..."
                    required
                    className="w-full rounded-xl border border-stone bg-parchment/70 px-3 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-muted">Massif</label>
                    <select
                      value={massif}
                      onChange={(e) => setMassif(e.target.value)}
                      className="w-full rounded-xl border border-stone bg-parchment/70 px-2.5 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    >
                      <option value="">Hors massif</option>
                      {taxonomy.alpineMassifs.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-muted">Altitude (m)</label>
                    <input
                      type="number"
                      min="0"
                      max="4808"
                      value={alt}
                      onChange={(e) => setAlt(e.target.value)}
                      placeholder="Ex. : 2100"
                      className="w-full rounded-xl border border-stone bg-parchment/70 px-3 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Comportement, plumage, chant entendu..."
                  className="w-full rounded-xl border border-stone bg-parchment/70 px-3 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                />

                <button
                  type="submit"
                  disabled={!pickedBirdId}
                  className="w-full rounded-xl bg-pine py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pine-dark disabled:opacity-50 dark:bg-emerald-700"
                >
                  Enregistrer l’observation
                </button>
              </form>

              {/* Export / Import */}
              <div className="mt-5 space-y-2 border-t border-stone pt-4 dark:border-night-border">
                <div className="text-xs font-semibold text-ink-muted">Sauvegarde &amp; Export</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => exportSightingsCsv(state.sightings, byId)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone bg-parchment px-3 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <Download className="h-3.5 w-3.5" /> CSV Carnet
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone bg-parchment px-3 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <Download className="h-3.5 w-3.5" /> JSON Complet
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone bg-parchment px-3 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <Upload className="h-3.5 w-3.5" /> Importer JSON
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={handleImportJson}
                  />
                </div>
                {importMsg && <p className="text-xs font-medium text-pine dark:text-emerald-400">{importMsg}</p>}
              </div>
            </div>

            {/* Sightings list */}
            <div className="rounded-2xl border border-stone bg-card p-5 lg:col-span-7 dark:border-night-border dark:bg-night-card">
              <h2 className="mb-3 font-display text-xl font-semibold text-ink dark:text-night-ink">
                Historique de mes observations ({state.sightings.length})
              </h2>
              {state.sightings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-deep p-10 text-center text-sm text-ink-muted dark:border-night-border dark:text-night-muted">
                  Votre carnet est encore vierge. Consignez votre première observation à gauche ou
                  directement depuis la fiche d’une espèce !
                </div>
              ) : (
                <div className="space-y-2">
                  {state.sightings.map((s) => {
                    const b = byId.get(s.birdId);
                    const observedByClass = useMemo(() => {
    const sets: Record<AnimalClass, Set<string>> = {
      oiseau: new Set(),
      mammifere: new Set(),
      reptile: new Set(),
      amphibien: new Set(),
    };
    for (const s of state.sightings) {
      const b = byId.get(s.birdId);
      if (b) sets[b.animalClass].add(b.id);
    }
    return {
      oiseau: sets.oiseau.size,
      mammifere: sets.mammifere.size,
      reptile: sets.reptile.size,
      amphibien: sets.amphibien.size,
    };
  }, [state.sightings, byId]);

  return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-stone bg-parchment/60 px-4 py-3 text-xs dark:border-night-border dark:bg-night-elevated"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-semibold text-pine dark:text-emerald-400">
                              {s.date}
                            </span>
                            <button
                              type="button"
                              onClick={() => b && openBirdDetail(b.id)}
                              className="font-display text-sm font-semibold text-ink hover:text-pine hover:underline dark:text-night-ink"
                            >
                              {b?.frenchName || s.birdId}
                            </button>
                            <span className="rounded bg-stone/70 px-1.5 py-0.5 font-mono text-[10px]">
                              ×{s.count}
                            </span>
                            {s.altitudeM != null && (
                              <span className="rounded bg-glacier-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-glacier">
                                {s.altitudeM} m
                              </span>
                            )}
                          </div>
                          <div className="text-ink-muted dark:text-night-muted">
                            {s.location}
                            {s.massif ? ` · ${s.massif}` : ''}
                            {s.notes ? ` — ${s.notes}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteSighting(s.id)}
                          aria-label="Supprimer"
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. CLÉS DE TERRAIN & ANATOMIE TOPOGRAPHIQUE */}
      {tab === 'anatomy' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAnatomySub('guides')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                anatomySub === 'guides'
                  ? 'bg-pine text-white dark:bg-emerald-700'
                  : 'border border-stone bg-card text-ink dark:border-night-border dark:bg-night-card dark:text-night-ink'
              }`}
            >
              Clés mémo Faune (Vipère/Couleuvre, Chamois/Bouquetin, Traces)
            </button>
            <button
              type="button"
              onClick={() => setAnatomySub('bird_svg')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                anatomySub === 'bird_svg'
                  ? 'bg-pine text-white dark:bg-emerald-700'
                  : 'border border-stone bg-card text-ink dark:border-night-border dark:bg-night-card dark:text-night-ink'
              }`}
            >
              Topographie d’un oiseau (16 zones SVG)
            </button>
          </div>

          {anatomySub === 'guides' ? (
            <div className="space-y-5">
              {FAUNA_FIELD_GUIDES.map((g) => (
                <div
                  key={g.id}
                  className="overflow-hidden rounded-2xl border border-stone bg-card p-5 shadow-xs dark:border-night-border dark:bg-night-card"
                >
                  <h2 className="font-display text-xl font-semibold text-ink dark:text-night-ink">
                    {g.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted dark:text-night-muted">
                    {g.subtitle}
                  </p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-stone bg-parchment/80 dark:border-night-border dark:bg-night-elevated">
                          {g.columns.map((col) => (
                            <th
                              key={col}
                              className="px-3 py-2.5 font-semibold text-ink dark:text-night-ink"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {g.rows.map((row, ri) => (
                          <tr
                            key={ri}
                            className="border-b border-stone/60 last:border-0 dark:border-night-border/60"
                          >
                            {row.map((cell, ci) => (
                              <td
                                key={ci}
                                className={`px-3 py-2.5 ${
                                  ci === 0
                                    ? 'font-semibold text-pine dark:text-emerald-300'
                                    : 'text-ink/90 dark:text-night-ink/90'
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-stone bg-card p-5 lg:col-span-7 dark:border-night-border dark:bg-night-card">
            <h2 className="mb-1 font-display text-xl font-semibold text-ink dark:text-night-ink">
              Topographie d’un oiseau (cliquez sur un point)
            </h2>
            <p className="mb-4 text-xs text-ink-muted dark:text-night-muted">
              Les 16 zones anatomiques indispensables pour lire les guides ornithologiques et décrire un oiseau.
            </p>
            <div className="relative overflow-hidden rounded-2xl border border-stone bg-[#f2efe8] dark:border-night-border dark:bg-[#16201c]">
              <svg viewBox="0 0 100 90" className="h-auto w-full select-none" role="img" aria-label="Diagramme anatomique d'un oiseau">
                {/* Stylized naturalistic passereau silhouette */}
                {/* Branch */}
                <path d="M20 79 Q55 77 92 80" stroke="#7c6348" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                {/* Legs & claws */}
                <path d="M47 64 L49 77 M45 77 L53 77 M54 62 L57 77 M54 77 L61 77" stroke="#5a4938" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                {/* Tail */}
                <path d="M30 43 L6 48 L8 53 L33 49 Z" fill="#4f645c" />
                {/* Body */}
                <path
                  d="M27 42 C32 30, 50 26, 61 24 C67 16, 77 18, 79 28 C80 34, 77 42, 71 49 C64 60, 48 66, 36 58 C29 53, 25 48, 27 42 Z"
                  fill="#a6b3ab"
                  stroke="#394d45"
                  strokeWidth="1"
                />
                {/* Wing */}
                <path
                  d="M27 45 C36 37, 50 37, 58 43 C54 50, 41 53, 28 49 Z"
                  fill="#6e7e77"
                  stroke="#394d45"
                  strokeWidth="0.7"
                />
                {/* Breast lighter tint */}
                <path d="M62 41 C68 41, 71 47, 63 56 C56 61, 46 61, 42 56 C52 54, 58 48, 62 41 Z" fill="#d8cfc0" opacity="0.85" />
                {/* Beak */}
                <path d="M78 27 L88 31 L78 34 Z" fill="#d98a2b" stroke="#5a3b12" strokeWidth="0.6" />
                {/* Eye & supercilium */}
                <path d="M66 24 Q72 21 76 25" stroke="#ffffff" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                <circle cx="72" cy="27" r="1.8" fill="#18211e" />
                <circle cx="72.6" cy="26.4" r="0.5" fill="#ffffff" />
                {/* Interactive pins */}
                {ANATOMY_ZONES.map((z, idx) => {
                  const active = z.id === selectedZoneId;
                  const observedByClass = useMemo(() => {
    const sets: Record<AnimalClass, Set<string>> = {
      oiseau: new Set(),
      mammifere: new Set(),
      reptile: new Set(),
      amphibien: new Set(),
    };
    for (const s of state.sightings) {
      const b = byId.get(s.birdId);
      if (b) sets[b.animalClass].add(b.id);
    }
    return {
      oiseau: sets.oiseau.size,
      mammifere: sets.mammifere.size,
      reptile: sets.reptile.size,
      amphibien: sets.amphibien.size,
    };
  }, [state.sightings, byId]);

  return (
                    <g
                      key={z.id}
                      onClick={() => setSelectedZoneId(z.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={z.x}
                        cy={z.y}
                        r={active ? 3.5 : 2.5}
                        fill={active ? '#c97a1b' : '#1f5c4a'}
                        stroke="#ffffff"
                        strokeWidth="0.9"
                      />
                      <text
                        x={z.x}
                        y={z.y + 0.9}
                        textAnchor="middle"
                        fontSize="2.2"
                        fontWeight="700"
                        fill="#ffffff"
                      >
                        {idx + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-pine/30 bg-pine-soft/60 p-5 dark:border-emerald-800/50 dark:bg-emerald-950/35">
              <div className="text-[11px] font-bold uppercase tracking-wide text-pine dark:text-emerald-300">
                Zone sélectionnée
              </div>
              <h3 className="mt-1 font-display text-2xl font-semibold text-ink dark:text-night-ink">
                {activeZone.label}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/90 dark:text-night-ink/90">
                {activeZone.desc}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {ANATOMY_ZONES.map((z, idx) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedZoneId(z.id)}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                    z.id === selectedZoneId
                      ? 'border-ochre bg-ochre text-white'
                      : 'border-stone bg-card text-ink hover:border-pine/40 dark:border-night-border dark:bg-night-card dark:text-night-ink'
                  }`}
                >
                  <span className="font-mono text-[10px] font-bold opacity-80">{idx + 1}.</span>
                  <span className="truncate">{z.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
          )}
        </div>
      )}

      {/* 3. GLOSSAIRE & STATUTS UICN */}
      {tab === 'glossary' && (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Rechercher un terme ornithologique..."
              className="w-full rounded-xl border border-stone bg-card py-2.5 pr-3 pl-9 text-sm text-ink dark:border-night-border dark:bg-night-card dark:text-night-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredGlossary.map((g) => (
              <div
                key={g.term}
                className="rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card"
              >
                <span className="rounded-full bg-pine-soft px-2 py-0.5 text-[10px] font-semibold text-pine dark:bg-emerald-950/60 dark:text-emerald-300">
                  {g.cat}
                </span>
                <h3 className="mt-1.5 font-display text-base font-semibold text-ink dark:text-night-ink">
                  {g.term}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                  {g.def}
                </p>
              </div>
            ))}
          </div>

          {/* UICN legend */}
          <div className="rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
            <h2 className="mb-3 font-display text-xl font-semibold text-ink dark:text-night-ink">
              Guide des catégories de la Liste Rouge UICN
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {['EX', 'RE', 'CR', 'EN', 'VU', 'NT', 'LC', 'DD', 'NA'].map((code) => {
                const m = IUCN_META[code];
                const observedByClass = useMemo(() => {
    const sets: Record<AnimalClass, Set<string>> = {
      oiseau: new Set(),
      mammifere: new Set(),
      reptile: new Set(),
      amphibien: new Set(),
    };
    for (const s of state.sightings) {
      const b = byId.get(s.birdId);
      if (b) sets[b.animalClass].add(b.id);
    }
    return {
      oiseau: sets.oiseau.size,
      mammifere: sets.mammifere.size,
      reptile: sets.reptile.size,
      amphibien: sets.amphibien.size,
    };
  }, [state.sightings, byId]);

  return (
                  <div
                    key={code}
                    className="flex items-start gap-2.5 rounded-xl bg-parchment/70 p-3 dark:bg-night-elevated"
                  >
                    <span className={`shrink-0 rounded px-2 py-0.5 font-mono text-xs font-bold ${m.className}`}>
                      {code}
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-ink dark:text-night-ink">{m.label}</div>
                      <div className="text-[11px] text-ink-muted dark:text-night-muted">{m.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

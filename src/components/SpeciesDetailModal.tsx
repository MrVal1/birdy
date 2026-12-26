import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Eye,
  Feather,
  GitCompareArrows,
  Images,
  Lightbulb,
  Loader2,
  MapPin,
  Mountain,
  Navigation,
  NotebookPen,
  Plus,
  Ruler,
  Scale,
  ShieldCheck,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type { Bird, InatPhoto, WikiSection } from '../types/bird';
import { getTrackForSpecies } from '../data/trackingData';
import { getFrenchProtectionStatus } from '../data/parkBadgesAndLaw';
import { compressImageToWebP, uploadSightingPhoto } from '../services/photos';
import { SpeciesTrackCard } from './TracksGuide';
import { SizeScaleSvg } from './SizeScaleSvg';
import {
  ALPINE_TIER_META,
  ALTITUDE_BELT_LABELS,
  ANIMAL_CLASS_META,
  DIFFICULTY_META,
  HABITAT_LABELS,
  IUCN_META,
  PRESENCE_META,
} from '../data/constants';
import { fetchInatPhotos, fetchWikipediaMonograph } from '../services/liveApis';
import { useUserStore } from '../hooks/useUserStore';
import { BirdImage } from './BirdImage';
import { AudioPlayer } from './AudioPlayer';
import { PhenologyChart } from './PhenologyChart';

const DistributionMap = React.lazy(() =>
  import('./DistributionMap').then((m) => ({ default: m.DistributionMap }))
);

interface SpeciesDetailModalProps {
  bird: Bird;
  byId: Map<string, Bird>;
  contextIds: string[];
  massifOptions: string[];
  onClose: () => void;
  onSelectBird: (birdId: string) => void;
  onJumpToTaxonomy: (order: string, family?: string) => void;
  onJumpToCompare: (ids: string[]) => void;
}

type DetailTab = 'overview' | 'wiki' | 'sounds' | 'map' | 'gallery' | 'notes';

export const SpeciesDetailModal: React.FC<SpeciesDetailModalProps> = ({
  bird,
  byId,
  contextIds,
  massifOptions,
  onClose,
  onSelectBird,
  onJumpToTaxonomy,
  onJumpToCompare,
}) => {
  const {
    state,
    compareIds,
    getProgress,
    toggleFavorite,
    toggleMastered,
    setPersonalNote,
    toggleCompare,
    addSighting,
    deleteSighting,
    syncCode,
    profilePin,
  } = useUserStore();

  const [tab, setTab] = useState<DetailTab>('overview');
  const [wikiSections, setWikiSections] = useState<WikiSection[] | null>(null);
  const [wikiLoading, setWikiLoading] = useState(false);
  const [wikiError, setWikiError] = useState<string | null>(null);
  const [openWikiIds, setOpenWikiIds] = useState<Record<string, boolean>>({});

  const [gallery, setGallery] = useState<InatPhoto[] | null>(null);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Carnet form
  const [sDate, setSDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sLocation, setSLocation] = useState('');
  const [sMassif, setSMassif] = useState('');
  const [sAlt, setSAlt] = useState('');
  const [sLat, setSLat] = useState('');
  const [sLng, setSLng] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [sCount, setSCount] = useState('1');
  const [sNotes, setSNotes] = useState('');
  const [sPhotoDataUrl, setSPhotoDataUrl] = useState<string | null>(null);
  const [sPhotoKb, setSPhotoKb] = useState<number | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const progress = getProgress(bird.id);
  const inCompare = compareIds.includes(bird.id);
  const iucnFr = IUCN_META[bird.iucnFrancePrimary] || IUCN_META.NE;
  const iucnGl = IUCN_META[bird.iucnGlobal] || IUCN_META.NE;
  const alpineMeta = ALPINE_TIER_META[bird.alpineTier];
  const classMeta = ANIMAL_CLASS_META[bird.animalClass];
  const diffMeta = DIFFICULTY_META[bird.difficulty];
  const protection = getFrenchProtectionStatus(bird);

  const matchedTrack = useMemo(
    () => getTrackForSpecies(bird.id, bird.scientificName),
    [bird.id, bird.scientificName]
  );

  const birdSightings = useMemo(
    () => state.sightings.filter((s) => s.birdId === bird.id),
    [state.sightings, bird.id]
  );

  // Prev / Next navigation
  const currentIdx = contextIds.indexOf(bird.id);
  const prevId = currentIdx > 0 ? contextIds[currentIdx - 1] : null;
  const nextId =
    currentIdx >= 0 && currentIdx < contextIds.length - 1 ? contextIds[currentIdx + 1] : null;

  // Reset async states on bird change
  useEffect(() => {
    setWikiSections(null);
    setWikiError(null);
    setGallery(null);
    setLightboxUrl(null);
  }, [bird.id]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxUrl) setLightboxUrl(null);
        else onClose();
      } else if (
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        if (e.key === 'ArrowLeft' && prevId) onSelectBird(prevId);
        if (e.key === 'ArrowRight' && nextId) onSelectBird(nextId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, prevId, nextId, onSelectBird, lightboxUrl]);

  // Lock body scroll
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Load Wikipedia monograph lazily
  useEffect(() => {
    if (tab !== 'wiki' || wikiSections !== null) return;
    let cancelled = false;
    setWikiLoading(true);
    setWikiError(null);
    fetchWikipediaMonograph(bird.wikiTitle)
      .then((secs) => {
        if (!cancelled) {
          setWikiSections(secs);
          if (secs.length > 0) {
            const firstTwo: Record<string, boolean> = {};
            secs.slice(0, 2).forEach((s) => (firstTwo[s.id] = true));
            setOpenWikiIds(firstTwo);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setWikiError('Impossible de charger la monographie Wikipédia FR.');
      })
      .finally(() => {
        if (!cancelled) setWikiLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, bird.wikiTitle, wikiSections]);

  // Load gallery photos lazily
  useEffect(() => {
    if (tab !== 'gallery' || gallery !== null || !bird.inatId) return;
    let cancelled = false;
    setGalleryLoading(true);
    fetchInatPhotos(bird.inatId)
      .then((photos) => {
        if (!cancelled) setGallery(photos);
      })
      .catch(() => {
        if (!cancelled) setGallery([]);
      })
      .finally(() => {
        if (!cancelled) setGalleryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, bird.inatId, gallery]);

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSLat(pos.coords.latitude.toFixed(5));
        setSLng(pos.coords.longitude.toFixed(5));
        if (pos.coords.altitude != null) setSAlt(String(Math.round(pos.coords.altitude)));
        setGpsLoading(false);
      },
      () => setGpsLoading(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    try {
      const { dataUrl, sizeKb } = await compressImageToWebP(file);
      setSPhotoDataUrl(dataUrl);
      setSPhotoKb(sizeKb);
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleAddSighting = async (e: React.FormEvent) => {
    e.preventDefault();
    let photoUrl: string | null = null;
    let photoId: string | null = null;
    if (sPhotoDataUrl) {
      setPhotoBusy(true);
      const uploaded = await uploadSightingPhoto(syncCode, sPhotoDataUrl, profilePin);
      photoUrl = uploaded.photoUrl;
      photoId = uploaded.photoId;
      setPhotoBusy(false);
    }
    addSighting({
      birdId: bird.id,
      date: sDate,
      location: sLocation.trim() || 'Observation sans lieu précis',
      massif: sMassif,
      altitudeM: sAlt ? Number(sAlt) : null,
      lat: sLat ? Number(sLat) : null,
      lng: sLng ? Number(sLng) : null,
      count: Math.max(1, Number(sCount) || 1),
      notes: sNotes.trim(),
      photoUrl,
      photoId,
    });
    setSLocation('');
    setSAlt('');
    setSLat('');
    setSLng('');
    setSCount('1');
    setSNotes('');
    setSPhotoDataUrl(null);
    setSPhotoKb(null);
  };

  const wikiUrl = `https://fr.wikipedia.org/wiki/${encodeURIComponent(bird.wikiTitle.replace(/\s+/g, '_'))}`;
  const inpnUrl = bird.inpnId ? `https://inpn.mnhn.fr/espece/cd_nom/${bird.inpnId}` : null;
  const oiseauxNetUrl = `https://www.oiseaux.net/recherche/?q=${encodeURIComponent(bird.frenchName)}`;
  const inatUrl = bird.inatId ? `https://www.inaturalist.org/taxa/${bird.inatId}` : null;
  const fauneFranceUrl = 'https://www.faune-france.org/index.php?m_id=610';
  const odfUrl = 'https://www.oiseauxdefrance.org/';

  const tabs: { id: DetailTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Synthèse & ID', icon: Eye },
    { id: 'wiki', label: 'Encyclopédie', icon: BookOpen },
    { id: 'sounds', label: bird.animalClass === 'oiseau' ? 'Chants & Cris' : 'Sons & Cris', icon: Volume2 },
    { id: 'map', label: 'Carte & Phéno.', icon: MapPin },
    { id: 'gallery', label: 'Galerie', icon: Images },
    { id: 'notes', label: `Carnet${birdSightings.length ? ` (${birdSightings.length})` : ''}`, icon: NotebookPen },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-0 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex h-full max-h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-parchment shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-2xl dark:bg-night-bg">
        {/* Top bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-stone bg-card px-4 py-3 sm:px-6 dark:border-night-border dark:bg-night-card">
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-ink-muted dark:text-night-muted">
            <button
              type="button"
              onClick={() => onJumpToTaxonomy(bird.order)}
              className="truncate font-medium hover:text-pine hover:underline dark:hover:text-emerald-300"
            >
              {bird.orderFr}
            </button>
            <span>›</span>
            <button
              type="button"
              onClick={() => onJumpToTaxonomy(bird.order, bird.family)}
              className="truncate font-semibold text-ink hover:text-pine hover:underline dark:text-night-ink dark:hover:text-emerald-300"
            >
              {bird.family}
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {prevId && (
              <button
                type="button"
                onClick={() => onSelectBird(prevId)}
                title="Espèce précédente (←)"
                className="rounded-lg border border-stone p-1.5 text-ink-muted hover:bg-stone/50 hover:text-ink dark:border-night-border dark:text-night-muted dark:hover:bg-night-elevated"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            {nextId && (
              <button
                type="button"
                onClick={() => onSelectBird(nextId)}
                title="Espèce suivante (→)"
                className="rounded-lg border border-stone p-1.5 text-ink-muted hover:bg-stone/50 hover:text-ink dark:border-night-border dark:text-night-muted dark:hover:bg-night-elevated"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la fiche"
              className="ml-1 rounded-lg bg-stone/60 p-1.5 text-ink hover:bg-stone dark:bg-night-elevated dark:text-night-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          {/* Hero section */}
          <div className="grid grid-cols-1 gap-5 border-b border-stone bg-card p-4 sm:grid-cols-12 sm:p-6 dark:border-night-border dark:bg-night-card">
            <div className="sm:col-span-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-stone dark:border-night-border">
                <BirdImage bird={bird} eager className="h-full w-full" imgClassName="object-cover" />
                {bird.photoAttribution && (
                  <div className="absolute right-0 bottom-0 left-0 truncate bg-black/50 px-2.5 py-1 text-[9px] text-white/85 backdrop-blur-xs">
                    {bird.photoAttribution}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 sm:col-span-7">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${classMeta.badgeClass}`}>
                    {classMeta.singular}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${alpineMeta.className}`}>
                    <Mountain className="h-3 w-3" />
                    {alpineMeta.label}
                  </span>
                  <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${diffMeta.className}`}>
                    {diffMeta.label}
                  </span>
                  <span className="rounded-md bg-stone/70 px-2 py-0.5 text-[11px] font-medium text-ink-muted dark:bg-night-elevated dark:text-night-muted">
                    {bird.biogeoLabel}
                  </span>
                </div>

                <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl dark:text-night-ink">
                  {bird.frenchName}
                </h2>
                <p className="mt-1 text-sm text-ink-muted dark:text-night-muted">
                  <span className="italic">{bird.scientificName}</span>
                  {bird.authority && <span className="ml-1.5 text-xs">({bird.authority})</span>}
                </p>

                {/* Status row */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {bird.presence.map((p) => (
                    <span
                      key={p}
                      className={`rounded-md px-2 py-1 font-semibold ${PRESENCE_META[p].className}`}
                    >
                      {p} · {PRESENCE_META[p].label}
                    </span>
                  ))}
                  <span
                    title={iucnFr.description}
                    className={`rounded-md px-2 py-1 font-mono font-semibold ${iucnFr.className}`}
                  >
                    UICN FR : {bird.iucnFrancePrimary}
                  </span>
                  <span
                    title={iucnGl.description}
                    className="rounded-md border border-stone bg-parchment px-2 py-1 font-mono text-[11px] font-medium text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    Monde : {bird.iucnGlobal}
                  </span>
                  <span
                    title={`${protection.detail} (${protection.reference})`}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${protection.badgeClass}`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {protection.shortLabel}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleMastered(bird.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    progress.mastered
                      ? 'bg-emerald-700 text-white'
                      : 'border border-stone bg-parchment text-ink hover:border-pine hover:text-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {progress.mastered ? 'Maîtrisée' : 'Marquer maîtrisée'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(bird.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    progress.favorite
                      ? 'bg-ochre text-white'
                      : 'border border-stone bg-parchment text-ink hover:border-ochre hover:text-ochre dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                  }`}
                >
                  <Star className={`h-4 w-4 ${progress.favorite ? 'fill-current' : ''}`} />
                  {progress.favorite ? 'Favori' : 'Favori'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(bird.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    inCompare
                      ? 'bg-glacier text-white'
                      : 'border border-stone bg-parchment text-ink hover:border-glacier hover:text-glacier dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                  }`}
                >
                  <GitCompareArrows className="h-4 w-4" />
                  {inCompare ? 'Dans le comparateur' : 'Comparer'}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('notes')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone bg-parchment px-3.5 py-2 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                >
                  <Plus className="h-4 w-4" />
                  Observation
                </button>
              </div>
            </div>
          </div>

          {/* Sticky tabs */}
          <div className="sticky top-0 z-20 flex gap-1 overflow-x-auto border-b border-stone bg-parchment/95 px-4 py-2 backdrop-blur-xs sm:px-6 dark:border-night-border dark:bg-night-bg/95">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-pine text-white shadow-xs dark:bg-emerald-700'
                      : 'text-ink-muted hover:bg-stone/60 hover:text-ink dark:text-night-muted dark:hover:bg-night-elevated'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Tab Body */}
          <div className="p-4 sm:p-6">
            {/* 1. SYNTHÈSE & ID */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
                  <h3 className="mb-2 font-display text-lg font-semibold text-ink dark:text-night-ink">
                    En bref
                  </h3>
                  <p className="text-sm leading-relaxed text-ink/90 dark:text-night-ink/90">
                    {bird.briefDescription}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-stone/70 pt-3 text-xs dark:border-night-border">
                    <button
                      type="button"
                      onClick={() => setTab('wiki')}
                      className="inline-flex items-center gap-1.5 font-medium text-pine hover:underline dark:text-emerald-400"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Encyclopédie complète →
                    </button>
                    <a
                      href={fauneFranceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-ink-muted hover:text-pine hover:underline dark:text-night-muted"
                    >
                      Faune-France (LPO) <ExternalLink className="h-3 w-3" />
                    </a>
                    {bird.animalClass === 'oiseau' && (
                      <a
                        href={odfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-ink-muted hover:text-pine hover:underline dark:text-night-muted"
                      >
                        Oiseaux de France <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {inpnUrl && (
                      <a
                        href={inpnUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-ink-muted hover:text-pine hover:underline dark:text-night-muted"
                      >
                        INPN <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Biometrics & Key stats */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-stone bg-card p-3.5 dark:border-night-border dark:bg-night-card">
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted dark:text-night-muted">
                      <Ruler className="h-3.5 w-3.5 text-pine" />
                      Longueur
                    </div>
                    <div className="font-mono text-sm font-semibold text-ink dark:text-night-ink">
                      {bird.sizeCm || 'Non précisée'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-stone bg-card p-3.5 dark:border-night-border dark:bg-night-card">
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted dark:text-night-muted">
                      <Feather className="h-3.5 w-3.5 text-glacier" />
                      {bird.wingspanCm ? 'Envergure' : 'Classe'}
                    </div>
                    <div className="font-mono text-sm font-semibold text-ink dark:text-night-ink">
                      {bird.wingspanCm || bird.classFr}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-stone bg-card p-3.5 dark:border-night-border dark:bg-night-card">
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted dark:text-night-muted">
                      <Scale className="h-3.5 w-3.5 text-ochre" />
                      Poids
                    </div>
                    <div className="font-mono text-sm font-semibold text-ink dark:text-night-ink">
                      {bird.weightG || 'Variable'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-stone bg-card p-3.5 dark:border-night-border dark:bg-night-card">
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted dark:text-night-muted">
                      <Mountain className="h-3.5 w-3.5 text-glacier" />
                      Altitude typique
                    </div>
                    <div className="font-mono text-sm font-semibold text-ink dark:text-night-ink">
                      {bird.altitudeMin.toLocaleString('fr-FR')}–{bird.altitudeMax.toLocaleString('fr-FR')} m
                    </div>
                  </div>
                </div>

                {/* Visual size comparison scale */}
                <SizeScaleSvg bird={bird} />

                {/* Field marks */}
                {bird.fieldMarks.length > 0 && (
                  <div className="rounded-2xl border border-pine/25 bg-pine-soft/50 p-5 dark:border-emerald-800/50 dark:bg-emerald-950/30">
                    <h3 className="mb-3 font-display text-lg font-semibold text-pine dark:text-emerald-300">
                      Comment le reconnaître à coup sûr ?
                    </h3>
                    <ul className="space-y-2">
                      {bird.fieldMarks.map((mark, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-ink dark:text-night-ink">
                          <span className="mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-pine text-[10px] font-bold text-white dark:bg-emerald-700">
                            {idx + 1}
                          </span>
                          <span>{mark}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Ecology details */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-3 rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
                        Régime alimentaire
                      </div>
                      <p className="mt-1 text-sm text-ink dark:text-night-ink">{bird.diet}</p>
                    </div>
                    {bird.nesting && (
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
                          {bird.animalClass === 'oiseau' ? 'Nidification' : 'Reproduction & mise bas'}
                        </div>
                        <p className="mt-1 text-sm text-ink dark:text-night-ink">{bird.nesting}</p>
                      </div>
                    )}
                    {bird.migration && (
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
                          {bird.animalClass === 'oiseau' ? 'Statut & migration' : 'Activité & saisonnalité'}
                        </div>
                        <p className="mt-1 text-sm text-ink dark:text-night-ink">{bird.migration}</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
                        Milieux fréquentés
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {bird.habitats.map((h) => (
                          <span
                            key={h}
                            className="rounded-lg bg-stone/60 px-2.5 py-1 text-xs font-medium text-ink dark:bg-night-elevated dark:text-night-ink"
                          >
                            {HABITAT_LABELS[h]}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted dark:text-night-muted">
                        Étages altitudinaux (Alpes)
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {bird.altitudeBelts.map((belt) => (
                          <span
                            key={belt}
                            className="rounded-lg bg-glacier-soft px-2.5 py-1 text-xs font-semibold text-glacier dark:bg-sky-950/60 dark:text-sky-200"
                          >
                            {ALTITUDE_BELT_LABELS[belt]}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-ink-muted dark:text-night-muted">
                      <div>
                        Obs. iNat France :{' '}
                        <strong className="font-mono text-ink dark:text-night-ink">
                          {bird.obsFrance.toLocaleString('fr-FR')}
                        </strong>
                      </div>
                      <div>
                        Obs. iNat Alpes :{' '}
                        <strong className="font-mono text-glacier dark:text-sky-300">
                          {bird.obsAlps.toLocaleString('fr-FR')}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Field tip & fun fact */}
                {(bird.fieldTip || bird.funFact) && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {bird.fieldTip && (
                      <div className="rounded-2xl border border-amber-200 bg-ochre-soft/70 p-4 dark:border-amber-900/40 dark:bg-amber-950/25">
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ochre dark:text-amber-300">
                          <Lightbulb className="h-4 w-4" />
                          Conseil de terrain
                        </div>
                        <p className="text-sm leading-relaxed text-ink dark:text-night-ink">{bird.fieldTip}</p>
                      </div>
                    )}
                    {bird.funFact && (
                      <div className="rounded-xl border border-stone bg-glacier-soft/50 p-4 dark:border-night-border dark:bg-sky-950/20">
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-glacier dark:text-sky-300">
                          <BookOpen className="h-4 w-4" />
                          Note naturaliste
                        </div>
                        <p className="text-sm leading-relaxed text-ink dark:text-night-ink">{bird.funFact}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Footprint & field signs card (when tracked) */}
                {matchedTrack && <SpeciesTrackCard track={matchedTrack} />}

                {/* Confusions */}
                {bird.confusions.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-display text-lg font-semibold text-ink dark:text-night-ink">
                      Ne pas confondre avec...
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {bird.confusions.map((c) => {
                        const other = byId.get(c.id);
                        if (!other) return null;
                        return (
                          <div
                            key={c.id}
                            className="flex gap-3 rounded-2xl border border-stone bg-card p-3 dark:border-night-border dark:bg-night-card"
                          >
                            <button
                              type="button"
                              onClick={() => onSelectBird(other.id)}
                              className="h-16 w-20 shrink-0 overflow-hidden rounded-xl"
                            >
                              <BirdImage bird={other} className="h-full w-full" />
                            </button>
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={() => onSelectBird(other.id)}
                                className="font-display text-sm font-semibold text-ink hover:text-pine hover:underline dark:text-night-ink"
                              >
                                {other.frenchName}
                              </button>
                              <p className="mt-0.5 text-xs leading-snug text-ink-muted dark:text-night-muted">
                                {c.diff}
                              </p>
                              <button
                                type="button"
                                onClick={() => onJumpToCompare([bird.id, other.id])}
                                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-ochre hover:underline"
                              >
                                <GitCompareArrows className="h-3 w-3" />
                                Comparer côte à côte
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. ENCYCLOPÉDIE COMPLÈTE (WIKIPÉDIA FR) */}
            {tab === 'wiki' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink dark:text-night-ink">
                      Monographie complète — Wikipédia FR
                    </h3>
                    <p className="text-xs text-ink-muted dark:text-night-muted">
                      Contenu encyclopédique chargé en direct depuis l’article officiel « {bird.wikiTitle} ».
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={wikiUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    >
                      Wikipédia <ExternalLink className="h-3 w-3" />
                    </a>
                    {inpnUrl && (
                      <a
                        href={inpnUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                      >
                        INPN MNHN <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {inatUrl && (
                      <a
                        href={inatUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-medium text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                      >
                        iNaturalist <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <a
                      href={fauneFranceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-medium text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    >
                      Faune-France <ExternalLink className="h-3 w-3" />
                    </a>
                    {bird.animalClass === 'oiseau' && (
                      <a
                        href={odfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-medium text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                      >
                        Oiseaux de France <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {bird.animalClass === 'oiseau' && (
                      <a
                        href={oiseauxNetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                      >
                        Oiseaux.net <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                {wikiLoading && (
                  <div className="flex items-center justify-center gap-2 rounded-2xl border border-stone bg-card p-10 text-sm text-ink-muted dark:border-night-border dark:bg-night-card">
                    <Loader2 className="h-5 w-5 animate-spin text-pine" />
                    Chargement de l’article encyclopédique...
                  </div>
                )}

                {wikiError && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                    {wikiError}
                  </div>
                )}

                {!wikiLoading && wikiSections && wikiSections.length > 0 && (
                  <div className="space-y-2.5">
                    {wikiSections.map((sec) => {
                      const isOpen = Boolean(openWikiIds[sec.id]);
                      return (
                        <div
                          key={sec.id}
                          className="overflow-hidden rounded-2xl border border-stone bg-card dark:border-night-border dark:bg-night-card"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenWikiIds((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                            }
                            className="flex w-full items-center justify-between gap-2 px-5 py-3.5 text-left transition-colors hover:bg-parchment/60 dark:hover:bg-night-elevated/60"
                          >
                            <span className="font-display text-base font-semibold text-ink dark:text-night-ink">
                              {sec.title}
                            </span>
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4 text-ink-muted" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-ink-muted" />
                            )}
                          </button>
                          {isOpen && (
                            <div className="space-y-3 border-t border-stone/70 px-5 py-4 text-sm leading-relaxed text-ink/90 dark:border-night-border dark:text-night-ink/90">
                              {sec.content.map((para, i) =>
                                para.startsWith('### ') ? (
                                  <h4
                                    key={i}
                                    className="pt-2 font-display text-sm font-semibold text-pine dark:text-emerald-300"
                                  >
                                    {para.slice(4)}
                                  </h4>
                                ) : (
                                  <p key={i}>{para}</p>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 3. CHANTS & CRIS */}
            {tab === 'sounds' && (
              <div className="space-y-4">
                {bird.voiceDesc && (
                  <div className="rounded-2xl border border-pine/25 bg-pine-soft/50 p-5 dark:border-emerald-800/40 dark:bg-emerald-950/30">
                    <h3 className="mb-1.5 font-display text-base font-semibold text-pine dark:text-emerald-300">
                      Comment reconnaître sa voix ?
                    </h3>
                    <p className="text-sm leading-relaxed text-ink dark:text-night-ink">{bird.voiceDesc}</p>
                  </div>
                )}

                <div className="rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
                  <h3 className="mb-3 font-display text-base font-semibold text-ink dark:text-night-ink">
                    Enregistrements audio de terrain
                  </h3>
                  <AudioPlayer bird={bird} />
                </div>
              </div>
            )}

            {/* 4. CARTE & PHÉNOLOGIE */}
            {tab === 'map' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
                  <h3 className="mb-3 font-display text-base font-semibold text-ink dark:text-night-ink">
                    Carte des observations en France &amp; dans les Alpes
                  </h3>
                  <Suspense
                    fallback={
                      <div className="flex h-[340px] items-center justify-center gap-2 rounded-2xl border border-stone bg-parchment/60 text-xs text-ink-muted dark:border-night-border dark:bg-night-elevated">
                        <Loader2 className="h-4 w-4 animate-spin text-pine" />
                        Chargement de la carte interactive...
                      </div>
                    }
                  >
                    <DistributionMap bird={bird} />
                  </Suspense>
                </div>

                <PhenologyChart bird={bird} />

                {bird.rangeMapUrl && (
                  <div className="rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
                    <h4 className="mb-2 font-display text-sm font-semibold text-ink dark:text-night-ink">
                      Aire de répartition mondiale (Wikimedia Commons)
                    </h4>
                    <img
                      src={bird.rangeMapUrl}
                      alt={`Aire de répartition de ${bird.frenchName}`}
                      loading="lazy"
                      className="mx-auto max-h-64 rounded-xl bg-white p-2"
                    />
                  </div>
                )}
              </div>
            )}

            {/* 5. GALERIE PHOTOS */}
            {tab === 'gallery' && (
              <div className="space-y-4">
                {galleryLoading && (
                  <div className="flex items-center justify-center gap-2 rounded-2xl border border-stone bg-card p-10 text-sm text-ink-muted dark:border-night-border dark:bg-night-card">
                    <Loader2 className="h-5 w-5 animate-spin text-pine" />
                    Chargement de la galerie photo...
                  </div>
                )}

                {!galleryLoading && (!bird.inatId || (gallery && gallery.length === 0)) && (
                  <div className="rounded-2xl border border-stone bg-card p-8 text-center text-sm text-ink-muted dark:border-night-border dark:bg-night-card">
                    Pas de galerie supplémentaire disponible pour cette espèce.
                  </div>
                )}

                {!galleryLoading && gallery && gallery.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {gallery.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setLightboxUrl(p.url)}
                        className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-stone bg-stone/30 text-left dark:border-night-border"
                      >
                        <img
                          src={p.thumbUrl}
                          alt={bird.frenchName}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute right-0 bottom-0 left-0 truncate bg-black/55 px-2 py-1 text-[9px] text-white/90 opacity-0 transition-opacity group-hover:opacity-100">
                          {p.place ? `${p.place} · ` : ''}
                          {p.attribution}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 6. NOTES & CARNET */}
            {tab === 'notes' && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {/* Personal notes */}
                <div className="rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
                  <h3 className="mb-1.5 font-display text-base font-semibold text-ink dark:text-night-ink">
                    Mes notes &amp; moyens mnémotechniques
                  </h3>
                  <p className="mb-3 text-xs text-ink-muted dark:text-night-muted">
                    Sauvegardé automatiquement dans votre navigateur.
                  </p>
                  <textarea
                    value={progress.personalNote}
                    onChange={(e) => setPersonalNote(bird.id, e.target.value)}
                    rows={7}
                    placeholder="Ex. : Vu au-dessus du refuge de la Vanoise, queue en losange spectaculaire, cri très discret..."
                    className="w-full rounded-xl border border-stone bg-parchment/70 p-3 text-sm text-ink focus:border-pine focus:bg-card focus:outline-none dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  />
                </div>

                {/* Add sighting */}
                <div className="rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
                  <h3 className="mb-3 font-display text-base font-semibold text-ink dark:text-night-ink">
                    Consigner une observation terrain
                  </h3>
                  <form onSubmit={handleAddSighting} className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-ink-muted">Date</label>
                        <input
                          type="date"
                          value={sDate}
                          onChange={(e) => setSDate(e.target.value)}
                          required
                          className="w-full rounded-lg border border-stone bg-parchment/60 px-2.5 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-ink-muted">Effectif</label>
                        <input
                          type="number"
                          min="1"
                          value={sCount}
                          onChange={(e) => setSCount(e.target.value)}
                          className="w-full rounded-lg border border-stone bg-parchment/60 px-2.5 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink-muted">Lieu / Commune / Col</label>
                      <input
                        type="text"
                        value={sLocation}
                        onChange={(e) => setSLocation(e.target.value)}
                        placeholder="Ex. : Col du Galibier, Vallée de Chamonix..."
                        required
                        className="w-full rounded-lg border border-stone bg-parchment/60 px-2.5 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-ink-muted">Massif (optionnel)</label>
                        <select
                          value={sMassif}
                          onChange={(e) => setSMassif(e.target.value)}
                          className="w-full rounded-lg border border-stone bg-parchment/60 px-2.5 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                        >
                          <option value="">Hors massif / Autre</option>
                          {massifOptions.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-ink-muted">Altitude (m)</label>
                        <input
                          type="number"
                          min="0"
                          max="4808"
                          value={sAlt}
                          onChange={(e) => setSAlt(e.target.value)}
                          placeholder="Ex. : 2350"
                          className="w-full rounded-lg border border-stone bg-parchment/60 px-2.5 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        step="0.00001"
                        value={sLat}
                        onChange={(e) => setSLat(e.target.value)}
                        placeholder="Lat."
                        className="rounded-lg border border-stone bg-parchment/60 px-2 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                      />
                      <input
                        type="number"
                        step="0.00001"
                        value={sLng}
                        onChange={(e) => setSLng(e.target.value)}
                        placeholder="Lng."
                        className="rounded-lg border border-stone bg-parchment/60 px-2 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                      />
                      <button
                        type="button"
                        onClick={handleUseGps}
                        disabled={gpsLoading}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-glacier/40 bg-glacier-soft px-2 py-2 text-[11px] font-semibold text-glacier hover:bg-glacier hover:text-white disabled:opacity-50 dark:bg-sky-950/60 dark:text-sky-200"
                      >
                        {gpsLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
                        GPS
                      </button>
                    </div>
                    <input
                      type="text"
                      value={sNotes}
                      onChange={(e) => setSNotes(e.target.value)}
                      placeholder="Notes (comportement, météo, plumage...)"
                      className="w-full rounded-lg border border-stone bg-parchment/60 px-2.5 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    />
                    <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <label className="cursor-pointer rounded-md border border-stone bg-parchment px-2.5 py-1.5 font-medium text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink">
                        {photoBusy ? 'Compression…' : sPhotoDataUrl ? `Photo prête (${sPhotoKb} Ko)` : '+ Joindre une photo (WebP)'}
                        <input type="file" accept="image/*" className="hidden" onChange={handlePickPhoto} />
                      </label>
                      {sPhotoDataUrl && (
                        <button type="button" onClick={() => { setSPhotoDataUrl(null); setSPhotoKb(null); }} className="hover:underline">
                          Retirer
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={photoBusy}
                      className="w-full rounded-lg bg-pine py-2.5 text-xs font-medium text-white hover:bg-pine-dark disabled:opacity-60 dark:bg-emerald-700"
                    >
                      Ajouter à mon carnet d’observations
                    </button>
                  </form>
                </div>

                {/* History */}
                {birdSightings.length > 0 && (
                  <div className="space-y-2 md:col-span-2">
                    <h4 className="font-display text-sm font-semibold text-ink dark:text-night-ink">
                      Historique pour cette espèce ({birdSightings.length})
                    </h4>
                    {birdSightings.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-stone bg-card px-4 py-2.5 text-xs dark:border-night-border dark:bg-night-card"
                      >
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-mono font-semibold text-pine dark:text-emerald-400">
                            {s.date}
                          </span>
                          <span className="font-semibold text-ink dark:text-night-ink">{s.location}</span>
                          {s.massif && <span className="text-glacier dark:text-sky-300">{s.massif}</span>}
                          {s.altitudeM != null && (
                            <span className="rounded bg-glacier-soft px-1.5 py-0.5 font-mono text-[10px] text-glacier">
                              {s.altitudeM} m
                            </span>
                          )}
                          <span className="text-ink-muted">×{s.count}</span>
                          {s.notes && <span className="italic text-ink-muted">— {s.notes}</span>}
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteSighting(s.id)}
                          aria-label="Supprimer cette observation"
                          className="rounded p-1 text-ink-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxUrl}
            alt={bird.frenchName}
            className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

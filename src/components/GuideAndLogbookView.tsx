import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  Cloud,
  CloudOff,
  Download,
  Eye,
  Feather,
  HardDriveDownload,
  Loader2,
  Lock,
  Map as MapIcon,
  Navigation,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  Upload,
  Users,
  X,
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
import {
  downloadTextFile,
  exportSightingsCsv,
  exportSightingsGeoJson,
  exportSightingsGpx,
} from '../services/storage';
import {
  clearOfflinePack,
  downloadAlpsOfflinePack,
  getOfflinePackStatus,
  type OfflinePackProgress,
} from '../services/offlinePack';
import {
  listRemoteProfiles,
  setRemoteProfilePin,
  type RemoteProfileSummary,
} from '../services/sync';
import { compressImageToWebP, uploadSightingPhoto } from '../services/photos';
import { useUserStore } from '../hooks/useUserStore';
import { TracksGuide } from './TracksGuide';
import { ParkBadgesPanel } from './ParkBadgesPanel';

const PersonalSightingsMap = React.lazy(() =>
  import('./PersonalSightingsMap').then((m) => ({ default: m.PersonalSightingsMap }))
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface GuideAndLogbookViewProps {
  birds: Bird[];
  byId: Map<string, Bird>;
  taxonomy: TaxonomyData;
  onOpenTracking?: () => void;
}

export const GuideAndLogbookView: React.FC<GuideAndLogbookViewProps> = ({
  birds,
  byId,
  taxonomy,
  onOpenTracking,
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
    syncCode,
    profilePin,
    syncStatus,
    lastSyncedAt,
    changeSyncCode,
    setProfilePin,
    syncNow,
  } = useUserStore();

  const [tab, setTab] = useState<'logbook' | 'map' | 'crests' | 'anatomy' | 'glossary'>('logbook');
  const [anatomySub, setAnatomySub] = useState<'guides' | 'bird_svg' | 'tracks'>('guides');
  const [selectedZoneId, setSelectedZoneId] = useState('calotte');
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Sync & Multi-profiles PIN state
  const [codeDraft, setCodeDraft] = useState(syncCode);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [remoteProfiles, setRemoteProfiles] = useState<RemoteProfileSummary[]>([]);
  const [pinDraft, setPinDraft] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [showPinForm, setShowPinForm] = useState(false);

  // Photo album / upload state
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoKb, setPhotoKb] = useState<number | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [onlyWithPhotos, setOnlyWithPhotos] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);

  // Offline Alps Pack state
  const [offlineCount, setOfflineCount] = useState<number>(0);
  const [offlineSupported, setOfflineSupported] = useState(true);
  const [packProgress, setPackProgress] = useState<OfflinePackProgress | null>(null);
  const [packBusy, setPackBusy] = useState(false);

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Quick sighting form
  const [birdQuery, setBirdQuery] = useState('');
  const [pickedBirdId, setPickedBirdId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [massif, setMassif] = useState('');
  const [alt, setAlt] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsMsg, setGpsMsg] = useState<string | null>(null);
  const [count, setCount] = useState('1');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setCodeDraft(syncCode);
  }, [syncCode]);

  useEffect(() => {
    listRemoteProfiles().then(setRemoteProfiles);
  }, [syncStatus, syncCode]);

  useEffect(() => {
    getOfflinePackStatus().then((st) => {
      setOfflineCount(st.cachedCount);
      setOfflineSupported(st.supported);
    });
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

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

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) {
      setGpsMsg('Géolocalisation non disponible sur cet appareil.');
      return;
    }
    setGpsLoading(true);
    setGpsMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(5));
        setLng(pos.coords.longitude.toFixed(5));
        if (pos.coords.altitude != null) {
          setAlt(String(Math.round(pos.coords.altitude)));
        }
        setGpsMsg(`Position capturée (±${Math.round(pos.coords.accuracy)} m)`);
        setGpsLoading(false);
      },
      () => {
        setGpsMsg('Impossible de récupérer la position GPS (autorisation refusée ?).');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 9000 }
    );
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    try {
      const { dataUrl, sizeKb } = await compressImageToWebP(file);
      setPhotoDataUrl(dataUrl);
      setPhotoKb(sizeKb);
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleAddSighting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickedBirdId) return;
    let photoUrl: string | null = null;
    let photoId: string | null = null;
    if (photoDataUrl) {
      setPhotoBusy(true);
      const uploaded = await uploadSightingPhoto(syncCode, photoDataUrl, profilePin);
      photoUrl = uploaded.photoUrl;
      photoId = uploaded.photoId;
      setPhotoBusy(false);
    }
    addSighting({
      birdId: pickedBirdId,
      date,
      location: location.trim() || 'Observation terrain',
      massif,
      altitudeM: alt ? Number(alt) : null,
      lat: lat ? Number(lat) : null,
      lng: lng ? Number(lng) : null,
      count: Math.max(1, Number(count) || 1),
      notes: notes.trim(),
      photoUrl,
      photoId,
    });
    setBirdQuery('');
    setPickedBirdId('');
    setLocation('');
    setAlt('');
    setLat('');
    setLng('');
    setGpsMsg(null);
    setCount('1');
    setNotes('');
    setPhotoDataUrl(null);
    setPhotoKb(null);
  };

  const handleExportJson = () => {
    downloadTextFile(
      `faune-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`,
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

  const handleSaveSyncCode = (e: React.FormEvent) => {
    e.preventDefault();
    changeSyncCode(codeDraft);
    setSyncMsg('Code de synchronisation mis à jour.');
    setTimeout(() => setSyncMsg(null), 3000);
  };

  const handleDownloadPack = async () => {
    setPackBusy(true);
    try {
      const res = await downloadAlpsOfflinePack(birds, (p) => setPackProgress(p));
      setOfflineCount(res.cachedImages + 2);
    } finally {
      setPackBusy(false);
    }
  };

  const handleClearPack = async () => {
    await clearOfflinePack();
    setOfflineCount(0);
    setPackProgress(null);
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') setInstallPrompt(null);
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
      poisson: new Set(),
      papillon: new Set(),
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
      poisson: sets.poisson.size,
      papillon: sets.papillon.size,
    };
  }, [state.sightings, byId]);

  const geoCount = useMemo(
    () => state.sightings.filter((s) => typeof s.lat === 'number' && typeof s.lng === 'number').length,
    [state.sightings]
  );

  return (
    <div className="space-y-6">
      {/* Editorial header */}
      <header className="border-b border-stone pb-5 dark:border-night-border">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-pine dark:text-emerald-400">
          Observations &amp; repères hors-ligne
        </div>
        <div className="mt-1 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl dark:text-night-ink">
              Carnet de terrain &amp; Repères
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted dark:text-night-muted">
              Relevés géolocalisés, carte personnelle, synchronisation SQLite, pack Alpes hors-ligne,
              clés mémo et glossaire UICN.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'logbook' as const, label: 'Carnet & Sync', icon: Eye },
              { id: 'map' as const, label: `Ma Carte (${geoCount})`, icon: MapIcon },
              { id: 'crests' as const, label: 'Écussons', icon: Award },
              { id: 'anatomy' as const, label: 'Clés & Anatomie', icon: Feather },
              { id: 'glossary' as const, label: 'Glossaire & UICN', icon: BookOpen },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors sm:text-sm ${
                    tab === t.id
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
        </div>
      </header>

      {/* 1. CARNET, SYNC & HORS-LIGNE */}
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
                Espèces maîtrisées (SM-2)
              </div>
            </div>
            <div className="rounded-2xl border border-stone bg-card p-4 dark:border-night-border dark:bg-night-card">
              <div className="font-mono text-2xl font-bold text-ochre dark:text-amber-300">
                {favoritesCount}
              </div>
              <div className="text-xs text-ink-muted dark:text-night-muted">Favoris enregistrés</div>
            </div>
          </div>

          {/* Breakdown by 6 classes */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {(['oiseau', 'mammifere', 'reptile', 'amphibien', 'poisson', 'papillon'] as AnimalClass[]).map((c) => (
              <div
                key={c}
                className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold ${ANIMAL_CLASS_META[c].badgeClass}`}
              >
                <span className="truncate">{ANIMAL_CLASS_META[c].label}</span>
                <span className="ml-1 font-mono">
                  {observedByClass[c]}/{taxonomy.stats.byClass[c]}
                </span>
              </div>
            ))}
          </div>

          {/* Sync & Offline Pack row */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Multi-device Sync */}
            <div className="rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink dark:text-night-ink">
                  {syncStatus === 'synced' ? (
                    <Cloud className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <CloudOff className="h-5 w-5 text-amber-600" />
                  )}
                  Synchronisation multi-appareils
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    syncStatus === 'synced'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : syncStatus === 'syncing'
                      ? 'bg-sky-100 text-sky-800'
                      : 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                  }`}
                >
                  {syncStatus === 'synced'
                    ? 'Synchronisé'
                    : syncStatus === 'syncing'
                    ? 'Sync...'
                    : syncStatus === 'pin_required'
                    ? 'PIN requis'
                    : syncStatus === 'offline'
                    ? 'Hors-ligne'
                    : 'Local uniquement'}
                </span>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                Un profil par personne si vous partagez votre instance Portainer (avec code PIN
                optionnel 4–8 caractères).
              </p>

              {/* Profile switcher chips */}
              {remoteProfiles.length > 0 && (
                <div className="mb-3 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                    <Users className="h-3 w-3" /> Profils :
                  </span>
                  {remoteProfiles.map((rp) => (
                    <button
                      key={rp.code}
                      type="button"
                      onClick={() => changeSyncCode(rp.code)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                        rp.code === syncCode
                          ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                          : 'border-stone bg-parchment text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink'
                      }`}
                    >
                      {rp.hasPin && <Lock className="h-2.5 w-2.5" />}
                      {rp.displayName}
                    </button>
                  ))}
                </div>
              )}

              {/* PIN unlock prompt when server returns 401 */}
              {syncStatus === 'pin_required' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setProfilePin(pinInput);
                    setPinInput('');
                  }}
                  className="mb-3 flex gap-2 rounded-lg border border-[#8a5422]/40 bg-ochre-soft/60 p-2.5 dark:border-amber-800 dark:bg-amber-950/30"
                >
                  <input
                    type="password"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Code PIN du profil…"
                    className="min-w-0 flex-1 rounded-md border border-stone bg-card px-2.5 py-1.5 font-mono text-xs text-ink dark:border-night-border dark:bg-night-card dark:text-night-ink"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-[#8a5422] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Déverrouiller
                  </button>
                </form>
              )}
              <form onSubmit={handleSaveSyncCode} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={codeDraft}
                  onChange={(e) => setCodeDraft(e.target.value)}
                  placeholder="Ex. : valentin-alpes"
                  className="min-w-0 flex-1 rounded-xl border border-stone bg-parchment/70 px-3 py-2 font-mono text-xs text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                />
                <button
                  type="submit"
                  className="rounded-xl border border-pine bg-pine-soft px-3 py-2 text-xs font-semibold text-pine hover:bg-pine hover:text-white dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                >
                  Appliquer
                </button>
                <button
                  type="button"
                  onClick={() => syncNow()}
                  className="inline-flex items-center gap-1 rounded-xl bg-pine px-3 py-2 text-xs font-semibold text-white hover:bg-pine-dark dark:bg-emerald-700"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </form>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted dark:text-night-muted">
                <span>
                  Profil actif : <strong className="font-mono text-ink dark:text-night-ink">{syncCode}</strong>
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowPinForm((v) => !v)}
                    className="inline-flex items-center gap-1 font-medium text-pine hover:underline dark:text-emerald-400"
                  >
                    <Lock className="h-3 w-3" />
                    {profilePin ? 'Modifier / retirer PIN' : 'Protéger par PIN'}
                  </button>
                  {lastSyncedAt && (
                    <span>Sync : {new Date(lastSyncedAt).toLocaleTimeString('fr-FR')}</span>
                  )}
                </div>
              </div>
              {showPinForm && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await setRemoteProfilePin(syncCode, pinDraft.trim(), profilePin || undefined);
                    if (res.ok) {
                      setProfilePin(pinDraft.trim());
                      setSyncMsg(pinDraft.trim() ? 'Code PIN activé pour ce profil.' : 'Code PIN retiré.');
                      setPinDraft('');
                      setShowPinForm(false);
                      listRemoteProfiles().then(setRemoteProfiles);
                    } else {
                      setSyncMsg(res.error || 'Impossible de modifier le PIN.');
                    }
                  }}
                  className="mt-2 flex flex-wrap gap-2 border-t border-stone/70 pt-2 dark:border-night-border"
                >
                  <input
                    type="password"
                    value={pinDraft}
                    onChange={(e) => setPinDraft(e.target.value)}
                    placeholder="Nouveau PIN (4–8 car., vide = retirer)"
                    className="min-w-0 flex-1 rounded-md border border-stone bg-parchment px-2.5 py-1.5 font-mono text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-parchment dark:bg-night-ink dark:text-night-bg"
                  >
                    Enregistrer
                  </button>
                </form>
              )}
              {syncMsg && <p className="mt-1 text-xs font-medium text-pine dark:text-emerald-400">{syncMsg}</p>}
            </div>

            {/* PWA & Offline Alps Pack */}
            <div className="rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink dark:text-night-ink">
                  <HardDriveDownload className="h-5 w-5 text-glacier dark:text-sky-400" />
                  Mode Hors-Ligne &amp; Pack Alpes
                </h2>
                <span className="rounded-full bg-glacier-soft px-2.5 py-0.5 font-mono text-[10px] font-bold text-glacier dark:bg-sky-950/60 dark:text-sky-200">
                  {offlineCount} en cache
                </span>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                Pré-télécharge les bases complètes ({taxonomy.stats.total} espèces) et les photos des
                espèces alpines &amp; fiches expertes pour une consultation en refuge sans réseau.
              </p>

              {packProgress && (
                <div className="mb-3 space-y-1">
                  <div className="flex justify-between text-[11px] font-medium">
                    <span>Téléchargement des médias alpins…</span>
                    <span className="font-mono">
                      {packProgress.done} / {packProgress.total}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-stone dark:bg-night-elevated">
                    <div
                      className="h-full rounded-full bg-glacier transition-all duration-150"
                      style={{
                        width: `${packProgress.total > 0 ? Math.round((packProgress.done / packProgress.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!offlineSupported || packBusy}
                  onClick={handleDownloadPack}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-glacier px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {packBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <HardDriveDownload className="h-3.5 w-3.5" />}
                  Pré-télécharger le pack Alpes
                </button>
                {offlineCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClearPack}
                    className="rounded-xl border border-stone px-3 py-2 text-xs font-medium text-ink-muted hover:text-rose-600 dark:border-night-border"
                  >
                    Vider le cache
                  </button>
                )}
                {installPrompt && (
                  <button
                    type="button"
                    onClick={handleInstallPwa}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-pine px-3.5 py-2 text-xs font-semibold text-white hover:bg-pine-dark"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Installer l’app
                  </button>
                )}
              </div>
            </div>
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
                    placeholder="Tapez un nom d’animal..."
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
                          <span className="italic text-ink-muted">{b.classFr}</span>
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

                {/* GPS capture */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-muted">
                    Coordonnées GPS (optionnel — pour votre carte &amp; export GPX)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      step="0.00001"
                      value={lat}
                      onChange={(e) => setLat(e.target.value)}
                      placeholder="Latitude"
                      className="rounded-xl border border-stone bg-parchment/70 px-2.5 py-2 font-mono text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    />
                    <input
                      type="number"
                      step="0.00001"
                      value={lng}
                      onChange={(e) => setLng(e.target.value)}
                      placeholder="Longitude"
                      className="rounded-xl border border-stone bg-parchment/70 px-2.5 py-2 font-mono text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                    />
                    <button
                      type="button"
                      onClick={handleUseGps}
                      disabled={gpsLoading}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-glacier/40 bg-glacier-soft px-2 py-2 text-[11px] font-semibold text-glacier hover:bg-glacier hover:text-white disabled:opacity-50 dark:bg-sky-950/60 dark:text-sky-200"
                    >
                      {gpsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Navigation className="h-3.5 w-3.5" />}
                      Ma position
                    </button>
                  </div>
                  {gpsMsg && <p className="mt-1 text-[11px] font-medium text-glacier dark:text-sky-300">{gpsMsg}</p>}
                </div>

                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Comportement, plumage, trace observée..."
                  className="w-full rounded-xl border border-stone bg-parchment/70 px-3 py-2 text-xs dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                />

                {/* Photo personnelle (compression WebP auto) */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone bg-parchment/70 px-3 py-1.5 font-medium text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink">
                    <Camera className="h-3.5 w-3.5 text-pine dark:text-emerald-400" />
                    {photoBusy
                      ? 'Compression WebP…'
                      : photoDataUrl
                      ? `Photo prête (${photoKb} Ko)`
                      : 'Ajouter ma photo (WebP auto)'}
                    <input type="file" accept="image/*" className="hidden" onChange={handlePickPhoto} />
                  </label>
                  {photoDataUrl && (
                    <div className="flex items-center gap-2">
                      <img src={photoDataUrl} alt="Aperçu" className="h-8 w-10 rounded object-cover border border-stone" />
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoDataUrl(null);
                          setPhotoKb(null);
                        }}
                        className="text-[11px] text-ink-muted hover:text-[#8c3b32]"
                      >
                        Retirer
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!pickedBirdId || photoBusy}
                  className="w-full rounded-xl bg-pine py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pine-dark disabled:opacity-50 dark:bg-emerald-700"
                >
                  Enregistrer l’observation
                </button>
              </form>

              {/* Export / Import */}
              <div className="mt-5 space-y-2 border-t border-stone pt-4 dark:border-night-border">
                <div className="text-xs font-semibold text-ink-muted">Sauvegarde &amp; Exports (SIG / GPS)</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => exportSightingsCsv(state.sightings, byId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <Download className="h-3.5 w-3.5" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSightingsGpx(state.sightings, byId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-glacier dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <Download className="h-3.5 w-3.5" /> GPX
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSightingsGeoJson(state.sightings, byId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-glacier dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <Download className="h-3.5 w-3.5" /> GeoJSON
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <Download className="h-3.5 w-3.5" /> JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
                  >
                    <Upload className="h-3.5 w-3.5" /> Import JSON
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
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-ink dark:text-night-ink">
                  Historique de mes observations ({state.sightings.length})
                </h2>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setOnlyWithPhotos((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${
                      onlyWithPhotos
                        ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                        : 'border-stone bg-parchment text-ink-muted hover:text-ink dark:border-night-border dark:bg-night-elevated'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Album photos
                  </button>
                  {geoCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setTab('map')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-glacier hover:underline dark:text-sky-300"
                    >
                      <MapIcon className="h-3.5 w-3.5" />
                      Carte ({geoCount})
                    </button>
                  )}
                </div>
              </div>
              {state.sightings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-deep p-10 text-center text-sm text-ink-muted dark:border-night-border dark:text-night-muted">
                  Votre carnet est encore vierge. Consignez votre première observation à gauche ou
                  directement depuis la fiche d’une espèce.
                </div>
              ) : (
                <div className="space-y-2">
                  {(onlyWithPhotos ? state.sightings.filter((s) => Boolean(s.photoUrl)) : state.sightings).map((s) => {
                    const b = byId.get(s.birdId);
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-stone bg-parchment/60 px-4 py-3 text-xs dark:border-night-border dark:bg-night-elevated"
                      >
                        {s.photoUrl && (
                          <button
                            type="button"
                            onClick={() => setLightboxPhoto(s.photoUrl || null)}
                            className="h-12 w-14 shrink-0 overflow-hidden rounded-md border border-stone/80"
                          >
                            <img src={s.photoUrl} alt={b?.frenchName || s.birdId} className="h-full w-full object-cover" />
                          </button>
                        )}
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
                            {typeof s.lat === 'number' && typeof s.lng === 'number' && (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                                GPS {s.lat.toFixed(3)}, {s.lng.toFixed(3)}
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

      {/* 2. CARTE PERSONNELLE */}
      {tab === 'map' && (
        <div className="rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink dark:text-night-ink">
                Carte de mes observations
              </h2>
              <p className="text-xs text-ink-muted dark:text-night-muted">
                Points GPS filtrés par classe animale sur fond topographique OpenTopoMap.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => exportSightingsGpx(state.sightings, byId)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold hover:border-glacier dark:border-night-border dark:bg-night-elevated"
              >
                <Download className="h-3.5 w-3.5" /> GPX
              </button>
              <button
                type="button"
                onClick={() => exportSightingsGeoJson(state.sightings, byId)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone bg-parchment px-2.5 py-1.5 text-xs font-semibold hover:border-glacier dark:border-night-border dark:bg-night-elevated"
              >
                <Download className="h-3.5 w-3.5" /> GeoJSON
              </button>
            </div>
          </div>
          <Suspense
            fallback={
              <div className="flex h-[420px] items-center justify-center gap-2 text-xs text-ink-muted">
                <Loader2 className="h-5 w-5 animate-spin text-pine" />
                Chargement de la carte...
              </div>
            }
          >
            <PersonalSightingsMap
              sightings={state.sightings}
              byId={byId}
              onOpenSpecies={(id) => openBirdDetail(id)}
            />
          </Suspense>
        </div>
      )}

      {/* 2b. ÉCUSSONS DE PARCS NATIONAUX */}
      {tab === 'crests' && <ParkBadgesPanel birds={birds} byId={byId} />}

      {/* 3. TRACES SVG, CLÉS & ANATOMIE */}
      {tab === 'anatomy' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAnatomySub('guides')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                anatomySub === 'guides'
                  ? 'bg-pine text-white dark:bg-emerald-700'
                  : 'border border-stone bg-card text-ink dark:border-night-border dark:bg-night-card dark:text-night-ink'
              }`}
            >
              Clés mémo Faune (Vipère/Couleuvre, Chamois/Bouquetin)
            </button>
            <button
              type="button"
              onClick={() => setAnatomySub('bird_svg')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                anatomySub === 'bird_svg'
                  ? 'bg-pine text-white dark:bg-emerald-700'
                  : 'border border-stone bg-card text-ink dark:border-night-border dark:bg-night-card dark:text-night-ink'
              }`}
            >
              Topographie d’un oiseau (16 zones)
            </button>
            {onOpenTracking ? (
              <button
                type="button"
                onClick={onOpenTracking}
                className="rounded-lg border border-pine/35 px-3.5 py-2 text-xs font-medium text-pine hover:bg-pine-soft dark:border-emerald-700 dark:text-emerald-300"
              >
                Ouvrir Pistage, Affût &amp; Empreintes →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAnatomySub('tracks')}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  anatomySub === 'tracks'
                    ? 'bg-pine text-white dark:bg-emerald-700'
                    : 'border border-stone bg-card text-ink dark:border-night-border dark:bg-night-card dark:text-night-ink'
                }`}
              >
                Empreintes (17 planches)
              </button>
            )}
          </div>

          {anatomySub === 'tracks' && <TracksGuide birds={birds} />}

          {anatomySub === 'guides' && (
            <div className="space-y-5">
              {FAUNA_FIELD_GUIDES.map((g) => (
                <div
                  key={g.id}
                  className="overflow-hidden rounded-2xl border border-stone bg-card p-5 shadow-xs dark:border-night-border dark:bg-night-card"
                >
                  <h2 className="font-display text-xl font-semibold text-ink dark:text-night-ink">
                    {g.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted dark:text-night-muted">{g.subtitle}</p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-stone bg-parchment/80 dark:border-night-border dark:bg-night-elevated">
                          {g.columns.map((col) => (
                            <th key={col} className="px-3 py-2.5 font-semibold text-ink dark:text-night-ink">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {g.rows.map((row, ri) => (
                          <tr key={ri} className="border-b border-stone/60 last:border-0 dark:border-night-border/60">
                            {row.map((cell, ci) => (
                              <td
                                key={ci}
                                className={`px-3 py-2.5 ${
                                  ci === 0 ? 'font-semibold text-pine dark:text-emerald-300' : 'text-ink/90 dark:text-night-ink/90'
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
          )}

          {anatomySub === 'bird_svg' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-stone bg-card p-5 lg:col-span-7 dark:border-night-border dark:bg-night-card">
                <h2 className="mb-1 font-display text-xl font-semibold text-ink dark:text-night-ink">
                  Topographie d’un oiseau (cliquez sur un point)
                </h2>
                <p className="mb-4 text-xs text-ink-muted dark:text-night-muted">
                  Les 16 zones anatomiques indispensables pour lire les guides ornithologiques.
                </p>
                <div className="relative overflow-hidden rounded-2xl border border-stone bg-[#f2efe8] dark:border-night-border dark:bg-[#16201c]">
                  <svg viewBox="0 0 100 90" className="h-auto w-full select-none" role="img" aria-label="Diagramme anatomique d'un oiseau">
                    <path d="M20 79 Q55 77 92 80" stroke="#7c6348" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                    <path d="M47 64 L49 77 M45 77 L53 77 M54 62 L57 77 M54 77 L61 77" stroke="#5a4938" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                    <path d="M30 43 L6 48 L8 53 L33 49 Z" fill="#4f645c" />
                    <path d="M27 42 C32 30, 50 26, 61 24 C67 16, 77 18, 79 28 C80 34, 77 42, 71 49 C64 60, 48 66, 36 58 C29 53, 25 48, 27 42 Z" fill="#a6b3ab" stroke="#394d45" strokeWidth="1" />
                    <path d="M27 45 C36 37, 50 37, 58 43 C54 50, 41 53, 28 49 Z" fill="#6e7e77" stroke="#394d45" strokeWidth="0.7" />
                    <path d="M62 41 C68 41, 71 47, 63 56 C56 61, 46 61, 42 56 C52 54, 58 48, 62 41 Z" fill="#d8cfc0" opacity="0.85" />
                    <path d="M78 27 L88 31 L78 34 Z" fill="#d98a2b" stroke="#5a3b12" strokeWidth="0.6" />
                    <path d="M66 24 Q72 21 76 25" stroke="#ffffff" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                    <circle cx="72" cy="27" r="1.8" fill="#18211e" />
                    <circle cx="72.6" cy="26.4" r="0.5" fill="#ffffff" />
                    {ANATOMY_ZONES.map((z, idx) => {
                      const active = z.id === selectedZoneId;
                      return (
                        <g key={z.id} onClick={() => setSelectedZoneId(z.id)} className="cursor-pointer">
                          <circle cx={z.x} cy={z.y} r={active ? 3.5 : 2.5} fill={active ? '#c97a1b' : '#1f5c4a'} stroke="#ffffff" strokeWidth="0.9" />
                          <text x={z.x} y={z.y + 0.9} textAnchor="middle" fontSize="2.2" fontWeight="700" fill="#ffffff">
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

      {/* 4. GLOSSAIRE & STATUTS UICN */}
      {tab === 'glossary' && (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Rechercher un terme naturaliste..."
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

          <div className="rounded-2xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card">
            <h2 className="mb-3 font-display text-xl font-semibold text-ink dark:text-night-ink">
              Guide des catégories de la Liste Rouge UICN
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {['EX', 'RE', 'CR', 'EN', 'VU', 'NT', 'LC', 'DD', 'NA'].map((code) => {
                const m = IUCN_META[code];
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

      {/* Photo lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            className="absolute top-4 right-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxPhoto}
            alt="Photo d'observation"
            className="max-h-[90vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

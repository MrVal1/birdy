import React, { useEffect, useState } from 'react';
import { ExternalLink, Loader2, MapPin, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { Bird, InatSound } from '../types/bird';
import { fetchInatSounds } from '../services/liveApis';

interface AudioPlayerProps {
  bird: Bird;
  compact?: boolean;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ bird, compact = false }) => {
  const [sounds, setSounds] = useState<InatSound[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioEl] = useState(() => new Audio());
  const [progress, setProgress] = useState(0);

  const xenoUrl = `https://xeno-canto.org/species/${bird.scientificName.replace(/\s+/g, '-')}`;

  useEffect(() => {
    let cancelled = false;
    setSounds([]);
    setError(null);
    setPlayingId(null);
    audioEl.pause();

    if (!bird.inatId) return;

    setLoading(true);
    fetchInatSounds(bird.inatId)
      .then((res) => {
        if (!cancelled) setSounds(res);
      })
      .catch(() => {
        if (!cancelled) setError('Impossible de charger les enregistrements audio pour le moment.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      audioEl.pause();
    };
  }, [bird.inatId, audioEl]);

  useEffect(() => {
    const onTime = () => {
      if (audioEl.duration > 0) {
        setProgress((audioEl.currentTime / audioEl.duration) * 100);
      }
    };
    const onEnded = () => {
      setPlayingId(null);
      setProgress(0);
    };
    audioEl.addEventListener('timeupdate', onTime);
    audioEl.addEventListener('ended', onEnded);
    return () => {
      audioEl.removeEventListener('timeupdate', onTime);
      audioEl.removeEventListener('ended', onEnded);
      audioEl.pause();
    };
  }, [audioEl]);

  const togglePlay = (s: InatSound) => {
    if (playingId === s.id) {
      audioEl.pause();
      setPlayingId(null);
    } else {
      audioEl.src = s.url;
      setProgress(0);
      audioEl.play().catch(() => setError('Lecture audio bloquée par le navigateur.'));
      setPlayingId(s.id);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-stone bg-parchment/60 p-4 text-xs text-ink-muted dark:border-night-border dark:bg-night-elevated dark:text-night-muted">
        <Loader2 className="h-4 w-4 animate-spin text-pine dark:text-emerald-400" />
        Recherche des enregistrements de terrain (iNaturalist)...
      </div>
    );
  }

  if (!bird.inatId || sounds.length === 0) {
    return (
      <div className="rounded-xl border border-stone bg-parchment/60 p-4 dark:border-night-border dark:bg-night-elevated">
        <div className="flex items-start gap-2.5">
          <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted dark:text-night-muted" />
          <div className="space-y-2 text-xs text-ink-muted dark:text-night-muted">
            <p>
              {error || 'Aucun enregistrement audio direct trouvé sur iNaturalist pour cette espèce.'}
            </p>
            <a
              href={xenoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-pine px-3 py-1.5 font-semibold text-white hover:bg-pine-dark dark:bg-emerald-700"
            >
              Écouter sur Xeno-canto
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  const list = compact ? sounds.slice(0, 1) : sounds;

  return (
    <div className="space-y-2.5">
      {list.map((s, idx) => {
        const isPlaying = playingId === s.id;
        return (
          <div
            key={s.id}
            className="flex flex-col gap-2 rounded-xl border border-stone bg-parchment/70 p-3 transition-colors dark:border-night-border dark:bg-night-elevated"
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => togglePlay(s)}
                aria-label={isPlaying ? 'Mettre en pause' : 'Écouter cet enregistrement'}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                  isPlaying
                    ? 'bg-ochre text-white'
                    : 'bg-pine text-white hover:bg-pine-dark dark:bg-emerald-700'
                }`}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink dark:text-night-ink">
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Volume2 className="h-3.5 w-3.5 text-pine dark:text-emerald-400" />
                    Enregistrement #{idx + 1}
                  </span>
                  {s.date && (
                    <span className="shrink-0 font-mono text-[10px] font-normal text-ink-muted dark:text-night-muted">
                      {s.date}
                    </span>
                  )}
                </div>

                {/* Progress bar */}
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone dark:bg-night-border">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      isPlaying ? 'bg-ochre' : 'bg-pine/40'
                    }`}
                    style={{ width: `${isPlaying ? progress : 0}%` }}
                  />
                </div>

                {!compact && (
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-ink-muted dark:text-night-muted">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {s.place}
                    </span>
                    <a
                      href={s.obsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 underline decoration-dotted hover:text-pine dark:hover:text-emerald-300"
                    >
                      {s.attribution} ({s.license})
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {!compact && (
        <div className="pt-1">
          <a
            href={xenoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-pine hover:underline dark:text-emerald-400"
          >
            Explorer tous les sonagrammes et variantes de cris sur Xeno-canto
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};

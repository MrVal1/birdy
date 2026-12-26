import React, { useEffect, useRef, useState } from 'react';
import { Activity, ExternalLink, Loader2, MapPin, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { Bird, InatSound } from '../types/bird';
import { fetchInatSounds } from '../services/liveApis';

interface AudioPlayerProps {
  bird: Bird;
  compact?: boolean;
  showSpectrogram?: boolean;
}

/** Palette naturaliste sobre pour le spectrogramme (parchemin -> pin -> ocre -> terre cuite) */
function intensityToRgb(v: number): [number, number, number] {
  if (v < 18) return [242, 239, 232];
  if (v < 90) {
    const t = (v - 18) / 72;
    return [
      Math.round(242 - t * 170),
      Math.round(239 - t * 115),
      Math.round(232 - t * 125),
    ];
  }
  if (v < 175) {
    const t = (v - 90) / 85;
    return [
      Math.round(72 - t * 41),
      Math.round(124 - t * 32),
      Math.round(107 - t * 33),
    ];
  }
  const t = (v - 175) / 80;
  return [
    Math.round(31 + t * 165),
    Math.round(92 + t * 18),
    Math.round(74 - t * 46),
  ];
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  bird,
  compact = false,
  showSpectrogram = !compact,
}) => {
  const [sounds, setSounds] = useState<InatSound[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [specStatus, setSpecStatus] = useState<'idle' | 'active' | 'cors_fallback'>('idle');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceConnectedRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const xenoUrl = `https://xeno-canto.org/species/${bird.scientificName.replace(/\s+/g, '-')}`;

  const stopAllAudio = () => {
    audioRef.current?.pause();
    fallbackAudioRef.current?.pause();
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    const a1 = new Audio();
    a1.crossOrigin = 'anonymous';
    const a2 = new Audio();
    audioRef.current = a1;
    fallbackAudioRef.current = a2;

    const bind = (el: HTMLAudioElement) => {
      const onTime = () => {
        if (el.duration > 0) setProgress((el.currentTime / el.duration) * 100);
      };
      const onEnded = () => {
        setPlayingId(null);
        setProgress(0);
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
      el.addEventListener('timeupdate', onTime);
      el.addEventListener('ended', onEnded);
      return () => {
        el.removeEventListener('timeupdate', onTime);
        el.removeEventListener('ended', onEnded);
      };
    };

    const u1 = bind(a1);
    const u2 = bind(a2);

    return () => {
      u1();
      u2();
      stopAllAudio();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
      analyserRef.current = null;
      sourceConnectedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setSounds([]);
    setError(null);
    setPlayingId(null);
    setSpecStatus('idle');
    stopAllAudio();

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
      stopAllAudio();
    };
  }, [bird.inatId]);

  const startSpectrogramLoop = () => {
    const analyser = analyserRef.current;
    const canvas = canvasRef.current;
    if (!analyser || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bins = analyser.frequencyBinCount;
    const data = new Uint8Array(bins);
    // Afficher 0 -> ~10 kHz (~45% des bins à 44.1 kHz)
    const usableBins = Math.max(32, Math.floor(bins * 0.48));

    const draw = () => {
      if (!analyserRef.current || !canvasRef.current) return;
      const w = canvas.width;
      const h = canvas.height;
      analyser.getByteFrequencyData(data);

      ctx.drawImage(canvas, -2, 0);

      for (let y = 0; y < h; y++) {
        const binIdx = Math.min(usableBins - 1, Math.floor(((h - 1 - y) / h) * usableBins));
        const val = data[binIdx];
        const [r, g, b] = intensityToRgb(val);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(w - 2, y, 2, 1);
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    ctx.fillStyle = '#f2efe8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(draw);
  };

  const ensureWebAudio = (): boolean => {
    if (!showSpectrogram || !audioRef.current) return false;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      if (!sourceConnectedRef.current) {
        const source = audioCtxRef.current.createMediaElementSource(audioRef.current);
        const analyser = audioCtxRef.current.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.45;
        source.connect(analyser);
        analyser.connect(audioCtxRef.current.destination);
        analyserRef.current = analyser;
        sourceConnectedRef.current = true;
      }
      return true;
    } catch {
      return false;
    }
  };

  const togglePlay = async (s: InatSound) => {
    if (playingId === s.id) {
      stopAllAudio();
      setPlayingId(null);
      return;
    }

    stopAllAudio();
    setError(null);
    setProgress(0);
    setPlayingId(s.id);

    const primary = audioRef.current;
    const fallback = fallbackAudioRef.current;
    if (!primary || !fallback) return;

    if (showSpectrogram) {
      const webAudioOk = ensureWebAudio();
      primary.src = s.url;
      try {
        await primary.play();
        if (webAudioOk) {
          setSpecStatus('active');
          startSpectrogramLoop();
        }
        return;
      } catch {
        primary.pause();
        setSpecStatus('cors_fallback');
      }
    }

    fallback.src = s.url;
    fallback.play().catch(() => {
      setError('Lecture audio bloquée par le navigateur.');
      setPlayingId(null);
    });
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-stone bg-parchment/60 p-4 text-xs text-ink-muted dark:border-night-border dark:bg-night-elevated dark:text-night-muted">
        <Loader2 className="h-4 w-4 animate-spin text-pine dark:text-emerald-400" />
        Recherche des enregistrements de terrain (iNaturalist)…
      </div>
    );
  }

  if (!bird.inatId || sounds.length === 0) {
    return (
      <div className="rounded-lg border border-stone bg-parchment/60 p-4 dark:border-night-border dark:bg-night-elevated">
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-pine px-3 py-1.5 font-medium text-white hover:bg-pine-dark dark:bg-emerald-700"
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
      {showSpectrogram && (
        <div className="rounded-lg border border-stone bg-[#f2efe8] p-2.5 dark:border-night-border dark:bg-night-elevated">
          <div className="mb-1.5 flex items-center justify-between text-[10px] text-ink-muted dark:text-night-muted">
            <span className="inline-flex items-center gap-1 font-medium uppercase tracking-wider text-pine dark:text-emerald-400">
              <Activity className="h-3 w-3" />
              Spectrogramme temps réel (0 – 10 kHz)
            </span>
            <span className="font-mono">
              {specStatus === 'active' && playingId
                ? 'Analyse Web Audio active'
                : specStatus === 'cors_fallback'
                ? 'Spectrogramme indisponible (CORS) · lecture active'
                : 'Lancez un enregistrement'}
            </span>
          </div>
          <div className="relative overflow-hidden rounded border border-stone/80 dark:border-night-border">
            <canvas
              ref={canvasRef}
              width={560}
              height={92}
              className="block h-[84px] w-full bg-[#f2efe8]"
            />
            <div className="pointer-events-none absolute top-1 left-1.5 flex h-[76px] flex-col justify-between font-mono text-[9px] text-ink-muted/80">
              <span>8 kHz</span>
              <span>4 kHz</span>
              <span>1 kHz</span>
            </div>
          </div>
        </div>
      )}

      {list.map((s, idx) => {
        const isPlaying = playingId === s.id;
        return (
          <div
            key={s.id}
            className="flex flex-col gap-2 rounded-lg border border-stone bg-parchment/70 p-3 transition-colors dark:border-night-border dark:bg-night-elevated"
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
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink dark:text-night-ink">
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

      {error && <p className="text-xs text-[#8c3b32] dark:text-red-300">{error}</p>}

      {!compact && (
        <div className="pt-1">
          <a
            href={xenoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-pine hover:underline dark:text-emerald-400"
          >
            Explorer tous les sonagrammes sur Xeno-canto
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};

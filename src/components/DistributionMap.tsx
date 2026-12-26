import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, Mountain, Map as MapIcon } from 'lucide-react';
import type { Bird } from '../types/bird';

interface DistributionMapProps {
  bird: Bird;
}

const FRANCE_CENTER: [number, number] = [46.5, 2.8];
const ALPS_CENTER: [number, number] = [45.4, 6.6];

export const DistributionMap: React.FC<DistributionMapProps> = ({ bird }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const [basemap, setBasemap] = useState<'topo' | 'voyager'>('topo');

  useEffect(() => {
    if (!containerRef.current || !bird.inatId) return;

    const map = L.map(containerRef.current, {
      center: bird.alpineTier === 'specialiste' ? ALPS_CENTER : FRANCE_CENTER,
      zoom: bird.alpineTier === 'specialiste' ? 8 : 6,
      scrollWheelZoom: false,
      attributionControl: true,
    });
    mapRef.current = map;

    const baseUrl =
      basemap === 'topo'
        ? 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    baseLayerRef.current = L.tileLayer(baseUrl, {
      maxZoom: 14,
      opacity: 0.92,
      attribution:
        basemap === 'topo'
          ? '© OpenTopoMap © OSM'
          : '© CARTO © OSM',
    }).addTo(map);

    // Couche observations iNaturalist (heatmap officielle)
    L.tileLayer(
      `https://api.inaturalist.org/v1/colored_heatmap/{z}/{x}/{y}.png?taxon_id=${bird.inatId}&color=%23d97706`,
      {
        maxZoom: 14,
        opacity: 0.78,
        attribution: '© iNaturalist',
      }
    ).addTo(map);

    // Fix resize inside modal
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
    };
  }, [bird.inatId, bird.alpineTier]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
    }
    const baseUrl =
      basemap === 'topo'
        ? 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    baseLayerRef.current = L.tileLayer(baseUrl, {
      maxZoom: 14,
      opacity: 0.92,
      attribution: basemap === 'topo' ? '© OpenTopoMap © OSM' : '© CARTO © OSM',
    }).addTo(map);
    baseLayerRef.current.bringToBack();
  }, [basemap]);

  const flyToFrance = () => mapRef.current?.setView(FRANCE_CENTER, 6, { animate: true });
  const flyToAlps = () => mapRef.current?.setView(ALPS_CENTER, 8, { animate: true });

  if (!bird.inatId) {
    return (
      <div className="rounded-2xl border border-stone bg-parchment/60 p-6 text-center text-sm text-ink-muted dark:border-night-border dark:bg-night-elevated dark:text-night-muted">
        Aucune couche cartographique interactive iNaturalist n’est encore disponible pour ce taxon
        (espèce très rare ou révision taxonomique récente).
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={flyToFrance}
            className="inline-flex items-center gap-1 rounded-lg border border-stone bg-card px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated dark:text-night-ink"
          >
            <MapIcon className="h-3.5 w-3.5 text-pine dark:text-emerald-400" />
            Vue France
          </button>
          <button
            type="button"
            onClick={flyToAlps}
            className="inline-flex items-center gap-1 rounded-lg border border-glacier/30 bg-glacier-soft px-2.5 py-1.5 text-xs font-semibold text-glacier hover:bg-glacier hover:text-white dark:bg-sky-950/60 dark:text-sky-200"
          >
            <Mountain className="h-3.5 w-3.5" />
            Zoom Alpes
          </button>
        </div>

        <button
          type="button"
          onClick={() => setBasemap((b) => (b === 'topo' ? 'voyager' : 'topo'))}
          className="inline-flex items-center gap-1 rounded-lg border border-stone bg-card px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink dark:border-night-border dark:bg-night-elevated dark:text-night-muted"
        >
          <Layers className="h-3.5 w-3.5" />
          Fond : {basemap === 'topo' ? 'Relief Topo' : 'Carte Claire'}
        </button>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-stone dark:border-night-border">
        <div ref={containerRef} className="h-[340px] w-full sm:h-[380px]" />
        <div className="pointer-events-none absolute right-2.5 bottom-7 z-[400] rounded-lg bg-white/90 px-2.5 py-1 text-[10px] font-medium text-ink shadow-sm backdrop-blur-xs dark:bg-zinc-900/90 dark:text-zinc-100">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-amber-600" />
          Observations vérifiées iNaturalist
        </div>
      </div>
    </div>
  );
};

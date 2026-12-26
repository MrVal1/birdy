import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPin, Layers } from 'lucide-react';
import type { AnimalClass, Bird, FieldSighting } from '../types/bird';
import { ANIMAL_CLASS_META } from '../data/constants';

interface PersonalSightingsMapProps {
  sightings: FieldSighting[];
  byId: Map<string, Bird>;
  onOpenSpecies: (birdId: string) => void;
}

const CLASS_HEX: Record<AnimalClass, string> = {
  oiseau: '#1f5c4a',
  mammifere: '#92400e',
  reptile: '#4d7c0f',
  amphibien: '#0369a1',
  poisson: '#0e7490',
  papillon: '#7e22ce',
};

export const PersonalSightingsMap: React.FC<PersonalSightingsMapProps> = ({
  sightings,
  byId,
  onOpenSpecies,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const [basemap, setBasemap] = useState<'topo' | 'voyager'>('topo');
  const [classFilter, setClassFilter] = useState<AnimalClass | ''>('');

  const geoSightings = useMemo(
    () =>
      sightings.filter((s) => {
        if (typeof s.lat !== 'number' || typeof s.lng !== 'number') return false;
        if (!classFilter) return true;
        return byId.get(s.birdId)?.animalClass === classFilter;
      }),
    [sightings, classFilter, byId]
  );

  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, {
      center: [45.5, 6.2],
      zoom: 7,
      scrollWheelZoom: false,
    });
    mapRef.current = map;
    baseLayerRef.current = L.tileLayer(
      'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      { maxZoom: 15, attribution: '© OpenTopoMap © OSM' }
    ).addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    const t = window.setTimeout(() => map.invalidateSize(), 180);
    return () => {
      window.clearTimeout(t);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
    const url =
      basemap === 'topo'
        ? 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    baseLayerRef.current = L.tileLayer(url, {
      maxZoom: 15,
      attribution: basemap === 'topo' ? '© OpenTopoMap © OSM' : '© CARTO © OSM',
    }).addTo(map);
    baseLayerRef.current.bringToBack();
  }, [basemap]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const coords: [number, number][] = [];
    for (const s of geoSightings) {
      const bird = byId.get(s.birdId);
      const color = bird ? CLASS_HEX[bird.animalClass] : '#1f5c4a';
      const marker = L.circleMarker([s.lat!, s.lng!], {
        radius: 9,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92,
      });

      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '180px';
      popupEl.innerHTML = `
        <div style="font-weight:700;font-size:13px;margin-bottom:2px;">${bird?.frenchName || s.birdId}</div>
        <div style="font-size:11px;color:#52615b;margin-bottom:4px;">${s.date} · ×${s.count}${s.altitudeM != null ? ` · ${s.altitudeM} m` : ''}</div>
        <div style="font-size:11px;margin-bottom:6px;">${s.location}${s.massif ? ` (${s.massif})` : ''}</div>
        ${s.notes ? `<div style="font-size:11px;font-style:italic;margin-bottom:6px;">${s.notes}</div>` : ''}
      `;
      if (bird) {
        const btn = document.createElement('button');
        btn.textContent = 'Voir la fiche →';
        btn.style.cssText =
          'font-size:11px;font-weight:600;color:#1f5c4a;cursor:pointer;background:none;border:0;padding:0;text-decoration:underline;';
        btn.onclick = () => onOpenSpecies(bird.id);
        popupEl.appendChild(btn);
      }

      marker.bindPopup(popupEl);
      marker.addTo(layer);
      coords.push([s.lat!, s.lng!]);
    }

    if (coords.length === 1) {
      map.setView(coords[0], 11, { animate: true });
    } else if (coords.length > 1) {
      map.fitBounds(L.latLngBounds(coords), { padding: [36, 36], maxZoom: 12 });
    }
  }, [geoSightings, byId, onOpenSpecies]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setClassFilter('')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              classFilter === ''
                ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-night-bg'
                : 'border-stone bg-card text-ink-muted dark:border-night-border dark:bg-night-card'
            }`}
          >
            Toutes ({sightings.filter((s) => typeof s.lat === 'number').length})
          </button>
          {(Object.keys(ANIMAL_CLASS_META) as AnimalClass[]).map((c) => {
            const cnt = sightings.filter(
              (s) => typeof s.lat === 'number' && byId.get(s.birdId)?.animalClass === c
            ).length;
            if (cnt === 0) return null;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setClassFilter(classFilter === c ? '' : c)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  classFilter === c
                    ? ANIMAL_CLASS_META[c].chipActiveClass
                    : 'border-stone bg-card text-ink-muted dark:border-night-border dark:bg-night-card'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CLASS_HEX[c] }} />
                {ANIMAL_CLASS_META[c].label} ({cnt})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setBasemap((b) => (b === 'topo' ? 'voyager' : 'topo'))}
          className="inline-flex items-center gap-1 rounded-lg border border-stone bg-card px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink dark:border-night-border dark:bg-night-card"
        >
          <Layers className="h-3.5 w-3.5" />
          Fond : {basemap === 'topo' ? 'Relief Topo' : 'Carte Claire'}
        </button>
      </div>

      {geoSightings.length === 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-ochre-soft/70 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-100">
          <MapPin className="h-4 w-4 shrink-0 text-ochre" />
          Aucune observation géolocalisée pour le moment. Utilisez le bouton « Ma position GPS » ou saisissez des coordonnées lors de l’ajout !
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-stone dark:border-night-border">
        <div ref={containerRef} className="h-[400px] w-full sm:h-[460px]" />
      </div>
    </div>
  );
};

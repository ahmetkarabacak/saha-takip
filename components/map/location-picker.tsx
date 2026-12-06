'use client';

import { useEffect, useRef, useState } from 'react';
import maplibregl, { type Map as MLMap, type Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapPin } from 'lucide-react';
import { getMapStyle, ISTANBUL_CENTER } from './map-style';

/** Haritaya tıklayarak konum seçme; lat/lng elle de girilebilir. */
export function LocationPicker({
  lat,
  lng,
  onChange,
}: {
  lat: number | null;
  lng: number | null;
  onChange: (lat: number, lng: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const center: [number, number] = lat && lng ? [lng, lat] : ISTANBUL_CENTER;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getMapStyle(),
      center,
      zoom: lat && lng ? 15 : 10.5,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    const marker = new maplibregl.Marker({ color: '#f59e0b', draggable: true }).setLngLat(center);
    if (lat && lng) marker.addTo(map);
    markerRef.current = marker;

    const place = (lngLat: { lng: number; lat: number }) => {
      marker.setLngLat(lngLat).addTo(map);
      onChangeRef.current(Math.round(lngLat.lat * 1e6) / 1e6, Math.round(lngLat.lng * 1e6) / 1e6);
    };

    map.on('click', (e) => place(e.lngLat));
    marker.on('dragend', () => place(marker.getLngLat()));

    map.on('load', () => setReady(true));
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dışarıdan (elle girilen lat/lng) senkron
  useEffect(() => {
    if (!ready || !mapRef.current || !markerRef.current) return;
    if (lat && lng) {
      markerRef.current.setLngLat([lng, lat]).addTo(mapRef.current);
      mapRef.current.flyTo({ center: [lng, lat], zoom: 15, duration: 500 });
    }
  }, [lat, lng, ready]);

  return (
    <div className="space-y-2">
      <div ref={containerRef} className="h-56 w-full overflow-hidden rounded-xl border border-slate-700" />
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 flex items-center gap-1 text-[11px] text-slate-400">
            <MapPin className="h-3 w-3" /> Enlem
          </span>
          <input
            type="number"
            step="0.000001"
            value={lat ?? ''}
            onChange={(e) => onChange(Number(e.target.value), lng ?? ISTANBUL_CENTER[0])}
            placeholder="41.0082"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Boylam</span>
          <input
            type="number"
            step="0.000001"
            value={lng ?? ''}
            onChange={(e) => onChange(lat ?? ISTANBUL_CENTER[1], Number(e.target.value))}
            placeholder="28.9784"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200"
          />
        </label>
      </div>
      <p className="text-[10px] text-slate-500">
        Binanın konumuna haritada tıklayın veya işaretçiyi sürükleyin — otomatik atama bu
        konumdan mesafe hesaplar.
      </p>
    </div>
  );
}

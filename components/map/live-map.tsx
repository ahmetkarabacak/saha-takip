'use client';

import { useEffect, useRef } from 'react';
import maplibregl, { type Map as MLMap, type Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { FALLBACK_STYLE, getMapStyle, ISTANBUL_CENTER } from './map-style';
import { STATUS_LABEL, TECH_STATUS_HEX, TECH_STATUS_LABEL, type TechnicianStatus, type WorkOrderStatus } from '@/lib/constants';
import { timeAgo } from '@/lib/utils';

export type MapTechnician = {
  id: string;
  full_name: string;
  status: TechnicianStatus;
  lat: number | null;
  lng: number | null;
  last_location_at: string | null;
  open_jobs: number | null;
  active_wo_number: string | null;
  vehicle_plate?: string | null;
};

export type MapJob = {
  id: string;
  wo_number: string | null;
  title: string;
  site_name: string | null;
  site_lat: number | null;
  site_lng: number | null;
  priority: string;
  status: string;
  type: string;
  technician_name?: string | null;
};

function techMarkerEl(t: MapTechnician) {
  const el = document.createElement('div');
  const color = TECH_STATUS_HEX[t.status] ?? '#64748b';
  const short = t.full_name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('');
  el.style.cssText = `
    width:34px;height:34px;border-radius:50%;
    background:${color};border:2.5px solid #0b1120;
    box-shadow:0 0 0 2px ${color}55, 0 4px 12px rgba(0,0,0,.55);
    display:flex;align-items:center;justify-content:center;
    color:#0b1120;font:700 12px/1 Inter,sans-serif;cursor:pointer;`;
  el.textContent = short;
  return el;
}

function jobMarkerEl(j: MapJob) {
  const el = document.createElement('div');
  const critical = j.priority === 'critical' || j.type === 'entrapment';
  const color = critical ? '#ef4444' : j.priority === 'high' ? '#f97316' : '#38bdf8';
  el.style.cssText = `
    width:26px;height:26px;border-radius:7px;
    background:${color}22;border:2px solid ${color};
    display:flex;align-items:center;justify-content:center;cursor:pointer;
    box-shadow:0 3px 10px rgba(0,0,0,.5);`;
  el.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:${color};display:block"></span>`;
  if (critical) el.classList.add('critical-pulse');
  return el;
}

export function LiveMap({
  technicians = [],
  jobs = [],
  className,
  onSelectTechnician,
  onSelectJob,
  focus,
}: {
  technicians?: MapTechnician[];
  jobs?: MapJob[];
  className?: string;
  onSelectTechnician?: (id: string) => void;
  onSelectJob?: (id: string) => void;
  focus?: [number, number] | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const techMarkers = useRef<Map<string, Marker>>(new Map());
  const jobMarkers = useRef<Map<string, Marker>>(new Map());
  const fitted = useRef(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getMapStyle(),
      center: ISTANBUL_CENTER,
      zoom: 10.2,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    // Vektör altlık ulaşılamazsa raster altlığa düş
    let fellBack = false;
    map.on('error', (e) => {
      const message = String((e as { error?: Error }).error?.message ?? '');
      if (fellBack || !/style|sprite|glyph|tiles\.openfreemap|api\.mapbox/i.test(message)) return;
      fellBack = true;
      map.setStyle(FALLBACK_STYLE);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      techMarkers.current.clear();
      jobMarkers.current.clear();
    };
  }, []);

  // Teknisyen imleçleri
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const seen = new Set<string>();

    for (const t of technicians) {
      if (t.lat == null || t.lng == null) continue;
      seen.add(t.id);
      const existing = techMarkers.current.get(t.id);
      const popupHtml = `
        <div style="min-width:180px">
          <div style="font-weight:700;font-size:13px;margin-bottom:4px">${t.full_name}</div>
          <div style="font-size:11px;color:#94a3b8">${TECH_STATUS_LABEL[t.status]} · ${
            t.open_jobs ?? 0
          } açık iş</div>
          ${
            t.active_wo_number
              ? `<div style="font-size:11px;color:#fbbf24;margin-top:3px">Aktif: ${t.active_wo_number}</div>`
              : ''
          }
          ${
            t.vehicle_plate
              ? `<div style="font-size:11px;color:#64748b;margin-top:3px">${t.vehicle_plate}</div>`
              : ''
          }
          <div style="font-size:10px;color:#64748b;margin-top:5px">Konum: ${timeAgo(
            t.last_location_at
          )}</div>
        </div>`;

      if (existing) {
        existing.setLngLat([t.lng, t.lat]);
        existing.getPopup()?.setHTML(popupHtml);
        const el = existing.getElement();
        el.style.background = TECH_STATUS_HEX[t.status] ?? '#64748b';
      } else {
        const marker = new maplibregl.Marker({ element: techMarkerEl(t) })
          .setLngLat([t.lng, t.lat])
          .setPopup(new maplibregl.Popup({ offset: 20 }).setHTML(popupHtml))
          .addTo(map);
        marker.getElement().addEventListener('click', () => onSelectTechnician?.(t.id));
        techMarkers.current.set(t.id, marker);
      }
    }

    for (const [id, marker] of techMarkers.current) {
      if (!seen.has(id)) {
        marker.remove();
        techMarkers.current.delete(id);
      }
    }
  }, [technicians, onSelectTechnician]);

  // İş emri imleçleri
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const seen = new Set<string>();

    for (const j of jobs) {
      if (j.site_lat == null || j.site_lng == null) continue;
      seen.add(j.id);
      const assigned = !!j.technician_name;
      const popupHtml = `
        <div style="min-width:190px">
          <div style="font-size:10px;color:#fbbf24;font-weight:600">${j.wo_number ?? ''}</div>
          <div style="font-weight:700;font-size:13px;margin:3px 0">${j.title}</div>
          <div style="font-size:11px;color:#94a3b8">${j.site_name ?? ''}</div>
          <div style="margin-top:6px;padding-top:6px;border-top:1px solid #1e293b;font-size:11px;display:flex;align-items:center;gap:5px">
            <span style="color:${assigned ? '#e2e8f0' : '#f59e0b'}">${
              assigned ? '👤 ' + j.technician_name : 'Atanmadı'
            }</span>
            <span style="color:#64748b">· ${STATUS_LABEL[j.status as WorkOrderStatus] ?? j.status}</span>
          </div>
        </div>`;
      const existing = jobMarkers.current.get(j.id);
      if (existing) {
        existing.setLngLat([j.site_lng, j.site_lat]);
        existing.getPopup()?.setHTML(popupHtml);
      } else {
        const marker = new maplibregl.Marker({ element: jobMarkerEl(j) })
          .setLngLat([j.site_lng, j.site_lat])
          .setPopup(new maplibregl.Popup({ offset: 16 }).setHTML(popupHtml))
          .addTo(map);
        marker.getElement().addEventListener('click', () => onSelectJob?.(j.id));
        jobMarkers.current.set(j.id, marker);
      }
    }

    for (const [id, marker] of jobMarkers.current) {
      if (!seen.has(id)) {
        marker.remove();
        jobMarkers.current.delete(id);
      }
    }
  }, [jobs, onSelectJob]);

  // İlk yüklemede tüm noktaları kadraja al
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fitted.current) return;
    const points: [number, number][] = [
      ...technicians.filter((t) => t.lat && t.lng).map((t) => [t.lng!, t.lat!] as [number, number]),
      ...jobs
        .filter((j) => j.site_lat && j.site_lng)
        .map((j) => [j.site_lng!, j.site_lat!] as [number, number]),
    ];
    if (points.length < 2) return;
    const bounds = points.reduce(
      (b, p) => b.extend(p),
      new maplibregl.LngLatBounds(points[0], points[0])
    );
    map.fitBounds(bounds, { padding: 70, maxZoom: 13, duration: 700 });
    fitted.current = true;
  }, [technicians, jobs]);

  // Dışarıdan odaklama
  useEffect(() => {
    if (!focus || !mapRef.current) return;
    mapRef.current.flyTo({ center: focus, zoom: 14.5, duration: 900 });
  }, [focus]);

  return <div ref={containerRef} className={className} />;
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cache, enqueue, listQueue, queueCount, type QueueItem } from '@/lib/offline/db';
import { flushQueue, startAutoSync } from '@/lib/offline/sync';
import { uuid } from '@/lib/utils';
import type { WorkOrderStatus } from '@/lib/constants';

export type TechJob = {
  id: string;
  wo_number: string | null;
  title: string;
  description: string | null;
  type: string;
  status: WorkOrderStatus;
  priority: string;
  customer_name: string | null;
  site_name: string | null;
  site_address: string | null;
  site_lat: number | null;
  site_lng: number | null;
  entrance_code: string | null;
  key_note: string | null;
  site_contact_name: string | null;
  site_contact_phone: string | null;
  elevator_code: string | null;
  elevator_brand: string | null;
  elevator_model: string | null;
  elevator_type: string | null;
  drive_type: string | null;
  stops: number | null;
  capacity_kg: number | null;
  control_panel_brand: string | null;
  inspection_label: string | null;
  scheduled_start: string | null;
  sla_due_at: string | null;
  sla_minutes_left: number | null;
  accepted_at: string | null;
  en_route_at: string | null;
  arrived_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  checklist: unknown;
  diagnosis: string | null;
  work_done: string | null;
  created_at: string;
  is_entrapment: boolean | null;
  entrapment_person_count: number | null;
};

const JOBS_KEY = 'jobs';
const MATERIALS_KEY = 'materials';
const STOCK_KEY = 'stock';

/** Kuyruktaki aksiyonları yerel iş durumuna uygular (iyimser güncelleme) */
function applyQueue(jobs: TechJob[], queue: QueueItem[]): TechJob[] {
  const byId = new Map(jobs.map((j) => [j.id, { ...j }]));
  for (const item of queue) {
    if (item.kind !== 'action') continue;
    const job = byId.get(item.workOrderId);
    if (!job) continue;
    switch (item.action) {
      case 'accept':
        job.status = 'accepted';
        job.accepted_at = job.accepted_at ?? item.occurredAt;
        break;
      case 'start_travel':
        job.status = 'en_route';
        job.en_route_at = job.en_route_at ?? item.occurredAt;
        break;
      case 'arrive':
        job.status = 'on_site';
        job.arrived_at = job.arrived_at ?? item.occurredAt;
        break;
      case 'start':
        job.status = 'in_progress';
        job.started_at = job.started_at ?? item.occurredAt;
        break;
      case 'complete':
        job.status = 'completed';
        job.completed_at = job.completed_at ?? item.occurredAt;
        break;
      case 'pause':
        job.status = 'awaiting_parts';
        break;
      case 'reject':
        job.status = 'pending';
        break;
    }
  }
  return Array.from(byId.values());
}

export function useTechnicianJobs(technicianId: string | null) {
  const supabase = createClient();
  const [jobs, setJobs] = useState<TechJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);

  const load = useCallback(async () => {
    const queue = await listQueue();

    // Önce cache'ten göster: uygulama anında açılsın
    const cached = await cache.getItem<TechJob[]>(JOBS_KEY);
    if (cached?.length) {
      setJobs(applyQueue(cached, queue));
      setLoading(false);
      setFromCache(true);
    }

    if (!technicianId || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      setLoading(false);
      return;
    }

    // Ağ koparsa istek reject edebilir; sahada bu asla ekranı kilitlememeli.
    try {
      const { data, error } = await supabase
        .from('v_work_orders')
        .select('*')
        .eq('assigned_technician_id', technicianId)
        .not('status', 'in', '(cancelled)')
        .order('created_at', { ascending: false })
        .limit(120);

      if (!error && data) {
        const rows = data as unknown as TechJob[];
        await cache.setItem(JOBS_KEY, rows);
        setJobs(applyQueue(rows, queue));
        setFromCache(false);
      } else if (error) {
        setFromCache(true);
      }
    } catch {
      // Bağlantı yok: cihazdaki son veriyle çalışmaya devam
      setFromCache(true);
    }
    setLoading(false);
  }, [supabase, technicianId]);

  useEffect(() => {
    load();
    const onChange = () => load();
    window.addEventListener('outbox:changed', onChange);
    window.addEventListener('online', onChange);

    const channel = technicianId
      ? supabase
          .channel('tech-jobs-' + technicianId)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'work_orders',
              filter: 'assigned_technician_id=eq.' + technicianId,
            },
            () => load()
          )
          .subscribe()
      : null;

    return () => {
      window.removeEventListener('outbox:changed', onChange);
      window.removeEventListener('online', onChange);
      if (channel) supabase.removeChannel(channel);
    };
  }, [load, supabase, technicianId]);

  /** Aksiyonu kuyruğa yazar; çevrimiçiyse hemen gönderir */
  const act = useCallback(
    async (
      workOrderId: string,
      action: 'accept' | 'start_travel' | 'arrive' | 'start' | 'pause' | 'complete' | 'reject',
      payload: Record<string, unknown> = {},
      position?: { lat: number; lng: number } | null
    ) => {
      await enqueue({
        id: uuid(),
        kind: 'action',
        createdAt: new Date().toISOString(),
        workOrderId,
        action,
        lat: position?.lat ?? null,
        lng: position?.lng ?? null,
        payload,
        occurredAt: new Date().toISOString(),
        tries: 0,
      });
      // Kayıt cihaza yazıldı; ekranın tazelenmesi başarısız olsa bile iş kaybolmaz.
      try {
        await load();
      } catch {
        /* çevrimdışı: kuyruk zaten yazıldı */
      }
      flushQueue().catch(() => {});
    },
    [load]
  );

  return { jobs, loading, fromCache, refresh: load, act };
}

/** Malzeme kataloğu ve teknisyenin araç stoğu çevrimdışı da erişilebilir olmalı */
export function useMaterialCatalog(technicianId: string | null) {
  const supabase = createClient();
  const [materials, setMaterials] = useState<
    { id: string; code: string; name: string; unit: string; barcode: string | null; sale_price: number }[]
  >([]);
  const [stock, setStock] = useState<
    { material_id: string; quantity: number; location_id: string }[]
  >([]);
  const [vehicleLocationId, setVehicleLocationId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const cachedMaterials = await cache.getItem<typeof materials>(MATERIALS_KEY);
      if (cachedMaterials) setMaterials(cachedMaterials);
      const cachedStock = await cache.getItem<{
        rows: typeof stock;
        locationId: string | null;
      }>(STOCK_KEY);
      if (cachedStock) {
        setStock(cachedStock.rows);
        setVehicleLocationId(cachedStock.locationId);
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

      try {
        const { data: mats } = await supabase
          .from('materials')
          .select('id, code, name, unit, barcode, sale_price')
          .eq('is_active', true)
          .order('name');
        if (mats) {
          setMaterials(mats);
          await cache.setItem(MATERIALS_KEY, mats);
        }

        if (technicianId) {
          const { data: loc } = await supabase
            .from('stock_locations')
            .select('id')
            .eq('technician_id', technicianId)
            .maybeSingle();
          const locationId = loc?.id ?? null;
          setVehicleLocationId(locationId);

          if (locationId) {
            const { data: items } = await supabase
              .from('stock_items')
              .select('material_id, quantity, location_id')
              .eq('location_id', locationId);
            const rows = (items ?? []) as typeof stock;
            setStock(rows);
            await cache.setItem(STOCK_KEY, { rows, locationId });
          }
        }
      } catch {
        // Bağlantı yok: cihazdaki katalog ve stok kullanılır
      }
    })();
  }, [supabase, technicianId]);

  return { materials, stock, vehicleLocationId };
}

/** Çevrimiçi durumu ve bekleyen kayıt sayısı */
export function useConnection() {
  const [online, setOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setOnline(navigator.onLine);
    const update = async () => setPendingCount(await queueCount());
    update();

    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('outbox:changed', update);
    const interval = setInterval(update, 5000);
    const stop = startAutoSync();

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('outbox:changed', update);
      clearInterval(interval);
      stop();
    };
  }, []);

  const sync = useCallback(async () => {
    setSyncing(true);
    await flushQueue();
    setPendingCount(await queueCount());
    setSyncing(false);
  }, []);

  return { online, pendingCount, syncing, sync };
}

/** GPS takibi: konumu kuyruğa yazar, çevrimiçiyse akıtır */
export function useGeoTracking(technicianId: string | null, activeWorkOrderId: string | null) {
  const supabase = createClient();
  const [position, setPosition] = useState<{ lat: number; lng: number; accuracy: number } | null>(
    null
  );
  const [tracking, setTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const lastSent = useRef(0);

  // Teknisyen kendini "Çevrimdışı" işaretlediyse konum hiç izlenmemeli/gönderilmemeli
  useEffect(() => {
    if (!technicianId) return;

    supabase
      .from('technicians')
      .select('status')
      .eq('id', technicianId)
      .maybeSingle()
      .then(({ data }) => setIsOffline(data?.status === 'offline'));

    const channel = supabase
      .channel('tech-status-' + technicianId)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'technicians', filter: 'id=eq.' + technicianId },
        (payload) => {
          const next = (payload.new as { status?: string }).status;
          if (next) setIsOffline(next === 'offline');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, technicianId]);

  useEffect(() => {
    if (!technicianId || isOffline || typeof navigator === 'undefined' || !navigator.geolocation) {
      setTracking(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        setTracking(true);
        setError(null);
        const { latitude, longitude, accuracy, speed, heading } = pos.coords;
        setPosition({ lat: latitude, lng: longitude, accuracy: accuracy ?? 0 });

        // En fazla 20 saniyede bir kayıt: pil ve kota dostu
        const now = Date.now();
        if (now - lastSent.current < 20_000) return;
        lastSent.current = now;

        let battery: number | null = null;
        try {
          const nav = navigator as Navigator & {
            getBattery?: () => Promise<{ level: number }>;
          };
          if (nav.getBattery) {
            const b = await nav.getBattery();
            battery = Math.round(b.level * 100);
          }
        } catch {
          /* pil bilgisi yoksa sorun değil */
        }

        await enqueue({
          id: uuid(),
          kind: 'location',
          createdAt: new Date().toISOString(),
          technicianId,
          lat: latitude,
          lng: longitude,
          accuracy: accuracy ?? null,
          speed: speed ?? null,
          heading: heading ?? null,
          battery,
          workOrderId: activeWorkOrderId,
          recordedAt: new Date(pos.timestamp).toISOString(),
          tries: 0,
        });
        flushQueue().catch(() => {});
      },
      (err) => {
        setTracking(false);
        setError(
          err.code === err.PERMISSION_DENIED
            ? 'Konum izni kapalı. Canlı takip için izin verin.'
            : 'Konum alınamıyor.'
        );
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 25_000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [technicianId, activeWorkOrderId, isOffline]);

  return { position, tracking, error, isOffline };
}

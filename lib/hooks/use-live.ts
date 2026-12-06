'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { ACTIVE_STATUSES } from '@/lib/constants';
import type { MapJob, MapTechnician } from '@/components/map/live-map';

/**
 * Teknisyen konumlarını ve aktif iş emirlerini canlı takip eder.
 * Realtime olayları geldiğinde görünümleri yeniden çeker (debounce'lu),
 * ayrıca güvenlik ağı olarak 30 saniyede bir tazeler.
 */
export function useLiveBoard(options?: { technicianId?: string }) {
  const supabase = createClient();
  const [technicians, setTechnicians] = useState<MapTechnician[]>([]);
  const [jobs, setJobs] = useState<MapJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchAll = useCallback(async () => {
    const [techRes, jobRes] = await Promise.all([
      supabase.from('v_technicians_live').select('*').order('full_name'),
      supabase
        .from('v_work_orders')
        .select(
          'id, wo_number, title, site_name, site_lat, site_lng, priority, status, type, technician_name, assigned_technician_id, sla_minutes_left, created_at, customer_name, site_address'
        )
        .in('status', ACTIVE_STATUSES)
        .order('created_at', { ascending: false }),
    ]);

    if (techRes.data) setTechnicians(techRes.data as unknown as MapTechnician[]);
    if (jobRes.data) {
      const rows = jobRes.data as unknown as MapJob[];
      setJobs(options?.technicianId
        ? rows.filter((r) => (r as unknown as { assigned_technician_id: string }).assigned_technician_id === options.technicianId)
        : rows);
    }
    setLoading(false);
    setLastSync(new Date());
  }, [supabase, options?.technicianId]);

  const scheduleRefetch = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(fetchAll, 400);
  }, [fetchAll]);

  useEffect(() => {
    fetchAll();

    const channel = supabase
      .channel('saha-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'technicians' }, scheduleRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'work_orders' }, scheduleRefetch)
      .subscribe();

    const interval = setInterval(fetchAll, 30_000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [supabase, fetchAll, scheduleRefetch]);

  return { technicians, jobs, loading, lastSync, refresh: fetchAll };
}

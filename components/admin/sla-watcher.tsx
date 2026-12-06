'use client';

import { useEffect, useRef, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

type RiskyOrder = { id: string; wo_number: string | null; title: string; sla_minutes_left: number | null; is_entrapment: boolean | null };

const CHECK_INTERVAL_MS = 45_000;
const RISK_THRESHOLD_MIN = 30;

/**
 * Panel açıkken SLA süresi dolmak üzere olan işler için tarayıcı bildirimi gösterir.
 * Yönetici başka sekmede olsa bile mahsur kalma/kritik işin süresi sessizce dolmaz.
 */
export function SlaWatcher() {
  const supabase = createClient();
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [dismissed, setDismissed] = useState(false);
  const notified = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (typeof Notification !== 'undefined') setPermission(Notification.permission);
  }, []);

  useEffect(() => {
    if (permission !== 'granted') return;

    const check = async () => {
      const { data } = await supabase
        .from('v_work_orders')
        .select('id, wo_number, title, sla_minutes_left, is_entrapment')
        .not('status', 'in', '(completed,invoiced,cancelled)')
        .not('sla_minutes_left', 'is', null)
        .lt('sla_minutes_left', RISK_THRESHOLD_MIN);

      for (const o of (data ?? []) as RiskyOrder[]) {
        if (notified.current.has(o.id)) continue;
        notified.current.add(o.id);

        const overdue = (o.sla_minutes_left ?? 0) < 0;
        const body = overdue
          ? (o.wo_number ?? '') + ' — SLA süresi doldu'
          : (o.wo_number ?? '') + ' — ' + o.sla_minutes_left + ' dk kaldı';

        new Notification(o.is_entrapment ? '🚨 Mahsur kalma — süre kritik' : '⏱️ SLA riski', {
          body: body + '\n' + o.title,
          tag: o.id,
        });
      }
    };

    check();
    const interval = setInterval(check, CHECK_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [supabase, permission]);

  async function requestPermission() {
    if (typeof Notification === 'undefined') return;
    const result = await Notification.requestPermission();
    setPermission(result);
  }

  if (permission === 'granted' || permission === 'denied' || dismissed) return null;
  if (typeof Notification === 'undefined') return null;

  return (
    <div
      className={cn(
        'mb-4 flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5'
      )}
    >
      <BellRing className="h-4 w-4 shrink-0 text-amber-400" />
      <p className="min-w-0 flex-1 text-xs text-amber-200">
        SLA süresi dolmak üzere olan işler için tarayıcı bildirimi almak ister misiniz?
      </p>
      <button
        onClick={requestPermission}
        className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-semibold text-slate-950"
      >
        Bildirimlere izin ver
      </button>
      <button onClick={() => setDismissed(true)} className="shrink-0 text-amber-400/70 hover:text-amber-300">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

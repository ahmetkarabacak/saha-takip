'use client';

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Clock,
  Columns3,
  List,
  Loader2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Badge } from '@/components/ui';
import {
  BOARD_COLUMNS,
  PRIORITY_COLOR,
  PRIORITY_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  TYPE_LABEL,
  type WorkOrderPriority,
  type WorkOrderStatus,
  type WorkOrderType,
} from '@/lib/constants';
import { cn, formatDateTime, formatTL, slaText, timeAgo } from '@/lib/utils';
import { autoAssign, createWorkOrder } from '@/app/admin/actions';

type Row = {
  id: string;
  wo_number: string | null;
  title: string;
  type: WorkOrderType;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  customer_name: string | null;
  site_name: string | null;
  elevator_code: string | null;
  technician_name: string | null;
  sla_minutes_left: number | null;
  total_amount: number | null;
  created_at: string;
  completed_at: string | null;
};

type Option = { id: string; label: string; extra?: string };

export function WorkOrderBoard({
  technicians,
  sites,
  elevators,
}: {
  technicians: Option[];
  sites: Option[];
  elevators: (Option & { site_id: string })[];
}) {
  const supabase = createClient();
  const params = useSearchParams();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'board' | 'list'>('board');
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [techFilter, setTechFilter] = useState<string>('');
  const [showNew, setShowNew] = useState(params.get('yeni') === '1');
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const load = useCallback(async () => {
    let query = supabase
      .from('v_work_orders')
      .select(
        'id, wo_number, title, type, status, priority, customer_name, site_name, elevator_code, technician_name, assigned_technician_id, sla_minutes_left, total_amount, created_at, completed_at'
      )
      .order('created_at', { ascending: false })
      .limit(300);

    if (techFilter) query = query.eq('assigned_technician_id', techFilter);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (typeFilter) query = query.eq('type', typeFilter as any);

    const { data } = await query;
    setRows((data ?? []) as unknown as Row[]);
    setLoading(false);
  }, [supabase, techFilter, typeFilter]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel('wo-board')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'work_orders' }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, load]);

  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    const needle = q.toLocaleLowerCase('tr');
    return rows.filter((r) =>
      [r.wo_number, r.title, r.customer_name, r.site_name, r.elevator_code, r.technician_name]
        .filter(Boolean)
        .some((v) => v!.toLocaleLowerCase('tr').includes(needle))
    );
  }, [rows, q]);

  const grouped = useMemo(() => {
    const map = new Map<WorkOrderStatus, Row[]>();
    for (const col of BOARD_COLUMNS) map.set(col, []);
    for (const r of filtered) {
      const key: WorkOrderStatus = r.status === 'accepted' ? 'assigned' : r.status;
      if (map.has(key)) map.get(key)!.push(r);
    }
    return map;
  }, [filtered]);

  function handleAutoAssign(id: string) {
    setBusyId(id);
    startTransition(async () => {
      const res = await autoAssign(id);
      setToast(res.message);
      setBusyId(null);
      load();
      setTimeout(() => setToast(null), 4000);
    });
  }

  return (
    <div>
      {/* Araç çubuğu */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="İş no, müşteri, bina, teknisyen ara…"
            className="w-full rounded-xl border border-slate-700 bg-slate-900/70 py-2 pl-9 pr-3 text-sm text-slate-200 outline-none focus:border-amber-500/50"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-300"
        >
          <option value="">Tüm tipler</option>
          {Object.entries(TYPE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <select
          value={techFilter}
          onChange={(e) => setTechFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-300"
        >
          <option value="">Tüm teknisyenler</option>
          {technicians.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>

        <div className="flex overflow-hidden rounded-xl border border-slate-700">
          <button
            onClick={() => setView('board')}
            className={cn(
              'px-3 py-2 text-sm transition',
              view === 'board' ? 'bg-slate-800 text-amber-300' : 'text-slate-400'
            )}
          >
            <Columns3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setView('list')}
            className={cn(
              'px-3 py-2 text-sm transition',
              view === 'list' ? 'bg-slate-800 text-amber-300' : 'text-slate-400'
            )}
          >
            <List className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" />
          Yeni İş Emri
        </button>
      </div>

      {toast && (
        <div className="mb-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          {toast}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Yükleniyor…
        </div>
      ) : view === 'board' ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {BOARD_COLUMNS.map((col) => {
            const items = grouped.get(col) ?? [];
            return (
              <div key={col} className="w-[280px] shrink-0">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-300">{STATUS_LABEL[col]}</span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((r) => (
                    <div
                      key={r.id}
                      className={cn(
                        'surface-flat p-2.5 transition hover:border-slate-600',
                        r.priority === 'critical' && 'border-red-500/40'
                      )}
                    >
                      <div className="mb-1 flex items-center gap-1.5">
                        <span className="text-[10px] font-semibold text-amber-400">
                          {r.wo_number}
                        </span>
                        <Badge className={PRIORITY_COLOR[r.priority]}>
                          {PRIORITY_LABEL[r.priority]}
                        </Badge>
                      </div>
                      <Link
                        href={'/admin/is-emirleri/' + r.id}
                        className="block text-xs font-medium leading-snug text-slate-100 hover:text-amber-300"
                      >
                        {r.title}
                      </Link>
                      <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {r.site_name ?? '—'}
                        {r.elevator_code ? ' · ' + r.elevator_code : ''}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 truncate text-[11px] text-slate-400">
                          <User className="h-3 w-3 shrink-0" />
                          {r.technician_name ?? 'Atanmadı'}
                        </span>
                        {r.sla_minutes_left != null && (
                          <span
                            className={cn(
                              'shrink-0 text-[10px]',
                              r.sla_minutes_left < 0
                                ? 'text-red-400'
                                : r.sla_minutes_left < 30
                                  ? 'text-amber-400'
                                  : 'text-slate-500'
                            )}
                          >
                            {slaText(r.sla_minutes_left)}
                          </span>
                        )}
                      </div>
                      {col === 'pending' && (
                        <button
                          onClick={() => handleAutoAssign(r.id)}
                          disabled={pending && busyId === r.id}
                          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 py-1.5 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-60"
                        >
                          {pending && busyId === r.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3" />
                          )}
                          Otomatik Ata
                        </button>
                      )}
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-800 py-6 text-center text-[11px] text-slate-600">
                      Boş
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="surface overflow-x-auto p-0">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2.5">İş No</th>
                <th className="px-3 py-2.5">Başlık</th>
                <th className="px-3 py-2.5">Müşteri / Bina</th>
                <th className="px-3 py-2.5">Tip</th>
                <th className="px-3 py-2.5">Durum</th>
                <th className="px-3 py-2.5">Teknisyen</th>
                <th className="px-3 py-2.5">Tarih</th>
                <th className="px-3 py-2.5 text-right">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-slate-800/60 transition hover:bg-slate-800/40"
                >
                  <td className="px-3 py-2.5">
                    <Link
                      href={'/admin/is-emirleri/' + r.id}
                      className="text-xs font-semibold text-amber-400 hover:underline"
                    >
                      {r.wo_number}
                    </Link>
                  </td>
                  <td className="max-w-[280px] px-3 py-2.5">
                    <p className="truncate text-xs text-slate-200">{r.title}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="truncate text-xs text-slate-300">{r.customer_name}</p>
                    <p className="truncate text-[10px] text-slate-500">
                      {r.site_name}
                      {r.elevator_code ? ' · ' + r.elevator_code : ''}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-400">{TYPE_LABEL[r.type]}</td>
                  <td className="px-3 py-2.5">
                    <Badge className={STATUS_COLOR[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-300">
                    {r.technician_name ?? '—'}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">
                    {r.completed_at ? formatDateTime(r.completed_at) : timeAgo(r.created_at)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs text-slate-300">
                    {r.total_amount ? formatTL(r.total_amount) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="py-10 text-center text-sm text-slate-500">Kayıt bulunamadı.</p>
          )}
        </div>
      )}

      {showNew && (
        <NewWorkOrderModal
          sites={sites}
          elevators={elevators}
          onClose={() => setShowNew(false)}
          onDone={(msg) => {
            setToast(msg);
            setShowNew(false);
            load();
            setTimeout(() => setToast(null), 5000);
          }}
        />
      )}
    </div>
  );
}

function NewWorkOrderModal({
  sites,
  elevators,
  onClose,
  onDone,
}: {
  sites: Option[];
  elevators: (Option & { site_id: string })[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [siteId, setSiteId] = useState('');
  const [type, setType] = useState('breakdown');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const siteElevators = elevators.filter((e) => e.site_id === siteId);

  function submit(formData: FormData) {
    startTransition(async () => {
      const res = await createWorkOrder(formData);
      if (res.ok) onDone(res.message);
      else setError(res.message);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10">
      <form
        action={submit}
        className="surface w-full max-w-lg space-y-3 p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-100">Yeni İş Emri</h2>
          <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-300">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-[11px] text-slate-400">İş Tipi</span>
            <select
              name="type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
            >
              {Object.entries(TYPE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] text-slate-400">Öncelik</span>
            <select
              name="priority"
              defaultValue="normal"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
            >
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Bina</span>
          <select
            name="site_id"
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          >
            <option value="">Seçiniz…</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Asansör</span>
          <select
            name="elevator_id"
            disabled={!siteId}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200 disabled:opacity-50"
          >
            <option value="">Seçiniz…</option>
            {siteElevators.map((e) => (
              <option key={e.id} value={e.id}>
                {e.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Başlık</span>
          <input
            name="title"
            required
            placeholder="Örn. Kabin katı geçip duruyor"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Açıklama</span>
          <textarea
            name="description"
            rows={3}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-[11px] text-slate-400">Bildiren Kişi</span>
            <input
              name="reported_by_name"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] text-slate-400">Telefon</span>
            <input
              name="reported_by_phone"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
            />
          </label>
        </div>

        {type === 'entrapment' && (
          <label className="block">
            <span className="mb-1 block text-[11px] text-red-400">Kabinde kaç kişi var?</span>
            <input
              name="entrapment_person_count"
              type="number"
              min={1}
              className="w-full rounded-lg border border-red-500/40 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
            />
          </label>
        )}

        <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2.5">
          <input name="auto_assign" type="checkbox" defaultChecked className="accent-amber-500" />
          <span className="text-xs text-slate-300">
            En yakın uygun teknisyene otomatik ata
          </span>
        </label>

        <input type="hidden" name="source" value="panel" />

        {error && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm text-slate-300"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={pending}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Oluştur
          </button>
        </div>
      </form>
    </div>
  );
}

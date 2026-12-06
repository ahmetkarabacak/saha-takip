import {
  AlertTriangle,
  Building2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, EmptyState, PageHeader, StatCard } from '@/components/ui';
import { OrgCreateButton } from '@/components/platform/org-create';
import { OrgActions } from '@/components/platform/org-actions';
import { SUBSCRIPTION_COLOR, SUBSCRIPTION_LABEL, type SubscriptionStatus } from '@/lib/constants';
import { formatDate, formatTL, timeAgo } from '@/lib/utils';

export const dynamic = 'force-dynamic';

type PlatformStats = {
  total_orgs: number;
  active_orgs: number;
  trial_orgs: number;
  suspended_orgs: number;
  trial_expiring_7d: number;
  total_technicians: number;
  mrr: number;
};

export default async function PlatformDashboard() {
  const supabase = await createClient();

  const [{ data: stats }, { data: orgs }] = await Promise.all([
    supabase.rpc('platform_stats'),
    supabase.rpc('platform_organizations'),
  ]);

  const s = (stats ?? {}) as unknown as PlatformStats;
  const rows = orgs ?? [];

  return (
    <div>
      <PageHeader
        title="Firmalar"
        description="Müşteri firmalar, abonelik durumu ve kullanım"
        action={<OrgCreateButton />}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-6">
        <StatCard label="Toplam Firma" value={s.total_orgs ?? 0} icon={<Building2 className="h-4 w-4" />} />
        <StatCard label="Aktif" value={s.active_orgs ?? 0} tone="success" />
        <StatCard label="Deneme" value={s.trial_orgs ?? 0} tone="warning" />
        <StatCard
          label="Askıda"
          value={s.suspended_orgs ?? 0}
          tone={s.suspended_orgs ? 'danger' : 'default'}
        />
        <StatCard
          label="7 Gün İçinde Bitecek Deneme"
          value={s.trial_expiring_7d ?? 0}
          icon={<AlertTriangle className="h-4 w-4" />}
          tone={s.trial_expiring_7d ? 'warning' : 'default'}
        />
        <StatCard
          label="Aylık Tekrarlayan Gelir"
          value={formatTL(s.mrr)}
          hint={(s.total_technicians ?? 0) + ' aktif teknisyen'}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="success"
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Henüz firma yok"
          description="İlk müşterinizi eklemek için 'Yeni Firma' butonunu kullanın."
          icon={<Building2 className="h-8 w-8" />}
        />
      ) : (
        <div className="surface overflow-x-auto p-0">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2.5">Firma</th>
                <th className="px-3 py-2.5">Yetkili</th>
                <th className="px-3 py-2.5 text-center">
                  <Users className="mx-auto h-3.5 w-3.5" />
                </th>
                <th className="px-3 py-2.5">Durum</th>
                <th className="px-3 py-2.5">Deneme Bitişi</th>
                <th className="px-3 py-2.5">Son Etkinlik</th>
                <th className="px-3 py-2.5 text-right">Aylık Ücret</th>
                <th className="px-3 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const status = o.subscription_status as SubscriptionStatus;
                const trialSoon =
                  status === 'trial' &&
                  o.trial_ends_at &&
                  new Date(o.trial_ends_at).getTime() - Date.now() < 7 * 864e5;
                return (
                  <tr key={o.id} className="border-b border-slate-800/60 hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <p className="text-xs font-semibold text-slate-100">{o.name}</p>
                      <p className="text-[10px] text-slate-500">
                        {o.slug} · {formatDate(o.created_at)}'de eklendi
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-xs text-slate-300">{o.owner_name ?? '—'}</p>
                      {!o.owner_registered && o.owner_name && (
                        <Badge className="mt-0.5 border-amber-500/30 bg-amber-500/15 text-amber-300">
                          kayıt bekliyor
                        </Badge>
                      )}
                      {o.owner_email && (
                        <p className="text-[10px] text-slate-500">{o.owner_email}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <p className="text-xs font-semibold text-slate-200">
                        {o.active_technicians}
                        <span className="text-slate-600">/{o.included_technicians}</span>
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge className={SUBSCRIPTION_COLOR[status]}>
                        {SUBSCRIPTION_LABEL[status]}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      {status === 'trial' ? (
                        <span className={trialSoon ? 'text-xs font-semibold text-amber-400' : 'text-xs text-slate-400'}>
                          {formatDate(o.trial_ends_at)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {o.last_activity ? timeAgo(o.last_activity) : 'hiç'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <p className="text-xs font-semibold text-slate-100">{formatTL(o.monthly_fee)}</p>
                      {Number(o.active_technicians) > Number(o.included_technicians) && (
                        <p className="text-[10px] text-amber-400">
                          +{Number(o.active_technicians) - Number(o.included_technicians)} ilave
                        </p>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      <OrgActions
                        orgId={o.id}
                        orgName={o.name}
                        status={status}
                        ownerRegistered={!!o.owner_registered}
                        basePriceMonthly={Number(o.base_price_monthly)}
                        includedTechnicians={Number(o.included_technicians)}
                        pricePerExtraTechnician={Number(o.price_per_extra_technician)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

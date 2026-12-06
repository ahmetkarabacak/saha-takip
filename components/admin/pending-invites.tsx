'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, Loader2, MailWarning, X } from 'lucide-react';
import { revokeInvitation } from '@/app/admin/teknisyenler/actions';
import { ROLE_LABEL, type UserRole } from '@/lib/constants';
import { formatDate } from '@/lib/utils';

export type Invite = {
  id: string;
  code: string;
  full_name: string;
  role: UserRole;
  expires_at: string;
};

export function PendingInvites({ invites }: { invites: Invite[] }) {
  const router = useRouter();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (invites.length === 0) return null;

  return (
    <div className="surface mb-4 p-4">
      <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
        <MailWarning className="h-4 w-4 text-amber-400" />
        Kaydını tamamlamayanlar
        <span className="text-xs font-normal text-slate-500">({invites.length})</span>
      </h3>

      <div className="space-y-2">
        {invites.map((inv) => {
          const link =
            (typeof window !== 'undefined' ? window.location.origin : '') + '/davet/' + inv.code;
          return (
            <div
              key={inv.id}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-200">{inv.full_name}</p>
                <p className="text-[10px] text-slate-500">
                  {ROLE_LABEL[inv.role]} · son geçerlilik {formatDate(inv.expires_at)}
                </p>
              </div>

              <button
                onClick={() => {
                  navigator.clipboard.writeText(link);
                  setCopiedId(inv.id);
                  setTimeout(() => setCopiedId(null), 2000);
                }}
                className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-slate-700"
              >
                {copiedId === inv.id ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" /> Kopyalandı
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Bağlantıyı kopyala
                  </>
                )}
              </button>

              <button
                onClick={() =>
                  startTransition(async () => {
                    await revokeInvitation(inv.id);
                    router.refresh();
                  })
                }
                disabled={pending}
                title="Daveti iptal et"
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-red-400 disabled:opacity-60"
              >
                {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

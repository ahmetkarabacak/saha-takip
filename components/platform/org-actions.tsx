'use client';

import { useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Check, Copy, Loader2, MoreVertical, X } from 'lucide-react';
import {
  deleteOrganization,
  extendTrial,
  resendOwnerInvite,
  setSubscription,
  updatePlan,
} from '@/app/platform/actions';
import type { SubscriptionStatus } from '@/lib/constants';

export function OrgActions({
  orgId,
  orgName,
  status,
  ownerRegistered,
  basePriceMonthly,
  includedTechnicians,
  pricePerExtraTechnician,
}: {
  orgId: string;
  orgName: string;
  status: SubscriptionStatus;
  ownerRegistered: boolean;
  basePriceMonthly: number;
  includedTechnicians: number;
  pricePerExtraTechnician: number;
}) {
  const router = useRouter();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const [planOpen, setPlanOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok: boolean; message: string }>) {
    setMenuOpen(false);
    startTransition(async () => {
      const res = await fn();
      setMessage(res.message);
      router.refresh();
      setTimeout(() => setMessage(null), 5000);
    });
  }

  function toggleMenu() {
    if (!menuOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setMenuPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    }
    setMenuOpen((v) => !v);
  }

  return (
    <div className="relative inline-block text-left">
      {message && (
        <div className="absolute right-0 top-8 z-20 w-56 rounded-lg border border-emerald-500/30 bg-slate-900 px-2.5 py-2 text-[11px] text-emerald-300 shadow-xl">
          {message}
        </div>
      )}

      <button
        ref={buttonRef}
        onClick={toggleMenu}
        disabled={pending}
        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreVertical className="h-4 w-4" />}
      </button>

      {menuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
            <div
              style={{ top: menuPos.top, right: menuPos.right }}
              className="fixed z-50 w-56 rounded-xl border border-slate-700 bg-slate-900 py-1.5 shadow-xl"
            >
            {status !== 'active' && (
              <MenuItem onClick={() => run(() => setSubscription(orgId, 'active'))}>
                Aktif et
              </MenuItem>
            )}
            {status !== 'suspended' && (
              <MenuItem
                danger
                onClick={() => run(() => setSubscription(orgId, 'suspended'))}
              >
                Askıya al
              </MenuItem>
            )}
            {status === 'suspended' && (
              <MenuItem onClick={() => run(() => setSubscription(orgId, 'trial'))}>
                Askıyı kaldır (deneme)
              </MenuItem>
            )}
            <MenuItem onClick={() => run(() => extendTrial(orgId, 30))}>
              Deneme süresini +30 gün uzat
            </MenuItem>
            <MenuItem
              onClick={() => {
                setMenuOpen(false);
                setPlanOpen(true);
              }}
            >
              Özel fiyat planı
            </MenuItem>
            {!ownerRegistered && (
              <MenuItem
                onClick={() => {
                  setMenuOpen(false);
                  startTransition(async () => {
                    const res = await resendOwnerInvite(orgId);
                    if (res.ok) {
                      setInviteLink(
                        (typeof window !== 'undefined' ? window.location.origin : '') +
                          '/davet/' +
                          res.code
                      );
                    } else {
                      setMessage(res.message);
                      setTimeout(() => setMessage(null), 5000);
                    }
                    router.refresh();
                  });
                }}
              >
                Yeni davet linki üret
              </MenuItem>
            )}
            {status !== 'cancelled' && (
              <MenuItem danger onClick={() => run(() => setSubscription(orgId, 'cancelled'))}>
                Aboneliği iptal et
              </MenuItem>
            )}
            <div className="my-1 border-t border-slate-800" />
            <MenuItem
              danger
              onClick={() => {
                setMenuOpen(false);
                setDeleteOpen(true);
              }}
            >
              Firmayı kalıcı olarak sil
            </MenuItem>
            </div>
          </>,
          document.body
        )}

      {deleteOpen && (
        <DeleteOrgModal
          orgId={orgId}
          orgName={orgName}
          onClose={() => setDeleteOpen(false)}
          onDone={(msg) => {
            setMessage(msg);
            setDeleteOpen(false);
            router.refresh();
            setTimeout(() => setMessage(null), 5000);
          }}
        />
      )}

      {inviteLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="surface w-full max-w-md p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">Yeni davet linki</h3>
              <button onClick={() => setInviteLink(null)} className="text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-slate-400">
              <strong className="text-slate-200">{orgName}</strong> için önceki bağlantı
              iptal edildi, bu yenisi kullanılabilir.
            </p>
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 p-2.5">
              <code className="min-w-0 flex-1 truncate text-xs text-amber-300">{inviteLink}</code>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(inviteLink);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] text-slate-300"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Kopyalandı' : 'Kopyala'}
              </button>
            </div>
            <button
              onClick={() => setInviteLink(null)}
              className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950"
            >
              Tamam
            </button>
          </div>
        </div>
      )}

      {planOpen && (
        <PlanModal
          orgId={orgId}
          orgName={orgName}
          basePriceMonthly={basePriceMonthly}
          includedTechnicians={includedTechnicians}
          pricePerExtraTechnician={pricePerExtraTechnician}
          onClose={() => setPlanOpen(false)}
          onDone={(msg) => {
            setMessage(msg);
            setPlanOpen(false);
            router.refresh();
            setTimeout(() => setMessage(null), 5000);
          }}
        />
      )}
    </div>
  );
}

function MenuItem({
  children,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={
        'block w-full px-3 py-2 text-left text-xs transition hover:bg-slate-800 ' +
        (danger ? 'text-red-400' : 'text-slate-300')
      }
    >
      {children}
    </button>
  );
}

function PlanModal({
  orgId,
  orgName,
  basePriceMonthly,
  includedTechnicians,
  pricePerExtraTechnician,
  onClose,
  onDone,
}: {
  orgId: string;
  orgName: string;
  basePriceMonthly: number;
  includedTechnicians: number;
  pricePerExtraTechnician: number;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(formData: FormData) {
    const base = Number(formData.get('base'));
    const included = Number(formData.get('included'));
    const extra = Number(formData.get('extra'));
    if (Number.isNaN(base) || Number.isNaN(included) || Number.isNaN(extra)) {
      setError('Geçerli sayılar girin.');
      return;
    }
    startTransition(async () => {
      const res = await updatePlan(orgId, base, included, extra);
      if (res.ok) onDone(res.message);
      else setError(res.message);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <form action={submit} className="surface w-full max-w-sm space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-100">Özel Fiyat Planı</h3>
          <button type="button" onClick={onClose} className="text-slate-500">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-slate-400">{orgName} için kurumsal anlaşma tanımlayın.</p>

        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Aylık taban ücret (TL)</span>
          <input
            name="base"
            type="number"
            defaultValue={basePriceMonthly}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Dahil teknisyen sayısı</span>
          <input
            name="included"
            type="number"
            defaultValue={includedTechnicians}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">İlave teknisyen ücreti (TL)</span>
          <input
            name="extra"
            type="number"
            defaultValue={pricePerExtraTechnician}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>

        {error && <p className="text-xs text-red-400">{error}</p>}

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
            Kaydet
          </button>
        </div>
      </form>
    </div>
  );
}

function DeleteOrgModal({
  orgId,
  orgName,
  onClose,
  onDone,
}: {
  orgId: string;
  orgName: string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [confirmText, setConfirmText] = useState('');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Büyük/küçük harf ve fazla boşluk yüzünden kilitlenmesin — anlam aynıysa yeterli
  const normalize = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr');
  const matches = normalize(confirmText) === normalize(orgName);

  function submit() {
    if (!matches) return;
    startTransition(async () => {
      const res = await deleteOrganization(orgId);
      if (res.ok) onDone(res.message);
      else setError(res.message);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="surface w-full max-w-sm space-y-3 border-red-500/40 p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-red-300">Firmayı Kalıcı Olarak Sil</h3>
          <button type="button" onClick={onClose} className="text-slate-500">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-slate-400">
          <strong className="text-slate-200">{orgName}</strong> ve bu firmaya ait{' '}
          <strong className="text-red-300">tüm</strong> iş emirleri, müşteriler, binalar,
          asansörler, teknisyenler ve faturalar kalıcı olarak silinecek. Bu işlem geri
          alınamaz — geri dönüşü olmayan bir işlem yerine genellikle{' '}
          <strong className="text-slate-200">&quot;Aboneliği iptal et&quot;</strong> tercih edin.
        </p>

        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">
            Onaylamak için firma adını yazın: <strong className="text-slate-200">{orgName}</strong>
          </span>
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className={
              'w-full rounded-lg border bg-slate-900 px-2.5 py-2 text-sm text-slate-200 ' +
              (confirmText.length === 0
                ? 'border-red-500/40'
                : matches
                  ? 'border-emerald-500/50'
                  : 'border-amber-500/50')
            }
          />
          {confirmText.length > 0 && !matches && (
            <p className="mt-1 text-[11px] text-amber-400">
              Henüz eşleşmiyor — firma adını harfi harfine yazın.
            </p>
          )}
        </label>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm text-slate-300"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!matches || pending}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-500"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {matches ? 'Kalıcı Olarak Sil' : 'Önce firma adını doğru yazın'}
          </button>
        </div>
      </div>
    </div>
  );
}

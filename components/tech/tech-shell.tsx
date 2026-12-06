'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Bell, CloudOff, Cloud, ClipboardList, Loader2, RefreshCw, Truck, User, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useConnection } from '@/lib/hooks/use-technician';
import { usePushSubscription } from '@/lib/hooks/use-push';
import { TechContext } from './tech-context';

const TABS = [
  { href: '/t', label: 'İşlerim', icon: ClipboardList, exact: true },
  { href: '/t/arac', label: 'Aracım', icon: Truck },
  { href: '/t/profil', label: 'Profil', icon: User },
];

export function TechShell({
  children,
  technicianId,
  technicianName,
  organizationId,
}: {
  children: React.ReactNode;
  technicianId: string | null;
  technicianName: string;
  organizationId: string;
}) {
  const pathname = usePathname();
  const { online, pendingCount, syncing, sync } = useConnection();
  const { supported, permission, subscribe, busy: pushBusy } = usePushSubscription(organizationId);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const showPushBanner = supported && permission === 'default' && !bannerDismissed;

  // Service worker: uygulama kabuğunu çevrimdışı çalıştırır.
  // Geliştirme modunda kayıt yapılmaz — cache-first strateji HMR ile üretilen
  // dosyaları bayatlatıp stil/kod kaybına yol açıyor.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    if (process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
      return;
    }

    // Geliştirmede daha önce kurulmuş bir SW varsa temizle
    navigator.serviceWorker.getRegistrations().then((regs) => {
      for (const reg of regs) reg.unregister();
    });
    if ('caches' in window) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
    }
  }, []);

  return (
    <TechContext.Provider value={{ technicianId, technicianName, organizationId }}>
      <div className="flex min-h-screen flex-col bg-slate-950">
        {/* Bağlantı durumu şeridi */}
        <header className="safe-top sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
          <div className="flex items-center gap-2 px-4 py-2.5">
            <span className="truncate text-sm font-semibold text-slate-100">{technicianName}</span>

            <div className="ml-auto flex items-center gap-2">
              {pendingCount > 0 && (
                <button
                  onClick={sync}
                  className="flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300"
                >
                  {syncing ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  {pendingCount} bekliyor
                </button>
              )}
              <span
                className={cn(
                  'flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium',
                  online
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-slate-700/60 text-slate-300'
                )}
              >
                {online ? <Cloud className="h-3 w-3" /> : <CloudOff className="h-3 w-3" />}
                {online ? 'Çevrimiçi' : 'Çevrimdışı'}
              </span>
            </div>
          </div>

          {!online && (
            <div className="bg-amber-500/15 px-4 py-1.5 text-[11px] text-amber-200">
              İnternet yok — çalışmaya devam edin, her şey cihaza kaydediliyor.
            </div>
          )}

          {showPushBanner && (
            <div className="flex items-center gap-2 bg-sky-500/15 px-4 py-2 text-[11px] text-sky-200">
              <Bell className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1">Yeni iş atandığında telefonunuz bildirim alsın mı?</span>
              <button
                onClick={subscribe}
                disabled={pushBusy}
                className="shrink-0 rounded-full bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 disabled:opacity-60"
              >
                {pushBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : 'İzin ver'}
              </button>
              <button onClick={() => setBannerDismissed(true)} className="shrink-0 text-sky-300/70">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </header>

        <main className="flex-1 pb-20">{children}</main>

        {/* Alt gezinme */}
        <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800 bg-slate-950/95 backdrop-blur">
          <div className="flex">
            {TABS.map((tab) => {
              const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    'flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition',
                    active ? 'text-amber-400' : 'text-slate-500'
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </TechContext.Provider>
  );
}

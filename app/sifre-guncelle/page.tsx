'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpDown, CheckCircle2, Loader2, KeyRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function UpdatePasswordPage() {
  const supabase = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sıfırlama bağlantısındaki kod, Supabase client tarafından otomatik değişime uğrar
  // (PASSWORD_RECOVERY olayı). Oturum kurulana kadar formu göstermiyoruz.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Şifre en az 8 karakter olmalı.');
      return;
    }
    if (password !== password2) {
      setError('Şifreler eşleşmiyor.');
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }
    setDone(true);
    setTimeout(() => router.replace('/'), 1800);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.10),transparent_55%)] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-slate-950">
            <ArrowUpDown className="h-7 w-7" strokeWidth={2.5} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">Şifreyi Güncelle</h1>
        </div>

        <div className="surface p-6">
          {done ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-emerald-400" />
              <p className="text-sm font-semibold text-slate-200">Şifreniz güncellendi</p>
              <p className="mt-1 text-xs text-slate-400">Panele yönlendiriliyorsunuz…</p>
            </div>
          ) : !ready ? (
            <div className="flex flex-col items-center py-4 text-center">
              <Loader2 className="mb-2 h-5 w-5 animate-spin text-slate-500" />
              <p className="text-xs text-slate-500">
                Bağlantı doğrulanıyor… Buraya doğrudan gelindiyse bağlantının süresi dolmuş
                olabilir, şifremi unuttum ekranından tekrar deneyin.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-400">Yeni Şifre</span>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="En az 8 karakter"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/70 py-2.5 pl-9 pr-3 text-slate-100 outline-none focus:border-amber-500/60"
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-400">Şifre Tekrar</span>
                <input
                  type="password"
                  required
                  value={password2}
                  onChange={(e) => setPassword2(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2.5 text-slate-100 outline-none focus:border-amber-500/60"
                />
              </label>

              {error && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Şifreyi Güncelle
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

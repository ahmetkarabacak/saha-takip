'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpDown, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const supabase = createClient();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: (typeof window !== 'undefined' ? window.location.origin : '') + '/sifre-guncelle',
    });

    setBusy(false);
    if (error) {
      setError('Bir sorun oluştu. Lütfen tekrar deneyin.');
      return;
    }
    setSent(true);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.10),transparent_55%)] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-slate-950">
            <ArrowUpDown className="h-7 w-7" strokeWidth={2.5} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">Şifremi Unuttum</h1>
        </div>

        <div className="surface p-6">
          {sent ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-emerald-400" />
              <p className="text-sm font-semibold text-slate-200">Bağlantı gönderildi</p>
              <p className="mt-1 text-xs text-slate-400">
                <strong className="text-slate-300">{email}</strong> adresine bir şifre
                sıfırlama bağlantısı gönderdik. Gelen kutunuzu (ve spam klasörünü) kontrol
                edin.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <p className="text-xs text-slate-400">
                Hesabınıza bağlı e-posta adresini girin, size şifre sıfırlama bağlantısı
                gönderelim.
              </p>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-400">E-posta</span>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@firma.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/70 py-2.5 pl-9 pr-3 text-slate-100 outline-none focus:border-amber-500/60"
                  />
                </div>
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
                Sıfırlama Bağlantısı Gönder
              </button>
            </form>
          )}
        </div>

        <Link
          href="/login"
          className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-slate-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Giriş ekranına dön
        </Link>
      </div>
    </main>
  );
}

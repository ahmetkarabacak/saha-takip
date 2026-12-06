'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, UserPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

/**
 * Personel kendi hesabını burada açar. Firma bağlantısı kullanıcının
 * gönderdiği veriye değil, davet koduna göre kurulur (bkz. handle_new_user).
 */
export function InviteForm({ code, isTechnician }: { code: string; isTechnician: boolean }) {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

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

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { invitation_code: code } },
    });

    if (signUpError) {
      setError(
        signUpError.message.includes('already registered')
          ? 'Bu e-posta zaten kayıtlı. Giriş ekranından şifrenizle girin.'
          : signUpError.message
      );
      setBusy(false);
      return;
    }

    // E-posta doğrulaması açıksa oturum gelmez
    if (!data.session) {
      setNeedsConfirm(true);
      setBusy(false);
      return;
    }

    router.replace(isTechnician ? '/t' : '/admin');
  }

  if (needsConfirm) {
    return (
      <div className="text-center">
        <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-emerald-400" />
        <p className="text-sm font-semibold text-slate-200">Hesabınız oluşturuldu</p>
        <p className="mt-1 text-xs text-slate-400">
          E-posta adresinize doğrulama bağlantısı gönderildi. Onayladıktan sonra giriş
          yapabilirsiniz.
        </p>
        <a
          href="/login"
          className="mt-4 inline-block rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950"
        >
          Giriş ekranına git
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-slate-400">E-posta</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ornek@firma.com"
          className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2.5 text-slate-100 outline-none focus:border-amber-500/60"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-slate-400">Şifre belirleyin</span>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="En az 8 karakter"
          className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2.5 text-slate-100 outline-none focus:border-amber-500/60"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-slate-400">Şifre tekrar</span>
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
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
        Hesabımı Oluştur
      </button>

      {isTechnician && (
        <p className="pt-1 text-center text-[11px] text-slate-500">
          Girişten sonra telefonunuzda &quot;Ana ekrana ekle&quot; diyerek uygulamayı
          kurabilirsiniz.
        </p>
      )}
    </form>
  );
}

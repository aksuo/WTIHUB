'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(
          result.error === 'too_many_attempts'
            ? 'Muitas tentativas. Aguarde 15 minutos e tente novamente.'
            : result.error === 'supabase_not_configured'
              ? 'O banco ainda não está configurado.'
              : result.error === 'login_unavailable'
                ? 'O login está temporariamente indisponível. Tente novamente.'
                : 'Usuário ou senha incorretos.'
        );
        return;
      }
      router.replace(result.user?.role === 'admin' ? '/admin' : '/cobblemon');
    } catch {
      setError('Não foi possível conectar ao WTI HUB.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[65vh] max-w-md items-center px-4 py-12">
      <form
        onSubmit={submit}
        className="w-full space-y-6 border-2 border-[#2bb8ff]/50 bg-[#0d111d] p-6 shadow-[0_0_30px_rgba(43,184,255,0.12)]"
      >
        <div className="space-y-2 border-b border-white/10 pb-4">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#2bb8ff]">
            WTI HUB // TREINADORES
          </p>
          <h1 className="pixel-heading flex items-center gap-2 text-2xl uppercase text-white">
            <KeyRound className="h-5 w-5 text-[#facc15]" />
            Entrar
          </h1>
          <p className="font-mono text-xs text-slate-400">
            Use o usuário e a senha entregues pelo administrador.
          </p>
        </div>

        <label className="block space-y-1.5 font-mono text-xs font-bold uppercase text-slate-300">
          Usuário
          <input
            autoComplete="username"
            required
            maxLength={64}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            className="w-full border border-white/15 bg-[#070911] px-3 py-2.5 text-sm text-white outline-none focus:border-[#2bb8ff]"
          />
        </label>

        <label className="block space-y-1.5 font-mono text-xs font-bold uppercase text-slate-300">
          Senha
          <input
            autoComplete="current-password"
            required
            type="password"
            maxLength={256}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full border border-white/15 bg-[#070911] px-3 py-2.5 text-sm text-white outline-none focus:border-[#2bb8ff]"
          />
        </label>

        {error && (
          <p role="alert" className="border border-rose-500/40 bg-rose-950/30 px-3 py-2 font-mono text-xs text-rose-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full border-b-4 border-[#075985] bg-[#2bb8ff] px-4 py-3 font-pixel text-xs font-bold uppercase text-[#04101f] transition hover:brightness-110 disabled:opacity-50"
        >
          {busy ? 'Conectando...' : 'Entrar na Copa'}
        </button>

        <Link href="/cobblemon" className="block text-center font-mono text-xs text-slate-400 hover:text-white">
          Voltar à Copa Cobblemon
        </Link>
      </form>
    </main>
  );
}

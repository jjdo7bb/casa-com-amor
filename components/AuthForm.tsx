'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Mode = 'login' | 'signup' | 'reset' | 'update';
const TITLES: Record<Mode, string> = { login: 'Entrar', signup: 'Criar conta', reset: 'Recuperar senha', update: 'Nova senha' };

function friendly(m: string) {
  if (m.includes('Invalid login')) return 'E-mail ou senha incorretos.';
  if (m.includes('already registered')) return 'Este e-mail já tem cadastro. Tente entrar.';
  if (m.includes('Password should')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (m.includes('Email not confirmed')) return 'Confirme seu e-mail antes de entrar.';
  return 'Não foi possível concluir. Tente novamente.';
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    const supabase = createClient();
    const origin = window.location.origin;
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/dashboard'); router.refresh();
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/auth/callback` } });
        if (error) throw error;
        if (data.session) { router.push('/onboarding'); router.refresh(); }
        else setInfo('Enviamos um link de confirmação para o seu e-mail.');
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/atualizar-senha` });
        if (error) throw error;
        setInfo('Se o e-mail existir, você receberá um link para criar uma nova senha.');
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        router.push('/dashboard'); router.refresh();
      }
    } catch (err: any) { setError(friendly(String(err?.message ?? ''))); }
    setBusy(false);
  }

  return (
    <div className="shell">
      <div className="card">
        <div className="brand" style={{ marginBottom: '1.25rem' }}>Casa com Amor</div>
        <h1>{TITLES[mode]}</h1>
        <p className="muted" style={{ marginBottom: '1.5rem' }}>
          {mode === 'login' && 'Bem-vindos de volta ao planejamento do casamento.'}
          {mode === 'signup' && 'Crie sua conta para começar a organizar o grande dia.'}
          {mode === 'reset' && 'Informe seu e-mail para receber o link de redefinição.'}
          {mode === 'update' && 'Escolha uma nova senha para a sua conta.'}
        </p>
        {error && <div className="msg err" role="alert">{error}</div>}
        {info && <div className="msg ok" role="status">{info}</div>}
        <form onSubmit={submit}>
          {mode !== 'update' && (
            <div className="field"><label htmlFor="email">E-mail</label>
              <input id="email" className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          )}
          {mode !== 'reset' && (
            <div className="field"><label htmlFor="password">Senha</label>
              <input id="password" className="input" type="password" required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          )}
          <button className="btn" style={{ width: '100%' }} disabled={busy}>{busy ? 'Aguarde...' : TITLES[mode]}</button>
        </form>
        <p className="muted" style={{ marginTop: '1.25rem', fontSize: '.9rem' }}>
          {mode === 'login' && <><Link href="/recuperar-senha">Esqueci minha senha</Link> · <Link href="/cadastro">Criar conta</Link></>}
          {mode === 'signup' && <>Já tem conta? <Link href="/login">Entrar</Link></>}
          {mode === 'reset' && <Link href="/login">Voltar ao login</Link>}
        </p>
      </div>
    </div>
  );
}

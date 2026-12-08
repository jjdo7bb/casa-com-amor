'use client';
import { useActionState } from 'react';
import { saveWedding, type OnboardingState } from './actions';

const STYLES = ['Clássico', 'Rústico', 'Praia', 'Minimalista', 'Boho', 'Moderno', 'Jardim'];

export default function Onboarding() {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(saveWedding, {});
  return (
    <div className="shell">
      <div className="card" style={{ maxWidth: 560 }}>
        <div className="brand" style={{ marginBottom: '1.25rem' }}>Casa com Amor</div>
        <h1>Vamos começar</h1>
        <p className="muted" style={{ marginBottom: '1.5rem' }}>Conte um pouco sobre o casamento. Você pode alterar tudo depois.</p>
        {state.error && <div className="msg err" role="alert">{state.error}</div>}
        <form action={action}>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))' }}>
            <div className="field"><label htmlFor="p1">Nome da pessoa 1</label><input id="p1" name="partner1_name" className="input" required /></div>
            <div className="field"><label htmlFor="p2">Nome da pessoa 2</label><input id="p2" name="partner2_name" className="input" required /></div>
            <div className="field"><label htmlFor="date">Data do casamento</label><input id="date" name="wedding_date" type="date" className="input" required /></div>
            <div className="field"><label htmlFor="budget">Orçamento estimado (R$)</label><input id="budget" name="estimated_budget" inputMode="decimal" className="input" required placeholder="30000" /></div>
            <div className="field"><label htmlFor="city">Cidade</label><input id="city" name="city" className="input" /></div>
            <div className="field"><label htmlFor="venue">Local</label><input id="venue" name="venue" className="input" /></div>
          </div>
          <div className="field"><label htmlFor="style">Estilo do casamento</label>
            <select id="style" name="style" className="input" defaultValue="">
              <option value="">Ainda não sei</option>
              {STYLES.map((s) => <option key={s}>{s}</option>)}
            </select></div>
          <button className="btn" style={{ width: '100%' }} disabled={pending}>{pending ? 'Salvando...' : 'Ir para o painel'}</button>
        </form>
      </div>
    </div>
  );
}

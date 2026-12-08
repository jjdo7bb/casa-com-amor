import { createClient } from '@/lib/supabase/server';

const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export default async function Dashboard() {
  const supabase = await createClient();
  const [{ data: w }, { data: guests }, { data: expenses }, { data: tasks }] = await Promise.all([
    supabase.from('weddings').select('*').single(),
    supabase.from('wedding_guests').select('rsvp_status,companions'),
    supabase.from('wedding_expenses').select('paid_amount'),
    supabase.from('wedding_tasks').select('title,status,due_date').order('due_date', { ascending: true, nullsFirst: false }),
  ]);

  const budget = Number(w?.estimated_budget ?? 0);
  const spent = (expenses ?? []).reduce((s, e) => s + Number(e.paid_amount), 0);
  const people = (g: { rsvp_status: string; companions: number }) => 1 + g.companions;
  const count = (st?: string) => (guests ?? []).filter((g) => !st || g.rsvp_status === st).reduce((s, g) => s + people(g), 0);
  const total = tasks?.length ?? 0;
  const done = (tasks ?? []).filter((t) => t.status === 'done').length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const pending = (tasks ?? []).filter((t) => t.status !== 'done');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = w?.wedding_date ? Math.ceil((new Date(w.wedding_date + 'T00:00:00').getTime() - today.getTime()) / 86400000) : null;
  const upcoming = pending.filter((t) => t.due_date).slice(0, 5);

  return (
    <>
      <p className="label">Bem-vindos</p>
      <h1>{w?.partner1_name} &amp; {w?.partner2_name}</h1>
      <p className="muted" style={{ marginBottom: '1.5rem' }}>
        {w?.wedding_date && new Date(w.wedding_date + 'T00:00:00').toLocaleDateString('pt-BR', { dateStyle: 'long' })}
        {w?.city ? ` · ${w.city}` : ''}
      </p>
      <div className="grid">
        <div className="card"><div className="label">Contagem regressiva</div>
          <div className="big">{days === null ? '—' : days > 0 ? `${days} dias` : days === 0 ? 'É hoje!' : 'Já aconteceu'}</div></div>
        <div className="card"><div className="label">Planejamento concluído</div>
          <div className="big">{pct}%</div>
          <div className="progress"><i style={{ width: `${pct}%` }} /></div>
          <p className="muted" style={{ margin: '.5rem 0 0', fontSize: '.85rem' }}>{total ? `${done} de ${total} tarefas` : 'Nenhuma tarefa cadastrada ainda'}</p></div>
        <div className="card"><div className="label">Orçamento total</div><div className="big">{brl(budget)}</div></div>
        <div className="card"><div className="label">Já gasto</div><div className="big">{brl(spent)}</div></div>
        <div className="card"><div className="label">Saldo disponível</div>
          <div className={`big ${budget - spent < 0 ? 'warn' : ''}`}>{brl(budget - spent)}</div>
          {budget - spent < 0 && <p className="warn" style={{ margin: '.4rem 0 0', fontSize: '.85rem' }}>Orçamento excedido</p>}</div>
        <div className="card"><div className="label">Convidados</div><div className="big">{count()}</div>
          <p className="muted" style={{ margin: '.4rem 0 0', fontSize: '.85rem' }}>
            {count('confirmed')} confirmados · {count('pending')} pendentes · {count('declined')} recusados</p></div>
        <div className="card"><div className="label">Tarefas pendentes</div><div className="big">{pending.length}</div></div>
      </div>
      <h2 style={{ margin: '2rem 0 .75rem' }}>Próximos compromissos</h2>
      <div className="card">
        {upcoming.length === 0 ? <p className="muted" style={{ margin: 0 }}>Nenhum compromisso com data. As tarefas do checklist aparecerão aqui.</p> :
          upcoming.map((t, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '.5rem 0', borderTop: i ? '1px solid var(--line)' : 0 }}>
              <span>{t.title}</span><span className="muted">{new Date(t.due_date + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
            </div>))}
      </div>
    </>
  );
}

import { createClient } from '@/lib/supabase/server';
import { addExpense, addCategory, deleteCategory, deleteExpense, markExpensePaid, seedCategories } from '../actions';
import { ConfirmButton } from '@/components/Bits';
import { brl, fmtDate } from '@/lib/money';

const ST: Record<string, string> = { pending: 'Pendente', partial: 'Parcial', paid: 'Pago', overdue: 'Atrasado' };

export default async function Financas() {
  const supabase = await createClient();
  const [{ data: w }, { data: cats }, { data: exp }] = await Promise.all([
    supabase.from('weddings').select('estimated_budget').single(),
    supabase.from('wedding_categories').select('id,name').order('name'),
    supabase.from('wedding_expenses').select('*').order('due_date', { ascending: true, nullsFirst: false }),
  ]);
  const budget = Number(w?.estimated_budget ?? 0);
  const planned = (exp ?? []).reduce((a, e) => a + Number(e.planned_amount), 0);
  const paid = (exp ?? []).reduce((a, e) => a + Number(e.paid_amount), 0);
  const today = new Date().toISOString().slice(0, 10);
  const catName = (id: string | null) => cats?.find((c) => c.id === id)?.name ?? 'Sem categoria';
  const byCat = (cats ?? []).map((c) => ({ ...c, planned: (exp ?? []).filter((e) => e.category_id === c.id).reduce((a, e) => a + Number(e.planned_amount), 0) }));
  const maxCat = Math.max(1, ...byCat.map((c) => c.planned));

  return (
    <>
      <h1>Finanças</h1>
      {planned > budget && budget > 0 && <div className="msg err" role="alert">Os valores previstos ({brl(planned)}) passaram do orçamento ({brl(budget)}).</div>}
      <div className="grid" style={{ margin: '1rem 0' }}>
        <div className="card"><div className="label">Orçamento</div><div className="big">{brl(budget)}</div></div>
        <div className="card"><div className="label">Previsto</div><div className="big">{brl(planned)}</div></div>
        <div className="card"><div className="label">Pago</div><div className="big">{brl(paid)}</div></div>
        <div className="card"><div className="label">A pagar</div><div className="big">{brl(planned - paid)}</div></div>
        <div className="card"><div className="label">Saldo do orçamento</div><div className={`big ${budget - planned < 0 ? 'warn' : ''}`}>{brl(budget - planned)}</div></div>
      </div>

      <h2 style={{ marginTop: '1.5rem' }}>Categorias</h2>
      {!cats?.length ? (
        <div className="card"><p className="muted" style={{ marginTop: 0 }}>Crie categorias para organizar as despesas.</p>
          <form action={seedCategories}><button className="btn">Criar categorias sugeridas</button></form></div>
      ) : (
        <div className="card">
          {byCat.map((c) => (
            <div key={c.id} className="row" style={{ border: 0, padding: '.35rem 0' }}>
              <span style={{ flex: '0 0 190px' }}>{c.name}</span>
              <div className="progress" style={{ flex: '1 1 120px', margin: 0 }}><i style={{ width: `${(c.planned / maxCat) * 100}%`, background: 'var(--gold)' }} /></div>
              <span className="muted" style={{ flex: '0 0 110px', textAlign: 'right' }}>{brl(c.planned)}</span>
              <ConfirmButton action={deleteCategory.bind(null, c.id)} label="Remover" message={`Remover a categoria ${c.name}? As despesas ficam sem categoria.`} />
            </div>))}
          <form action={addCategory} className="toolbar" style={{ marginTop: '.75rem' }}>
            <input name="name" className="input" placeholder="Nova categoria" required /><button className="btn ghost">Adicionar</button>
          </form>
        </div>
      )}

      <h2 style={{ margin: '1.5rem 0 .75rem' }}>Despesas</h2>
      <details className="card" style={{ marginBottom: '1rem' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Registrar despesa</summary>
        <form action={addExpense} style={{ marginTop: '1rem' }}>
          <div className="grid">
            <div className="field"><label>Descrição</label><input name="description" className="input" required /></div>
            <div className="field"><label>Categoria</label>
              <select name="category_id" className="input" defaultValue=""><option value="">Sem categoria</option>{cats?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="field"><label>Valor previsto (R$)</label><input name="planned_amount" inputMode="decimal" className="input" required /></div>
            <div className="field"><label>Valor já pago (R$)</label><input name="paid_amount" inputMode="decimal" className="input" defaultValue="0" /></div>
            <div className="field"><label>Parcelas</label><input name="installments_total" type="number" min={1} defaultValue={1} className="input" /></div>
            <div className="field"><label>Vencimento</label><input name="due_date" type="date" className="input" /></div>
          </div>
          <button className="btn">Salvar despesa</button>
        </form>
      </details>
      <div className="toolbar"><a className="btn ghost" href="/export/expenses">Exportar CSV</a></div>
      {!exp?.length ? <div className="card muted">Nenhuma despesa registrada ainda.</div> : exp.map((e) => {
        const late = e.payment_status !== 'paid' && e.due_date && e.due_date < today;
        const st = late ? 'overdue' : e.payment_status;
        return (
          <div className="card row" key={e.id}>
            <div style={{ flex: '1 1 220px' }}><strong>{e.description}</strong>
              <div className="muted" style={{ fontSize: '.88rem' }}>{catName(e.category_id)}{e.due_date ? ` · vence ${fmtDate(e.due_date)}` : ''}{e.installments_total > 1 ? ` · ${e.installments_total}x` : ''}</div></div>
            <div style={{ flex: '0 0 170px' }}>{brl(Number(e.paid_amount))} <span className="muted">de {brl(Number(e.planned_amount))}</span></div>
            <span className={`chip ${st}`}>{ST[st]}</span>
            {e.payment_status !== 'paid' && <form action={markExpensePaid.bind(null, e.id)}><button className="btn ghost" style={{ minHeight: 38, padding: '.3rem .8rem' }}>Marcar como paga</button></form>}
            <ConfirmButton action={deleteExpense.bind(null, e.id)} label="Excluir" message="Excluir esta despesa?" />
          </div>);
      })}
    </>
  );
}

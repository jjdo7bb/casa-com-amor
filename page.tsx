import { createClient } from '@/lib/supabase/server';
import { addTask, deleteTask, seedChecklist, setTaskStatus } from '../actions';
import { AutoSelect, ConfirmButton, PrintButton } from '@/components/Bits';
import { PERIODS } from '@/lib/periods';
import { fmtDate } from '@/lib/money';

const ST: [string, string][] = [['pending', 'Pendente'], ['in_progress', 'Em andamento'], ['done', 'Concluída']];
const PR: Record<string, string> = { low: 'Baixa', medium: 'Média', high: 'Alta' };

export default async function Checklist() {
  const supabase = await createClient();
  const { data: tasks } = await supabase.from('wedding_tasks').select('*').order('sort_order').order('created_at');
  const done = (tasks ?? []).filter((t) => t.status === 'done').length;

  return (
    <>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <h1 style={{ margin: 0 }}>Checklist</h1><PrintButton />
      </div>
      <p className="muted">{tasks?.length ? `${done} de ${tasks.length} tarefas concluídas` : 'Nenhuma tarefa ainda.'}</p>
      {!tasks?.length && (
        <div className="card no-print" style={{ marginBottom: '1rem' }}>
          <p style={{ marginTop: 0 }}>Comece com um checklist sugerido, com prazos calculados a partir da data do seu casamento. Você pode editar e excluir tudo depois.</p>
          <form action={seedChecklist}><button className="btn">Carregar checklist sugerido</button></form>
        </div>)}
      <details className="card no-print" style={{ marginBottom: '1rem' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Adicionar tarefa</summary>
        <form action={addTask} style={{ marginTop: '1rem' }}>
          <div className="grid">
            <div className="field"><label>Título</label><input name="title" className="input" required /></div>
            <div className="field"><label>Período</label><select name="period" className="input" defaultValue="12_months">{PERIODS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select></div>
            <div className="field"><label>Prazo</label><input name="due_date" type="date" className="input" /></div>
            <div className="field"><label>Prioridade</label><select name="priority" className="input" defaultValue="medium"><option value="low">Baixa</option><option value="medium">Média</option><option value="high">Alta</option></select></div>
            <div className="field"><label>Responsável</label><input name="assignee" className="input" /></div>
          </div>
          <div className="field"><label>Descrição</label><input name="description" className="input" /></div>
          <button className="btn">Salvar tarefa</button>
        </form>
      </details>
      {PERIODS.map((p) => {
        const list = (tasks ?? []).filter((t) => t.period === p.key);
        if (!list.length) return null;
        return (
          <section key={p.key} style={{ marginBottom: '1.25rem' }}>
            <h2>{p.label}</h2>
            {list.map((t) => (
              <div className="card row" key={t.id} style={{ opacity: t.status === 'done' ? 0.65 : 1 }}>
                <div style={{ flex: '1 1 240px' }}>
                  <strong style={{ textDecoration: t.status === 'done' ? 'line-through' : 'none' }}>{t.title}</strong>
                  <div className="muted" style={{ fontSize: '.88rem' }}>
                    {[`Prioridade ${PR[t.priority].toLowerCase()}`, t.due_date ? `prazo ${fmtDate(t.due_date)}` : '', t.assignee].filter(Boolean).join(' · ')}</div>
                  {t.description && <div className="muted" style={{ fontSize: '.85rem' }}>{t.description}</div>}
                </div>
                <AutoSelect action={setTaskStatus.bind(null, t.id)} name="status" value={t.status} options={ST} />
                <span className="no-print"><ConfirmButton action={deleteTask.bind(null, t.id)} label="Excluir" message="Excluir esta tarefa?" /></span>
              </div>))}
          </section>);
      })}
    </>
  );
}

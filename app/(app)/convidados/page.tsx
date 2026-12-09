import { createClient } from '@/lib/supabase/server';
import { addGuest, updateGuest, deleteGuest } from '../actions';
import { AutoSelect, ConfirmButton } from '@/components/Bits';

const RSVP: [string, string][] = [['pending', 'Pendente'], ['confirmed', 'Confirmado'], ['declined', 'Recusado']];
const INVITE: [string, string][] = [['not_sent', 'Convite não enviado'], ['sent', 'Convite enviado'], ['delivered', 'Convite entregue']];

export default async function Convidados({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = '', status = '' } = await searchParams;
  const supabase = await createClient();
  const clean = q.replace(/[%,()*]/g, ' ').trim();
  let query = supabase.from('wedding_guests').select('*').order('first_name');
  if (clean) query = query.or(`first_name.ilike.%${clean}%,last_name.ilike.%${clean}%,family_group.ilike.%${clean}%`);
  if (['pending', 'confirmed', 'declined'].includes(status)) query = query.eq('rsvp_status', status);
  const [{ data: guests }, { data: all }] = await Promise.all([query, supabase.from('wedding_guests').select('rsvp_status,companions')]);
  const sum = (st?: string) => (all ?? []).filter((g) => !st || g.rsvp_status === st).reduce((a, g) => a + 1 + g.companions, 0);

  return (
    <>
      <h1>Convidados</h1>
      <div className="grid" style={{ margin: '1rem 0' }}>
        {([['Total de pessoas', sum()], ['Confirmados', sum('confirmed')], ['Pendentes', sum('pending')], ['Recusados', sum('declined')]] as const).map(([l, v]) => (
          <div className="card" key={l}><div className="label">{l}</div><div className="big">{v}</div></div>))}
      </div>

      <details className="card" style={{ marginBottom: '1rem' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Adicionar convidado</summary>
        <form action={addGuest} style={{ marginTop: '1rem' }}>
          <div className="grid">
            <div className="field"><label>Nome</label><input name="first_name" className="input" required /></div>
            <div className="field"><label>Sobrenome</label><input name="last_name" className="input" /></div>
            <div className="field"><label>Telefone</label><input name="phone" className="input" inputMode="tel" /></div>
            <div className="field"><label>Grupo familiar</label><input name="family_group" className="input" /></div>
            <div className="field"><label>Acompanhantes</label><input name="companions" type="number" min={0} defaultValue={0} className="input" /></div>
          </div>
          <div className="field"><label>Observações</label><input name="notes" className="input" /></div>
          <button className="btn">Salvar convidado</button>
        </form>
      </details>

      <form className="toolbar" method="get">
        <input name="q" defaultValue={q} placeholder="Buscar por nome ou grupo" className="input" aria-label="Buscar" />
        <select name="status" defaultValue={status} className="input" aria-label="Filtrar por presença">
          <option value="">Todos</option>{RSVP.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn ghost">Filtrar</button>
        <a className="btn ghost" href="/export/guests">Exportar CSV</a>
      </form>

      {!guests?.length ? (
        <div className="card muted">{all?.length ? 'Nenhum convidado encontrado com esse filtro.' : 'Você ainda não cadastrou convidados. Use “Adicionar convidado” para começar.'}</div>
      ) : guests.map((g) => (
        <div className="card row" key={g.id}>
          <div style={{ flex: '1 1 220px' }}>
            <strong>{g.first_name} {g.last_name}</strong>
            <div className="muted" style={{ fontSize: '.88rem' }}>
              {[g.family_group, g.phone, g.companions ? `+${g.companions} acompanhante(s)` : ''].filter(Boolean).join(' · ') || 'Sem detalhes'}
            </div>
            {g.notes && <div className="muted" style={{ fontSize: '.85rem' }}>{g.notes}</div>}
          </div>
          <AutoSelect action={updateGuest.bind(null, g.id)} name="rsvp_status" value={g.rsvp_status} options={RSVP} />
          <AutoSelect action={updateGuest.bind(null, g.id)} name="invite_status" value={g.invite_status} options={INVITE} />
          <details>
            <summary className="btn ghost" style={{ minHeight: 38, padding: '.3rem .8rem' }}>Editar</summary>
            <form action={updateGuest.bind(null, g.id)} className="edit">
              <input name="first_name" defaultValue={g.first_name} className="input" required aria-label="Nome" />
              <input name="last_name" defaultValue={g.last_name ?? ''} className="input" placeholder="Sobrenome" />
              <input name="phone" defaultValue={g.phone ?? ''} className="input" placeholder="Telefone" />
              <input name="family_group" defaultValue={g.family_group ?? ''} className="input" placeholder="Grupo" />
              <input name="companions" type="number" min={0} defaultValue={g.companions} className="input" aria-label="Acompanhantes" />
              <input name="notes" defaultValue={g.notes ?? ''} className="input" placeholder="Observações" />
              <button className="btn" style={{ minHeight: 38 }}>Salvar</button>
            </form>
          </details>
          <ConfirmButton action={deleteGuest.bind(null, g.id)} label="Excluir" message={`Excluir ${g.first_name}?`} />
        </div>
      ))}
    </>
  );
}

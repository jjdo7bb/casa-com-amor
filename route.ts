import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const RSVP: Record<string, string> = { pending: 'Pendente', confirmed: 'Confirmado', declined: 'Recusado' };
const PAY: Record<string, string> = { pending: 'Pendente', partial: 'Parcial', paid: 'Pago', overdue: 'Atrasado' };

export async function GET(_: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new NextResponse('Não autorizado', { status: 401 });
  let head: string[], rows: unknown[][];
  if (kind === 'guests') {
    const { data } = await supabase.from('wedding_guests').select('*').order('first_name');
    head = ['Nome', 'Sobrenome', 'Telefone', 'Grupo', 'Acompanhantes', 'Presença', 'Observações'];
    rows = (data ?? []).map((g) => [g.first_name, g.last_name, g.phone, g.family_group, g.companions, RSVP[g.rsvp_status], g.notes]);
  } else if (kind === 'expenses') {
    const [{ data }, { data: cats }] = await Promise.all([supabase.from('wedding_expenses').select('*').order('due_date'), supabase.from('wedding_categories').select('id,name')]);
    head = ['Descrição', 'Categoria', 'Previsto', 'Pago', 'Parcelas', 'Vencimento', 'Status'];
    rows = (data ?? []).map((e) => [e.description, cats?.find((c) => c.id === e.category_id)?.name, e.planned_amount, e.paid_amount, e.installments_total, e.due_date, PAY[e.payment_status]]);
  } else return new NextResponse('Não encontrado', { status: 404 });
  const csv = '\uFEFF' + [head, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${kind}.csv"` } });
}

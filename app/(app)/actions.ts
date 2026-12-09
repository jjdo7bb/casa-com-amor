'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { parseMoney } from '@/lib/money';
import { DEFAULT_TASKS, PERIODS } from '@/lib/periods';

async function ctx() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: w } = await supabase.from('weddings').select('id,wedding_date').single();
  if (!w) redirect('/onboarding');
  return { supabase, wid: w.id as string, date: w.wedding_date as string | null };
}
const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const money = (f: FormData, k: string) => { const n = parseMoney(s(f, k) || '0'); return Number.isFinite(n) && n >= 0 ? n : 0; };

// ---------- Convidados ----------
export async function addGuest(f: FormData) {
  const { supabase, wid } = await ctx();
  if (!s(f, 'first_name')) return;
  await supabase.from('wedding_guests').insert({
    wedding_id: wid, first_name: s(f, 'first_name'), last_name: s(f, 'last_name') || null, phone: s(f, 'phone') || null,
    family_group: s(f, 'family_group') || null, companions: Math.max(0, parseInt(s(f, 'companions')) || 0), notes: s(f, 'notes') || null,
  });
  revalidatePath('/convidados'); revalidatePath('/dashboard');
}
export async function updateGuest(id: string, f: FormData) {
  const { supabase } = await ctx();
  const patch: Record<string, unknown> = {};
  if (f.has('first_name')) Object.assign(patch, { first_name: s(f, 'first_name'), last_name: s(f, 'last_name') || null, phone: s(f, 'phone') || null,
    family_group: s(f, 'family_group') || null, companions: Math.max(0, parseInt(s(f, 'companions')) || 0), notes: s(f, 'notes') || null });
  if (['pending', 'confirmed', 'declined'].includes(s(f, 'rsvp_status'))) patch.rsvp_status = s(f, 'rsvp_status');
  if (['not_sent', 'sent', 'delivered'].includes(s(f, 'invite_status'))) patch.invite_status = s(f, 'invite_status');
  if (Object.keys(patch).length) await supabase.from('wedding_guests').update(patch).eq('id', id);
  revalidatePath('/convidados'); revalidatePath('/dashboard');
}
export async function deleteGuest(id: string) {
  const { supabase } = await ctx();
  await supabase.from('wedding_guests').delete().eq('id', id);
  revalidatePath('/convidados'); revalidatePath('/dashboard');
}

// ---------- Finanças ----------
const CATS = ['Espaço', 'Buffet', 'Decoração e flores', 'Fotografia e filmagem', 'Música', 'Vestido e traje', 'Beleza', 'Bolo e doces', 'Convites e papelaria', 'Cerimonial', 'Outros'];
export async function seedCategories() {
  const { supabase, wid } = await ctx();
  const { count } = await supabase.from('wedding_categories').select('id', { count: 'exact', head: true });
  if (count) return;
  await supabase.from('wedding_categories').insert(CATS.map((name) => ({ wedding_id: wid, name })));
  revalidatePath('/financas');
}
export async function addCategory(f: FormData) {
  const { supabase, wid } = await ctx();
  if (!s(f, 'name')) return;
  await supabase.from('wedding_categories').insert({ wedding_id: wid, name: s(f, 'name') });
  revalidatePath('/financas');
}
export async function deleteCategory(id: string) {
  const { supabase } = await ctx();
  await supabase.from('wedding_categories').delete().eq('id', id);
  revalidatePath('/financas');
}
function status(planned: number, paid: number, due: string | null) {
  if (planned > 0 && paid >= planned) return 'paid';
  if (due && due < new Date().toISOString().slice(0, 10)) return 'overdue';
  return paid > 0 ? 'partial' : 'pending';
}
export async function addExpense(f: FormData) {
  const { supabase, wid } = await ctx();
  if (!s(f, 'description')) return;
  const planned = money(f, 'planned_amount'), paid = money(f, 'paid_amount'), due = s(f, 'due_date') || null;
  await supabase.from('wedding_expenses').insert({
    wedding_id: wid, description: s(f, 'description'), category_id: s(f, 'category_id') || null, planned_amount: planned, paid_amount: paid,
    installments_total: Math.max(1, parseInt(s(f, 'installments_total')) || 1), due_date: due, payment_status: status(planned, paid, due),
  });
  revalidatePath('/financas'); revalidatePath('/dashboard');
}
export async function markExpensePaid(id: string) {
  const { supabase } = await ctx();
  const { data: e } = await supabase.from('wedding_expenses').select('planned_amount,installments_total').eq('id', id).single();
  if (!e) return;
  await supabase.from('wedding_expenses').update({ paid_amount: e.planned_amount, installments_paid: e.installments_total, payment_status: 'paid', paid_at: new Date().toISOString().slice(0, 10) }).eq('id', id);
  revalidatePath('/financas'); revalidatePath('/dashboard');
}
export async function deleteExpense(id: string) {
  const { supabase } = await ctx();
  await supabase.from('wedding_expenses').delete().eq('id', id);
  revalidatePath('/financas'); revalidatePath('/dashboard');
}

// ---------- Checklist ----------
export async function seedChecklist() {
  const { supabase, wid, date } = await ctx();
  const { count } = await supabase.from('wedding_tasks').select('id', { count: 'exact', head: true });
  if (count) return;
  const days = Object.fromEntries(PERIODS.map((p) => [p.key, p.days]));
  const base = date ? new Date(date + 'T00:00:00') : null;
  const due = (k: string) => { if (!base) return null; const d = new Date(base); d.setDate(d.getDate() - days[k]); return d.toISOString().slice(0, 10); };
  await supabase.from('wedding_tasks').insert(DEFAULT_TASKS.map(([period, title, priority], i) => ({ wedding_id: wid, period, title, priority, due_date: due(period), sort_order: i })));
  revalidatePath('/checklist'); revalidatePath('/dashboard');
}
export async function addTask(f: FormData) {
  const { supabase, wid } = await ctx();
  const period = s(f, 'period');
  if (!s(f, 'title') || !PERIODS.some((p) => p.key === period)) return;
  await supabase.from('wedding_tasks').insert({
    wedding_id: wid, period, title: s(f, 'title'), description: s(f, 'description') || null, due_date: s(f, 'due_date') || null,
    priority: ['low', 'medium', 'high'].includes(s(f, 'priority')) ? s(f, 'priority') : 'medium', assignee: s(f, 'assignee') || null, is_custom: true, sort_order: 999,
  });
  revalidatePath('/checklist'); revalidatePath('/dashboard');
}
export async function setTaskStatus(id: string, f: FormData) {
  const { supabase } = await ctx();
  const st = s(f, 'status');
  if (!['pending', 'in_progress', 'done'].includes(st)) return;
  await supabase.from('wedding_tasks').update({ status: st }).eq('id', id);
  revalidatePath('/checklist'); revalidatePath('/dashboard');
}
export async function deleteTask(id: string) {
  const { supabase } = await ctx();
  await supabase.from('wedding_tasks').delete().eq('id', id);
  revalidatePath('/checklist'); revalidatePath('/dashboard');
}

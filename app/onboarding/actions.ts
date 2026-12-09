'use server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { parseMoney } from '@/lib/money';

export type OnboardingState = { error?: string };

export async function saveWedding(_: OnboardingState, form: FormData): Promise<OnboardingState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const s = (k: string) => String(form.get(k) ?? '').trim();
  const budget = parseMoney(s('estimated_budget'));
  if (!s('partner1_name') || !s('partner2_name')) return { error: 'Informe o nome das duas pessoas.' };
  if (!s('wedding_date')) return { error: 'Informe a data do casamento.' };
  if (!Number.isFinite(budget) || budget < 0) return { error: 'Informe um orçamento válido.' };

  const { error } = await supabase.from('weddings').upsert({
    owner_id: user.id,
    partner1_name: s('partner1_name'), partner2_name: s('partner2_name'),
    wedding_date: s('wedding_date'), city: s('city'), venue: s('venue'),
    estimated_budget: budget, style: s('style'), onboarding_completed: true,
  }, { onConflict: 'owner_id' });
  if (error) return { error: 'Não foi possível salvar. Tente novamente.' };
  redirect('/dashboard');
}

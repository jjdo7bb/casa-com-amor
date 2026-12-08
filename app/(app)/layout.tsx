import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { createClient } from '@/lib/supabase/server';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: wedding } = await supabase.from('weddings').select('onboarding_completed').maybeSingle();
  if (!wedding?.onboarding_completed) redirect('/onboarding');
  const { data: ent } = await supabase.from('user_entitlements').select('id').eq('entitlement', 'stationery').eq('status', 'active').limit(1);
  return (
    <div className="app">
      <Sidebar hasStationery={!!ent?.length} />
      <main className="main">{children}</main>
    </div>
  );
}

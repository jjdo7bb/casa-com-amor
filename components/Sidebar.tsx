'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Sidebar({ hasStationery }: { hasStationery: boolean }) {
  const path = usePathname();
  const cls = (p: string) => (path.startsWith(p) ? 'active' : '');
  return (
    <nav className="side" aria-label="Principal">
      <div className="brand" style={{ padding: '.5rem .85rem 1.25rem' }}>Casa com Amor</div>
      <Link href="/dashboard" className={cls('/dashboard')}>Painel</Link>
      <Link href="/papelaria" className={cls('/papelaria')}>Kit de Papelaria{hasStationery ? '' : ' 🔒'}</Link>
      <form action="/auth/signout" method="post" style={{ marginTop: 'auto' }}>
        <button className="nav" type="submit">Sair</button>
      </form>
    </nav>
  );
}

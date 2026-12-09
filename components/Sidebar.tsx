'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [['/dashboard', 'Painel'], ['/financas', 'Finanças'], ['/convidados', 'Convidados'], ['/checklist', 'Checklist']];

export default function Sidebar({ hasStationery }: { hasStationery: boolean }) {
  const path = usePathname();
  const cls = (p: string) => (path.startsWith(p) ? 'active' : '');
  return (
    <nav className="side no-print" aria-label="Principal">
      <div className="brand" style={{ padding: '.5rem .85rem 1.25rem' }}>Casa com Amor</div>
      {LINKS.map(([href, label]) => <Link key={href} href={href} className={cls(href)}>{label}</Link>)}
      <Link href="/papelaria" className={cls('/papelaria')}>
        Kit de Papelaria
        {!hasStationery && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-label="bloqueado">
            <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>)}
      </Link>
      <form action="/auth/signout" method="post" style={{ marginTop: 'auto' }}>
        <button className="nav" type="submit">Sair</button>
      </form>
    </nav>
  );
}

'use client';
import { useEffect, useState, useTransition } from 'react';
export function ConfirmButton({ action, label, message, className = 'btn ghost' }: { action: () => Promise<void>; label: string; message: string; className?: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      <button className={className} style={{ minHeight: 38, padding: '.3rem .8rem' }}>{label}</button>
    </form>
  );
}
export function AutoSelect({ action, name, value, options }: { action: (f: FormData) => Promise<void>; name: string; value: string; options: [string, string][] }) {
  const [current, setCurrent] = useState(value);
  const [pending, start] = useTransition();
  useEffect(() => { setCurrent(value); }, [value]);
  return (
    <select
      value={current}
      disabled={pending}
      className="input"
      style={{ minHeight: 38, padding: '.3rem .5rem', width: 'auto' }}
      aria-label={name}
      onChange={(e) => {
        const next = e.target.value;
        const previous = current;
        setCurrent(next);
        const fd = new FormData();
        fd.set(name, next);
        start(async () => { try { await action(fd); } catch { setCurrent(previous); } });
      }}
    >
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
export function PrintButton() { return <button className="btn ghost no-print" onClick={() => window.print()}>Imprimir</button>; }

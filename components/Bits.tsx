'use client';
export function ConfirmButton({ action, label, message, className = 'btn ghost' }: { action: () => Promise<void>; label: string; message: string; className?: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      <button className={className} style={{ minHeight: 38, padding: '.3rem .8rem' }}>{label}</button>
    </form>
  );
}
export function AutoSelect({ action, name, value, options }: { action: (f: FormData) => Promise<void>; name: string; value: string; options: [string, string][] }) {
  return (
    <form action={action}>
      <select name={name} defaultValue={value} className="input" style={{ minHeight: 38, padding: '.3rem .5rem' }} onChange={(e) => e.currentTarget.form?.requestSubmit()} aria-label={name}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </form>
  );
}
export function PrintButton() { return <button className="btn ghost no-print" onClick={() => window.print()}>Imprimir</button>; }

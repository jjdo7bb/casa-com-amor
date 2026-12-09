export function parseMoney(raw: string): number {
  let s = raw.replace(/R\$|\s/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const fmtDate = (d?: string | null) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '');

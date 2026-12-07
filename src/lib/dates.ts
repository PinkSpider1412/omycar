const pad = (n: number) => String(n).padStart(2, '0');

/** Today's date as JJ/MM/AAAA. */
export function todayFR(): string {
  const d = new Date();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Converts JJ/MM/AAAA to YYYY-MM-DD, or returns null if the date is invalid. */
export function parseFR(value: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [, d, m, y] = match.map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** YYYY-MM-DD -> JJ/MM/AAAA */
export function formatFR(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** YYYY-MM-DD -> JJ/MM/AA */
export function formatShort(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y.slice(2)}`;
}

/** YYYY-MM -> MM/AA */
export function formatMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  return `${m}/${y.slice(2)}`;
}

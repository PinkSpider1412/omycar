import { formatMonth, formatShort } from '@/lib/dates';
import type { LogEntry } from '@/store/car-store';

export type Datum = { label: string; value: number };

const MAX_MONTHS = 6;

function sumByMonth(logs: LogEntry[]): Datum[] {
  const totals = new Map<string, number>();
  for (const log of logs) {
    if (!log.amount) continue;
    const month = log.date.slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + log.amount);
  }
  return [...totals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-MAX_MONTHS)
    .map(([month, value]) => ({ label: formatMonth(month), value }));
}

export function monthlySpending(logs: LogEntry[]): Datum[] {
  return sumByMonth(logs);
}

export function monthlyFuelSpending(logs: LogEntry[]): Datum[] {
  return sumByMonth(logs.filter((l) => l.type === 'carburant'));
}

/** One point per date: the highest odometer reading recorded that day. */
export function mileageGrowth(logs: LogEntry[]): Datum[] {
  const byDate = new Map<string, number>();
  for (const log of logs) {
    if (log.km == null) continue;
    byDate.set(log.date, Math.max(byDate.get(log.date) ?? 0, log.km));
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ label: formatShort(date), value }));
}

/** Rounds up to a readable axis maximum (1, 2, 2.5, 5 × 10^n). */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (step * pow >= value) return step * pow;
  }
  return 10 * pow;
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' ');
}

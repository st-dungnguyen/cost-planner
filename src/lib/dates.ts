const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const DAY_MS = 86_400_000;

const pad = (n: number) => String(n).padStart(2, '0');

export function parseISODate(s?: string): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3]);
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function eventDateTime(date?: string, time?: string): Date | null {
  const d = parseISODate(date);
  if (!d) return null;
  const t = time && /^(\d{2}):(\d{2})$/.exec(time);
  if (t) d.setHours(+t[1], +t[2]);
  return d;
}

export function addDays(iso: string, n: number): string {
  const d = parseISODate(iso);
  if (!d) return iso;
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Calendar days from today to the date (negative = in the past). */
export function daysFromToday(iso: string, now: Date = new Date()): number | null {
  const d = parseISODate(iso);
  if (!d) return null;
  return Math.round((startOfDay(d) - startOfDay(now)) / DAY_MS);
}

/** "2026-12-12" → "Thứ bảy, 12/12/2026" */
export function formatDateVi(iso: string): string {
  const d = parseISODate(iso);
  if (!d) return '';
  return `${WEEKDAYS[d.getDay()]}, ${formatShortDate(iso)}`;
}

export function formatShortDate(iso: string): string {
  const d = parseISODate(iso);
  if (!d) return '';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function relativeLabel(days: number): string {
  if (days === 0) return 'Hôm nay';
  if (days === 1) return 'Ngày mai';
  if (days === -1) return 'Hôm qua';
  return days > 0 ? `Còn ${days} ngày` : `Đã qua ${-days} ngày`;
}

export function offsetLabel(days: number): string {
  if (days >= 60) return `trước ${Math.round(days / 30)} tháng`;
  if (days >= 14) return `trước ${Math.round(days / 7)} tuần`;
  return `trước ${days} ngày`;
}

export interface CountdownParts {
  past: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function countdown(target: Date, now: Date): CountdownParts {
  const ms = target.getTime() - now.getTime();
  const abs = Math.abs(ms);
  return {
    past: ms <= 0,
    days: Math.floor(abs / DAY_MS),
    hours: Math.floor((abs % DAY_MS) / 3_600_000),
    minutes: Math.floor((abs % 3_600_000) / 60_000),
    seconds: Math.floor((abs % 60_000) / 1000),
  };
}

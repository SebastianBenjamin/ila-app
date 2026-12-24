// Days are whole numbers: days since 1 January 1970, in the phone's own time zone.
// Months run from payday to the day before the next one.
export type Day = number;
const MS = 864e5;
export const today = (now = new Date()): Day => Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / MS);
export const utc = (d: Day) => new Date(d * MS);
export const dayOf = (y: number, m: number, date: number): Day => Math.floor(Date.UTC(y, m, date) / MS);
export const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const weekday = (d: Day) => (((d + 3) % 7) + 7) % 7; // 0 = Monday
export const short = (d: Day) => `${utc(d).getUTCDate()} ${MON[utc(d).getUTCMonth()].slice(0, 3)}`;
export const long = (d: Day) => `${WEEK[weekday(d)]} ${utc(d).getUTCDate()} ${MON[utc(d).getUTCMonth()]}`;
export const iso = (d: Day) => utc(d).toISOString().slice(0, 10);
export const fromIso = (s: string): Day | null => {
  const t = Date.parse(s + 'T00:00:00Z');
  return Number.isNaN(t) ? null : Math.floor(t / MS);
};
export const addMonths = (d: Day, k: number): Day => {
  const t = utc(d),
    y = t.getUTCFullYear(),
    m = t.getUTCMonth() + k,
    first = new Date(Date.UTC(y, m, 1));
  return dayOf(first.getUTCFullYear(), first.getUTCMonth(), Math.min(t.getUTCDate(), daysIn(first.getUTCFullYear(), first.getUTCMonth())));
};
// A period is a pay month, counted as year * 12 + month of its first day.
export const periodStart = (p: number, pay: number): Day => {
  const y = Math.floor(p / 12),
    m = p - y * 12;
  return dayOf(y, m, Math.min(pay, daysIn(y, m)));
};
export const periodOf = (d: Day, pay: number) => {
  const t = utc(d),
    p = t.getUTCFullYear() * 12 + t.getUTCMonth();
  return d >= periodStart(p, pay) ? p : p - 1;
};
export const periodEnd = (p: number, pay: number): Day => periodStart(p + 1, pay) - 1;
export const periodName = (p: number, year = false) => MON[((p % 12) + 12) % 12] + (year ? ` ${Math.floor(p / 12)}` : '');
export const range = (a: Day, z: Day) => Array.from({ length: Math.max(0, z - a + 1) }, (_, i) => a + i);
export const inDays = (n: number) => (n < 0 ? 'late' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

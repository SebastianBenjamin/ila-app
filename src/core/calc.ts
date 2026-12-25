import { addMonths, Day, periodEnd, periodOf, periodStart, range, weekday } from './dates';
import { Account, Bill, Category, Jar, JAR_TYPES, Loan, Plan, Repeat, Spend, State } from './model';
import { kindFor, share as portion } from './kinds';

export const rs = (n: number) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
export const sum = <T>(l: T[], f: (x: T) => number) => l.reduce((t, x) => t + f(x), 0);
export const total = (l: { amount: number }[]) => sum(l, x => x.amount);
export const within = <T extends { day: Day }>(l: T[], a: Day, z: Day) => l.filter(x => x.day >= a && x.day <= z);
export const newestFirst = <T extends { day: Day }>(l: T[]) =>
  l
    .map((x, i) => [x, i] as const)
    .sort((a, b) => b[0].day - a[0].day || b[1] - a[1])
    .map(x => x[0]);

// Every date a repeating item falls on between a and z.
export function dates(x: Repeat, a: Day, z: Day): Day[] {
  const o: Day[] = [];
  if (x.repeat === 'once') return x.day >= a && x.day <= z ? [x.day] : [];
  const every = Math.max(1, x.every || 30);
  let k = Math.max(0, x.repeat === 'days' ? Math.floor((a - x.day) / every) : Math.floor((a - x.day) / 31) - 1);
  for (; ; k++) {
    const d = x.repeat === 'month' ? addMonths(x.day, k) : x.day + k * every;
    if (d > z) return o;
    if (d >= a) o.push(d);
  }
}
export type Due = { bill: Bill; day: Day; paid: boolean };
export const billsBetween = (s: State, a: Day, z: Day): Due[] =>
  s.bills
    .flatMap(bill => dates(bill, a, z).map(day => ({ bill, day, paid: bill.paid.some(p => p.due === day) })))
    .sort((p, q) => p.day - q.day);
export const incomeBetween = (s: State, a: Day, z: Day) =>
  s.sources
    .flatMap(source => dates(source, a, z).map(day => ({ source, day, got: source.got.includes(day) })))
    .sort((p, q) => p.day - q.day);
export const repeats = (x: Repeat) => (x.repeat === 'month' ? 'Monthly' : x.repeat === 'days' ? `Every ${x.every} days` : 'One time');

// What a plan takes out of pay month p. "save" spreads it over the months up to the one it is due in.
export const takes = (x: Plan, p: number) =>
  x.how === 'every'
    ? p >= x.period
      ? x.amount
      : 0
    : x.how === 'save'
      ? p >= x.from && p <= x.period
        ? Math.round(x.amount / (x.period - x.from + 1))
        : 0
      : x.period === p
        ? x.amount
        : 0;
export const planned = (s: State, p: number, kind: Plan['kind']) =>
  sum(
    s.plans.filter(x => x.kind === kind),
    x => takes(x, p),
  );
export const owed = (l: Loan) => Math.max(0, l.amount - l.back);

export function balance(s: State, a: Account) {
  const paid = sum(s.bills, b =>
    sum(
      b.paid.filter(p => p.account === a.id),
      p => p.amount,
    ),
  );
  return (
    a.opening * (a.type === 'card' ? -1 : 1) -
    total(s.spends.filter(e => e.account === a.id)) +
    total(s.incomes.filter(e => e.account === a.id)) +
    sum(s.moves, m => (m.to === a.id ? m.amount : 0) - (m.from === a.id ? m.amount : 0)) -
    paid
  );
}

export type View = ReturnType<typeof calc>;
export function calc(s: State, now: Day) {
  const period = periodOf(now, s.payday),
    start = periodStart(period, s.payday),
    end = periodEnd(period, s.payday),
    daysLeft = end - now + 1;
  const spends = within(s.spends, start, end),
    moves = within(s.moves, start, end),
    isLoan = (id: string) => s.loans.some(l => l.id === id),
    isAccount = (id: string) => s.accounts.some(x => x.id === id);
  const bills = total(billsBetween(s, start, end).map(d => ({ amount: d.bill.paid.find(p => p.due === d.day)?.amount ?? d.bill.amount })));
  const jars = sum(s.jars, j => j.monthly) + planned(s, period, 'goal'),
    plans = planned(s, period, 'spend');
  const jarExtra = sum(
    moves.filter(m => m.extra),
    m => (isAccount(m.from) ? m.amount : -m.amount),
  );
  const people = sum(moves, m => (isLoan(m.from) ? m.amount : 0) - (isLoan(m.to) ? m.amount : 0));
  const repay = sum(
    s.loans.filter(l => l.kind === 'borrowed' && l.due !== null && l.due >= start && l.due <= end),
    owed,
  );
  const unplanned = total(spends.filter(e => e.as === 'unplanned')),
    income = total(within(s.incomes, start, end));
  // What this month's income leaves for everyday spending. Using more than the cushion eats into it.
  const plan = income - bills - jars - plans - s.cushion - jarExtra + people - repay;
  const out = total(spends.filter(e => !e.as)) + Math.max(0, unplanned - s.cushion),
    todays = spends.filter(e => e.day === now && !e.as);
  // The accounts have the last word: income that is no longer there cannot be spent. That happens when someone starts in the
  // middle of a month, or did not note everything. From the balances comes off what is still set aside this month.
  const unpaid = total(billsBetween(s, start, end).flatMap(d => (d.paid ? [] : [d.bill]))),
    unfilled = sum(s.jars, j => (j.filled === period ? 0 : j.monthly)),
    saved = sum(s.plans, x =>
      x.done ? 0 : x.how === 'save' ? sum(range(x.from, Math.min(period, x.period)), p => takes(x, p)) : takes(x, period),
    );
  const have = sum(s.accounts, a => balance(s, a)) - unpaid - unfilled - saved - Math.max(0, s.cushion - unplanned) - repay,
    gone = Math.max(0, plan - out - have),
    pool = plan - gone;
  const counted = s.daily.own ? todays.filter(e => s.kinds.some(k => k.every && k.name === e.category)) : todays,
    used = total(counted);
  const share = Math.floor((pool - out + total(todays)) / daysLeft),
    next = daysLeft > 1 ? Math.floor((pool - out) / (daysLeft - 1)) : 0;
  const limitOn = (d: Day) => (s.daily.own ? (weekday(d) > 4 ? s.daily.weekend : s.daily.weekday) : Math.max(0, d === now ? share : next));
  // An amount the person chose is still never more than there is.
  const limit = s.daily.own ? Math.max(0, Math.min(limitOn(now), Math.floor(pool - out + used))) : Math.max(0, share),
    rest = (s.daily.own ? limit : share) - used;
  const ahead = sum(range(now + 1, end), limitOn),
    spare = s.daily.own ? pool - out - Math.max(0, rest) - ahead : pool - out;
  // Auto split: every category gets its weight of the money. What it already used comes out of its own part first, and the day's
  // amount is divided by what each has left, so a category that ran ahead slows down and the others keep theirs.
  const all = portion(
      Math.max(0, pool),
      s.kinds.map(k => k.weight),
    ),
    mine = (l: Spend[], k: string) => total(l.filter(e => e.category === k && !e.as)),
    room = s.kinds.map((k, i) => Math.max(0, all[i] - mine(spends, k.name) + mine(todays, k.name))),
    daily = portion(Math.max(0, share), room.some(x => x > 0) ? room : s.kinds.map(k => k.weight));
  const parts = s.kinds.map((k, i) => {
    const spent = mine(spends, k.name),
      now_ = mine(todays, k.name);
    return { ...k, amount: all[i], spent, left: all[i] - spent, day: daily[i], used: now_, dayLeft: daily[i] - now_ };
  });
  const days = range(start, end).map(d => total(spends.filter(e => e.day === d)));
  return {
    now,
    period,
    start,
    end,
    daysLeft,
    pool,
    gone,
    free: pool - out,
    own: s.daily.own,
    parts,
    out,
    bills,
    jars,
    plans,
    unplanned,
    income,
    limit,
    used,
    rest,
    spare,
    share,
    next,
    limitOn,
    days,
    index: now - start,
    spends,
    today: spends.filter(e => e.day === now),
    counted,
    left: limit > 0 ? Math.max(0, Math.min(1, rest / limit)) : 0,
    max: Math.max(1, ...days, limit, s.daily.own ? s.daily.weekend : share),
  };
}
// A category's budget for the pay month: its part of the auto split, or the one the person set.
export const budgetOf = (s: State, v: View, c: Category) => (v.own ? (s.budgets[c] ?? 0) : (v.parts.find(p => p.name === c)?.amount ?? 0));
export const spentOn = (v: View, c: Category) => total(v.spends.filter(e => e.category === c && !e.as));

// ---------- jars. Interest is compounded each quarter; a market rate is only the person's own guess for a year.
export const monthlyRate = (j: Jar) => {
  const y = (j.rate || 0) / 100,
    g = JAR_TYPES[j.type].group;
  return g === 'interest' ? (1 + y / 4) ** (1 / 3) - 1 : g === 'market' ? (1 + y) ** (1 / 12) - 1 : 0;
};
export function monthsToTarget(j: Jar): number | null {
  if (!j.target) return null;
  let v = j.value,
    m = 0;
  while (v < j.target && m < 600) {
    v = v * (1 + monthlyRate(j)) + j.monthly;
    m++;
  }
  return m < 600 ? m : -1;
}

// ---------- quick taps: things bought more than once at the same price, most often first
export function habits(s: State, now: Day, n = 4) {
  const seen = new Map<string, { name: string; category: Category; count: number; amounts: Map<number, number> }>();
  for (const e of s.spends)
    if (e.day > now - 60 && !e.as) {
      const k = e.name.toLowerCase(),
        x = seen.get(k) ?? { name: e.name, category: e.category, count: 0, amounts: new Map() };
      x.count++;
      x.category = e.category;
      x.amounts.set(e.amount, (x.amounts.get(e.amount) ?? 0) + 1);
      seen.set(k, x);
    }
  const l = [...seen.values()]
    .map(x => {
      const [amount, times] = [...x.amounts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
      return { name: x.name, category: x.category, amount, times };
    })
    .filter(x => x.times > 1)
    .sort((a, b) => b.times - a.times)
    .map(({ times, ...x }) => x);
  for (const [name, amount, category] of [
    ['Chai', 20, kindFor(s, 'Food')],
    ['Lunch', 120, kindFor(s, 'Food')],
    ['Petrol', 300, kindFor(s, 'Transport')],
    ['Snacks', 50, kindFor(s, 'Food')],
  ] as [string, number, Category][])
    if (!l.some(x => x.name === name)) l.push({ name, amount, category });
  return l.slice(0, n);
}
export const nameOf = (s: State, id: string) =>
  s.accounts.find(a => a.id === id)?.name ?? s.jars.find(j => j.id === id)?.name ?? s.loans.find(l => l.id === id)?.who ?? 'Deleted';
export const primary = (s: State) => (s.accounts.some(a => a.id === s.primary) ? s.primary : (s.accounts[0]?.id ?? 'bank'));
export const line = (s: State, e: Spend) => `${e.category}, ${nameOf(s, e.account)}${e.as ? `, ${e.as}` : ''}`;

import { budgetOf, balance, billsBetween, calc, incomeBetween, nameOf, owed, rs, spentOn, sum } from './calc';
import { Day, inDays, periodName, short, utc, dayOf, daysIn } from './dates';
import { AlertKind, State } from './model';
export type Alert = { id: string; kind: AlertKind; title: string; text: string; to: string };
export function nextDate(now: Day, date: number): Day {
  const t = utc(now),
    y = t.getUTCFullYear(),
    m = t.getUTCMonth(),
    f = (k: number) => {
      const q = utc(dayOf(y, m + k, 1));
      return dayOf(q.getUTCFullYear(), q.getUTCMonth(), Math.min(date, daysIn(q.getUTCFullYear(), q.getUTCMonth())));
    };
  return f(0) >= now ? f(0) : f(1);
}
// What needs attention right now.
export function alerts(s: State, now: Day): Alert[] {
  const v = calc(s, now),
    o: Alert[] = [],
    add = (kind: AlertKind, id: string, title: string, text: string, to: string) => {
      if (s.alerts[kind] && !s.hidden.includes(id)) o.push({ id, kind, title, text, to });
    };
  if (v.rest < 0)
    add(
      'over',
      `day${now}:${Math.round(-v.rest)}`,
      'Over for today',
      `You are ${rs(-v.rest)} over. ${!v.own ? 'The days to come get a little less.' : v.spare >= 0 ? 'It comes out of your spare money.' : 'Your month is now short.'}`,
      '/',
    );
  for (const d of billsBetween(s, now - 45, now + 3))
    if (!d.paid)
      add(
        'bill',
        `${d.bill.id}@${d.day}`,
        `${d.bill.name} is due ${inDays(d.day - now)}`,
        `${rs(d.bill.amount)}, ${short(d.day)}.`,
        '/bills',
      );
  for (const d of incomeBetween(s, now - 45, now + 7))
    if (!d.got && d.source.remind >= 0 && d.day - now <= d.source.remind)
      add(
        'inc',
        `${d.source.id}@${d.day}`,
        d.day > now
          ? `${d.source.name} comes ${inDays(d.day - now)}`
          : d.day === now
            ? `Did ${d.source.name} arrive today?`
            : `${d.source.name} is not added yet`,
        `${rs(d.source.amount)} to ${nameOf(s, d.source.account)}.`,
        '/income',
      );
  for (const l of s.loans)
    if (owed(l) > 0 && l.due !== null && l.due - now <= 7)
      add(
        'owe',
        l.id + owed(l),
        l.kind === 'lent' ? `${l.who} should pay you back ${inDays(l.due - now)}` : `Pay ${l.who} back ${inDays(l.due - now)}`,
        `${rs(owed(l))}, due ${short(l.due)}.`,
        '/owe',
      );
  for (const a of s.accounts)
    if (a.type === 'card' && a.dueDate && balance(s, a) < 0) {
      const d = nextDate(now, a.dueDate);
      if (d - now <= 5)
        add('card', `${a.id}@${d}`, `${a.name} bill is due ${inDays(d - now)}`, `${rs(-balance(s, a))} is owed now.`, '/accounts');
    }
  for (const { name: c } of s.kinds) {
    const b = budgetOf(s, v, c),
      used = b ? spentOn(v, c) / b : 0;
    if (used >= 0.8)
      add(
        'over',
        `${v.period}${c}${Math.floor(used * 10)}`,
        `${c} budget is ${Math.round(used * 100)}% used`,
        `${rs(Math.max(0, b - spentOn(v, c)))} left until ${short(v.end)}.`,
        '/budgets',
      );
  }
  const j = s.jars.filter(x => x.monthly && x.filled !== v.period);
  if (j.length)
    add(
      'jar',
      `jars${v.period}:${j.length}`,
      `${j.length} ${j.length > 1 ? 'jars are' : 'jar is'} waiting for ${periodName(v.period)}`,
      `${rs(sum(j, x => x.monthly))} is set aside for ${j.length > 1 ? 'them' : 'it'}.`,
      '/jars',
    );
  return o;
}

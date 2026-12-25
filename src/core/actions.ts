// Every change to the data. Each one takes the state and returns a new one, so undo is just the old state.
import { calc, primary } from './calc';
import { Day } from './dates';
import { kindFor } from './kinds';
import { Account, Bill, Category, Income, Jar, Loan, Plan, Source, Spend, State } from './model';
type New<T> = Omit<T, 'id'>;
const id = (s: State) => 'n' + s.next,
  step = (s: State) => ({ next: s.next + 1 });
const put = <T extends { id: string }>(l: T[], x: T) => (l.some(y => y.id === x.id) ? l.map(y => (y.id === x.id ? x : y)) : [...l, x]);

export const addSpend = (s: State, x: New<Spend>): State => ({
  ...s,
  ...step(s),
  spends: [...s.spends, { ...x, id: id(s) }],
  learned: { ...s.learned, [x.name.toLowerCase()]: x.category },
  widget: { category: null, last: id(s) },
});
export const quickSpend = (s: State, now: Day, name: string, amount: number, category: Category) =>
  addSpend(s, { day: now, name, amount, category, account: primary(s) });
export const saveSpend = (s: State, x: Spend): State => ({
  ...s,
  spends: put(s.spends, x),
  learned: { ...s.learned, [x.name.toLowerCase()]: x.category },
});
export const dropSpend = (s: State, i: string): State => ({
  ...s,
  spends: s.spends.filter(e => e.id !== i),
  widget: { ...s.widget, last: s.widget.last === i ? null : s.widget.last },
});
export const addIncome = (s: State, x: New<Income>): State => ({ ...s, ...step(s), incomes: [...s.incomes, { ...x, id: id(s) }] });
export const dropIncome = (s: State, i: string): State => ({ ...s, incomes: s.incomes.filter(e => e.id !== i) });
export const saveSource = (s: State, x: New<Source> & { id?: string }): State => ({
  ...s,
  ...step(s),
  sources: put(s.sources, { ...x, id: x.id ?? id(s) }),
});
export const dropSource = (s: State, i: string): State => ({ ...s, sources: s.sources.filter(x => x.id !== i) });
export const receive = (s: State, x: Source, due: Day, amount: number, day: Day, account: string): State =>
  addIncome({ ...s, sources: put(s.sources, { ...x, got: [...x.got, due] }) }, { day, name: x.name, amount, account, kind: x.kind });
export const saveBill = (s: State, x: New<Bill> & { id?: string }): State => ({
  ...s,
  ...step(s),
  bills: put(s.bills, { ...x, id: x.id ?? id(s) }),
});
export const dropBill = (s: State, i: string): State => ({ ...s, bills: s.bills.filter(x => x.id !== i) });
export const payBill = (s: State, b: Bill, due: Day, now: Day): State => ({
  ...s,
  bills: put(s.bills, {
    ...b,
    paid: b.paid.some(p => p.due === due)
      ? b.paid.filter(p => p.due !== due)
      : [...b.paid, { due, on: now, amount: b.amount, account: primary(s) }],
  }),
});
export const savePlan = (s: State, x: New<Plan>): State => ({ ...s, ...step(s), plans: [...s.plans, { ...x, id: id(s) }] });
export const dropPlan = (s: State, i: string): State => ({ ...s, plans: s.plans.filter(x => x.id !== i) });
export const boughtPlan = (s: State, x: Plan, now: Day): State => {
  const t = addSpend(s, { day: now, name: x.name, amount: x.amount, category: kindFor(s, 'Shopping'), account: primary(s), as: 'planned' });
  return { ...t, plans: put(t.plans, { ...x, done: true }) };
};
export const saveAccount = (s: State, x: New<Account> & { id?: string }, first: boolean): State => {
  const i = x.id ?? id(s);
  return { ...s, ...step(s), accounts: put(s.accounts, { ...x, id: i }), primary: first ? i : s.primary };
};
const used = (s: State, i: string) =>
  s.spends.some(e => e.account === i) ||
  s.incomes.some(e => e.account === i) ||
  s.moves.some(m => m.from === i || m.to === i) ||
  s.bills.some(b => b.paid.some(p => p.account === i)) ||
  s.sources.some(x => x.account === i);
export const canDropAccount = (s: State, i: string) => s.accounts.length > 1 && !used(s, i);
export const dropAccount = (s: State, i: string): State => {
  const accounts = s.accounts.filter(a => a.id !== i);
  return { ...s, accounts, primary: s.primary === i ? accounts[0].id : s.primary };
};
export const move = (s: State, day: Day, from: string, to: string, amount: number, extra?: boolean): State => ({
  ...s,
  ...step(s),
  moves: [...s.moves, { id: id(s), day, from, to, amount, extra }],
});
export const saveJar = (s: State, x: New<Jar> & { id?: string }): State => ({
  ...s,
  ...step(s),
  jars: put(s.jars, { ...x, id: x.id ?? id(s) }),
});
export function jarMoney(s: State, j: Jar, amount: number, now: Day, monthly = false): State {
  const inn = amount > 0,
    share = inn ? amount : amount * (j.value ? j.put / j.value : 1),
    x = { ...j, value: Math.max(0, j.value + amount), put: Math.max(0, j.put + share), filled: monthly ? calc(s, now).period : j.filled };
  return move({ ...s, jars: put(s.jars, x) }, now, inn ? primary(s) : j.id, inn ? j.id : primary(s), Math.abs(amount), !monthly);
}
// A deleted jar's money goes back to the primary account.
export const dropJar = (s: State, j: Jar, now: Day): State => {
  const t = j.value > 0 ? move(s, now, j.id, primary(s), j.value, true) : s;
  return { ...t, jars: t.jars.filter(x => x.id !== j.id) };
};
export const addLoan = (s: State, x: New<Loan>, account: string): State => {
  const i = id(s),
    t: State = { ...s, ...step(s), loans: [...s.loans, { ...x, id: i }] };
  return x.kind === 'lent' ? move(t, x.day, account, i, x.amount) : move(t, x.day, i, account, x.amount);
};
export const settle = (s: State, l: Loan, amount: number, account: string, now: Day): State => {
  const t: State = { ...s, loans: put(s.loans, { ...l, back: l.back + amount }) };
  return l.kind === 'lent' ? move(t, now, l.id, account, amount) : move(t, now, account, l.id, amount);
};
export const dropLoan = (s: State, i: string): State => ({
  ...s,
  loans: s.loans.filter(l => l.id !== i),
  moves: s.moves.filter(m => m.from !== i && m.to !== i),
});

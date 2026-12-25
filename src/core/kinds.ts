// Spending categories. Each has a weight in percent, and all weights together are always 100.
import type { Kind, KindIcon, State } from './model';

// Whole numbers in the ratio of `parts` that add up to `total` exactly. The largest remainders get what rounding left over.
export function share(total: number, parts: number[]): number[] {
  const all = parts.reduce((t, x) => t + x, 0);
  if (!parts.length) return [];
  const exact = parts.map(x => (all > 0 ? (total * x) / all : total / parts.length)),
    o = exact.map(Math.floor);
  let rest = Math.round(total) - o.reduce((t, x) => t + x, 0);
  for (const i of exact.map((_, i) => i).sort((a, b) => exact[b] - o[b] - (exact[a] - o[a]) || a - b)) if (rest-- > 0) o[i]++;
  return o;
}
export const kindOf = (s: State, name: string): Kind | undefined => s.kinds.find(k => k.name === name);
export const iconOf = (s: State, name: string): KindIcon => kindOf(s, name)?.icon ?? 'Other';
// The category that stands for one of the first five, also after it was renamed.
export const kindFor = (s: State, icon: KindIcon) => (s.kinds.find(k => k.icon === icon) ?? s.kinds[0]).name;

// Gives one category its weight, and the others share what is left in the ratio they had.
export function weigh(kinds: Kind[], name: string, weight: number): Kind[] {
  const w = Math.max(0, Math.min(100, Math.round(weight))),
    rest = kinds.filter(k => k.name !== name),
    new_ = share(
      100 - w,
      rest.map(k => k.weight),
    );
  if (!rest.length) return kinds.map(k => ({ ...k, weight: 100 }));
  return kinds.map(k => ({ ...k, weight: k.name === name ? w : new_[rest.indexOf(k)] }));
}
// What is usual for a category, so nobody has to think of a number. Words are matched against the name typed.
const USUAL: [KindIcon, number, boolean, RegExp][] = [
  ['Health', 10, false, /health|medic|doctor|pharma|hospital|tablet/i],
  ['Study', 10, false, /stud|book|course|class|exam|school|college|tuition/i],
  ['Gym', 5, false, /gym|fitness|protein|sport|run/i],
  ['Phone', 5, false, /phone|mobile|recharge|internet|wi-?fi|subscri|app/i],
  ['Gifts', 5, false, /gift|birthday|present/i],
  ['Travel', 10, false, /travel|trip|flight|holiday|tour/i],
  ['Pets', 5, true, /pet|dog|cat\b|fish/i],
  ['Family', 10, false, /famil|parent|dad|mom|mother|father|kid|child|baby/i],
  ['Care', 5, false, /care|hair|salon|beauty|groom|skin|perfume/i],
  ['Giving', 5, false, /giv|church|donat|charity|temple|tithe|offering/i],
  ['Bills', 10, false, /bill|rent|electric|emi|loan|water/i],
  ['Food', 20, true, /food|eat|grocer|snack|restaurant|coffee|tea|chai|lunch|dinner|milk|veg/i],
  ['Transport', 15, true, /transport|petrol|fuel|bike|car\b|cab|bus|train|auto|metro|parking/i],
  ['Shopping', 10, false, /shop|cloth|shoe|dress|electronic|gadget/i],
  ['Home', 10, false, /home|house|furniture|clean|laundry|kitchen/i],
  ['Fun', 10, true, /fun|movie|game|party|outing|music|hobb/i],
];
export function usual(name: string): { icon: KindIcon; weight: number; every: boolean } {
  const u = USUAL.find(x => x[3].test(name));
  return u ? { icon: u[0], weight: u[1], every: u[2] } : { icon: 'Other', weight: 10, every: false };
}
export const freeName = (s: State, name: string, except = '') => {
  const n = name.trim().toLowerCase();
  return !!n && !s.kinds.some(k => k.name.toLowerCase() === n && k.name !== except);
};
export const addKind = (s: State, k: Kind): State => ({
  ...s,
  kinds: weigh([...s.kinds, { ...k, name: k.name.trim() }], k.name.trim(), k.weight),
  budgets: { ...s.budgets, [k.name.trim()]: 0 },
});
const swap = (s: State, from: string, to: string): State => ({
  ...s,
  spends: s.spends.map(e => (e.category === from ? { ...e, category: to } : e)),
  learned: Object.fromEntries(Object.entries(s.learned).map(([n, c]) => [n, c === from ? to : c])),
  widget: { ...s.widget, category: s.widget.category === from ? to : s.widget.category },
});
export function changeKind(s: State, name: string, k: Kind): State {
  const to = k.name.trim(),
    { [name]: b = 0, ...budgets } = s.budgets,
    t = to === name ? s : { ...swap(s, name, to), budgets: { ...budgets, [to]: b } };
  return {
    ...t,
    kinds: weigh(
      t.kinds.map(x => (x.name === name ? { ...k, name: to } : x)),
      to,
      k.weight,
    ),
  };
}
// A removed category hands its spending to another one, and its weight to all that stay.
export function dropKind(s: State, name: string, into: string): State {
  if (s.kinds.length < 2 || name === into) return s;
  const { [name]: b = 0, ...budgets } = s.budgets,
    kinds = s.kinds.filter(k => k.name !== name),
    w = share(
      100,
      kinds.map(k => k.weight),
    );
  return {
    ...swap(s, name, into),
    budgets: { ...budgets, [into]: (budgets[into] ?? 0) + b },
    kinds: kinds.map((k, i) => ({ ...k, weight: w[i] })),
  };
}
// Stored data can come from an older version or a backup, so it is put in order when it is read.
export function tidy(kinds: Kind[] | undefined, first: Kind[]): Kind[] {
  if (!kinds?.length) return first;
  const w = share(
    100,
    kinds.map(k => Math.max(0, k.weight || 0)),
  );
  return kinds.map((k, i) => ({ ...k, weight: w[i] }));
}

// Understands what is typed in quick add: "chai 20", "petrol 300 card yesterday", "got refund 500", "lent arun 500".
import { Day } from './dates';
import { Category, INCOME_KINDS, KindIcon, State } from './model';
export type Mode = 'spent' | 'received' | 'lent' | 'borrowed';
// Under the icon of the category they belong to, so a renamed one keeps its words.
const WORDS: Partial<Record<KindIcon, string>> = {
  Food: 'chai tea coffee lunch dinner breakfast snacks snack swiggy zomato biryani juice milk fruits groceries vada dosa idli thali bakery',
  Transport: 'petrol fuel diesel auto uber ola rapido bus train metro parking puncture toll cab',
  Shopping: 'shirt shoes socks amazon flipkart myntra soap shampoo perfume jeans',
  Home: 'laundry detergent bulb cleaning bucket',
  Fun: 'movie netflix game outing cricket bowling',
  Health: 'medicine medicines doctor tablet tablets hospital pharmacy dentist',
  Study: 'book books course exam notebook fees',
  Gym: 'gym protein',
  Phone: 'recharge wifi internet',
  Gifts: 'gift gifts',
  Travel: 'flight hotel trip ticket tickets',
  Pets: 'vet',
  Care: 'haircut salon',
  Giving: 'donation offering church',
  Bills: 'electricity rent emi',
};
const KNOWN = new Map<string, KindIcon>(Object.entries(WORDS).flatMap(([c, l]) => l.split(' ').map(w => [w, c as KindIcon] as const)));
const cap = (t: string) => t && t[0].toUpperCase() + t.slice(1);
export type Parsed = { mode: Mode; name: string; amount: number; day: Day; category?: Category; account?: string; kind?: string };
export const guess = (s: State, name: string): Category | undefined => {
  const n = name.toLowerCase(),
    known = s.learned[n];
  if (known && s.kinds.some(k => k.name === known)) return known;
  for (const w of n.split(' ')) {
    const k = s.kinds.find(x => x.name.toLowerCase() === w) ?? s.kinds.find(x => x.icon === KNOWN.get(w));
    if (k) return k.name;
  }
};
export function parse(s: State, text: string, now: Day, mode: Mode = 'spent'): Parsed | null {
  const m = text.match(/(?:₹|rs\.?\s*)?(\d[\d,]*(?:\.\d+)?)/i);
  if (!m) return null;
  const amount = +m[1].replace(/,/g, '');
  if (!(amount > 0)) return null;
  let name = text.replace(m[0], ' ').replace(/\s+/g, ' ').trim(),
    day = now,
    account: string | undefined;
  if (/\byesterday\b/i.test(name)) {
    day--;
    name = name.replace(/\s*\byesterday\b/i, '').trim();
  }
  const way = name.match(/\s(card|cash|upi)$/i)?.[1].toLowerCase();
  if (way) {
    account = s.accounts.find(a => (way === 'card' ? a.type === 'card' : way === 'cash' ? a.id === 'cash' : a.id === 'bank'))?.id;
    name = name.replace(/\s\w+$/, '');
  }
  const loan = name.match(/^(lent|borrowed)\s+(?:to\s+|from\s+)?(.+)$/i),
    got = name.match(/^(got|received|income|earned)\b\s*(?:from\s+)?(.*)$/i);
  if (loan) return { mode: loan[1].toLowerCase() as Mode, name: cap(loan[2]), amount, day, account };
  if (mode === 'lent' || mode === 'borrowed') return { mode, name: cap(name.replace(/^(to|from)\s+/i, '')), amount, day, account };
  if (got || mode === 'received') {
    const n = cap(got ? got[2] : name) || 'Income';
    return {
      mode: 'received',
      name: n,
      amount,
      day,
      account,
      kind: INCOME_KINDS.find(k => new RegExp(`\\b${k}\\b`, 'i').test(n)) ?? 'Other',
    };
  }
  return { mode: 'spent', name: cap(name), amount, day, account, category: guess(s, name) };
}

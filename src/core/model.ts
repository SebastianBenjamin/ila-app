import { Day, utc } from './dates';

export type Category = string;
export const KIND_ICONS = [
  'Food',
  'Transport',
  'Shopping',
  'Home',
  'Fun',
  'Health',
  'Study',
  'Gym',
  'Phone',
  'Gifts',
  'Travel',
  'Pets',
  'Family',
  'Care',
  'Giving',
  'Bills',
  'Other',
] as const;
export type KindIcon = (typeof KIND_ICONS)[number];
// A category. `weight` is its part of an auto split in percent. `every` ones count against an amount the person set, the others use spare money.
export type Kind = { name: string; icon: KindIcon; weight: number; every: boolean };
export const KINDS: Kind[] = [
  { name: 'Food', icon: 'Food', weight: 50, every: true },
  { name: 'Transport', icon: 'Transport', weight: 20, every: true },
  { name: 'Shopping', icon: 'Shopping', weight: 10, every: false },
  { name: 'Home', icon: 'Home', weight: 10, every: false },
  { name: 'Fun', icon: 'Fun', weight: 10, every: true },
];
export const INCOME_KINDS = ['Salary', 'Freelance', 'Business', 'Tuition', 'Rent', 'Interest', 'Gift', 'Refund', 'Other'];

export type Repeat = { day: Day; repeat: 'month' | 'days' | 'once'; every?: number };
export type Spend = {
  id: string;
  day: Day;
  name: string;
  amount: number;
  category: Category;
  account: string;
  as?: 'unplanned' | 'planned';
};
export type Income = { id: string; day: Day; name: string; amount: number; account: string; kind: string };
export type Source = Repeat & { id: string; name: string; kind: string; amount: number; account: string; remind: number; got: Day[] };
export type Bill = Repeat & { id: string; name: string; amount: number; paid: { due: Day; on: Day; account: string; amount: number }[] };
export type Plan = {
  id: string;
  kind: 'goal' | 'spend';
  name: string;
  amount: number;
  period: number;
  from: number;
  how: 'once' | 'save' | 'every';
  done?: boolean;
};
export type Account = { id: string; name: string; type: 'bank' | 'card'; opening: number; dueDate?: number };
export type JarType = 'none' | 'save' | 'rd' | 'fd' | 'ppf' | 'sip' | 'gold';
export type Jar = {
  id: string;
  name: string;
  type: JarType;
  monthly: number;
  put: number;
  value: number;
  rate: number;
  target: number;
  filled: number | null;
};
export type Loan = {
  id: string;
  kind: 'lent' | 'borrowed';
  who: string;
  amount: number;
  back: number;
  day: Day;
  due: Day | null;
  note: string;
};
// Money moved between accounts, jars and people. It is never spending.
export type Move = { id: string; day: Day; from: string; to: string; amount: number; extra?: boolean };
export type AlertKind = 'bill' | 'over' | 'card' | 'owe' | 'inc' | 'jar' | 'morn' | 'eve';
export type Design = {
  look: string;
  palettes: Record<string, string>;
  own: Record<string, string[]>;
  motion: boolean;
  tree: 'month' | 'day';
};
export type State = {
  version: 1;
  ready: boolean;
  sample: boolean;
  next: number;
  payday: number;
  primary: string;
  spends: Spend[];
  incomes: Income[];
  sources: Source[];
  bills: Bill[];
  plans: Plan[];
  accounts: Account[];
  jars: Jar[];
  loans: Loan[];
  moves: Move[];
  kinds: Kind[];
  budgets: Record<Category, number>;
  daily: { own: boolean; weekday: number; weekend: number };
  cushion: number;
  learned: Record<string, Category>;
  alerts: Record<AlertKind, boolean>;
  eveningAt: string;
  hidden: string[];
  design: Design;
  widget: { category: Category | null; last: string | null };
};

export const JAR_TYPES: Record<JarType, { name: string; group: 'none' | 'interest' | 'market'; about: string }> = {
  none: { name: 'No interest', group: 'none', about: 'Money kept aside. It stays the same until you add more.' },
  save: { name: 'Savings account', group: 'interest', about: 'Earns the bank’s rate. You can take it out at any time.' },
  rd: { name: 'Recurring deposit', group: 'interest', about: 'A fixed amount each month at a fixed rate.' },
  fd: { name: 'Fixed deposit', group: 'interest', about: 'One amount, locked for a time at a fixed rate.' },
  ppf: { name: 'PPF', group: 'interest', about: 'Long-term saving at a rate the government sets.' },
  sip: {
    name: 'SIP, mutual fund',
    group: 'market',
    about: 'A fixed amount each month into a fund. The value goes up and down, and can be less than you put in.',
  },
  gold: { name: 'Gold', group: 'market', about: 'Follows the gold price, up and down.' },
};
export const ALERTS: Record<AlertKind, [string, string]> = {
  bill: ['Bills due', 'The day before each bill, and on the day'],
  over: ['Overspending', 'When you go over today’s amount or a budget runs low'],
  card: ['Credit card bill', 'Five days before it is due'],
  owe: ['Lent and borrowed', 'When money is due back or due to be paid'],
  inc: ['Income to add', 'On its date, or before if you choose'],
  jar: ['Jars to fill', 'On payday, if a jar has a monthly amount'],
  morn: ['Morning amount', 'What you can spend that day, at 8 am'],
  eve: ['Evening reminder', 'If you logged nothing that day'],
};

export const empty = (): State => ({
  version: 1,
  ready: false,
  sample: false,
  next: 1,
  payday: 1,
  primary: 'bank',
  spends: [],
  incomes: [],
  sources: [],
  bills: [],
  plans: [],
  jars: [],
  loans: [],
  moves: [],
  kinds: KINDS,
  accounts: [
    { id: 'bank', name: 'Bank', type: 'bank', opening: 0 },
    { id: 'cash', name: 'Cash', type: 'bank', opening: 0 },
  ],
  budgets: { Food: 0, Transport: 0, Shopping: 0, Home: 0, Fun: 0 },
  daily: { own: false, weekday: 300, weekend: 600 },
  cushion: 0,
  learned: {},
  alerts: { bill: true, over: true, card: true, owe: true, inc: true, jar: true, morn: false, eve: true },
  eveningAt: '21:00',
  hidden: [],
  design: { look: 'soft', palettes: {}, own: {}, motion: true, tree: 'month' },
  widget: { category: null, last: null },
});

// Sample numbers for a first look. They are placed around today, so the month is always just past its middle.
export function sample(now: Day, design = empty().design): State {
  const s = empty();
  const d0 = (() => {
      for (let d = now - 17; ; d--) if (utc(d).getUTCDate() <= 28) return d;
    })(),
    at = (i: number) => (i >= 17 ? now + i - 17 : d0 + Math.round((i * (now - d0)) / 17));
  const t = utc(d0),
    p = t.getUTCFullYear() * 12 + t.getUTCMonth(),
    C = KINDS.map(k => k.name);
  const rows: [number, string, number, number][] = [
    [0, 'Groceries', 860, 0],
    [0, 'Petrol', 300, 1],
    [1, 'Lunch', 120, 0],
    [2, 'Movie', 350, 4],
    [2, 'Dinner', 280, 0],
    [3, 'Laundry', 180, 3],
    [4, 'Lunch', 110, 0],
    [5, 'Shirt', 1099, 2],
    [5, 'Snacks', 90, 0],
    [6, 'Biryani', 240, 0],
    [7, 'Petrol', 300, 1],
    [7, 'Chai', 20, 0],
    [8, 'Groceries', 540, 0],
    [9, 'Auto', 85, 1],
    [9, 'Lunch', 130, 0],
    [10, 'Detergent', 210, 3],
    [11, 'Dinner', 320, 0],
    [12, 'Bowling', 600, 4],
    [12, 'Zomato', 260, 0],
    [13, 'Lunch', 120, 0],
    [13, 'Chai', 20, 0],
    [14, 'Petrol', 300, 1],
    [14, 'Milk', 60, 0],
    [15, 'Shoes', 1299, 2],
    [15, 'Lunch', 110, 0],
    [16, 'Groceries', 420, 0],
    [16, 'Parking', 30, 1],
    [17, 'Breakfast', 60, 0],
    [17, 'Chai', 20, 0],
  ];
  const id = () => 'x' + s.next++;
  s.ready = s.sample = true;
  s.payday = t.getUTCDate();
  s.design = design;
  s.accounts = [
    { id: 'bank', name: 'Bank', type: 'bank', opening: 9500 },
    { id: 'cash', name: 'Cash', type: 'bank', opening: 2000 },
    { id: 'card', name: 'Credit card', type: 'card', opening: 0, dueDate: 18 },
  ];
  s.spends = rows.map(([i, name, amount, c]) => ({
    id: id(),
    day: at(i),
    name,
    amount,
    category: C[c],
    account: /Petrol|Shoes|Shirt|Bowling/.test(name) ? 'card' : /Chai|Snacks|Auto|Parking|Milk/.test(name) ? 'cash' : 'bank',
  }));
  s.incomes = [
    { id: id(), day: d0, name: 'Salary', amount: 43500, account: 'bank', kind: 'Salary' },
    { id: id(), day: at(10), name: 'Freelance work', amount: 2500, account: 'bank', kind: 'Freelance' },
  ];
  s.sources = [
    { id: id(), name: 'Salary', kind: 'Salary', amount: 43500, account: 'bank', day: d0, repeat: 'month', remind: 0, got: [d0] },
    { id: id(), name: 'Tuition fees', kind: 'Tuition', amount: 2000, account: 'cash', day: now, repeat: 'month', remind: 0, got: [] },
    {
      id: id(),
      name: 'Fund payout',
      kind: 'Interest',
      amount: 650,
      account: 'bank',
      day: now + 7,
      repeat: 'days',
      every: 91,
      remind: 1,
      got: [],
    },
  ];
  const bill = (name: string, amount: number, i: number, paid: boolean, more = {}): Bill => ({
    id: id(),
    name,
    amount,
    day: at(i),
    repeat: 'month',
    paid: paid ? [{ due: at(i), on: at(i), account: 'bank', amount }] : [],
    ...more,
  });
  s.bills = [
    bill('Rent', 9000, 0, true),
    bill('Gym', 1500, 1, true),
    bill('Mobile recharge', 349, 20, false, { repeat: 'days', every: 28 }),
    bill('Wi-Fi', 599, 23, false),
    bill('Electricity', 552, 26, false),
  ];
  s.plans = [
    { id: id(), kind: 'spend', name: 'Christmas gifts', amount: 1500, period: p, from: p, how: 'once' },
    { id: id(), kind: 'spend', name: 'Earphones', amount: 1999, period: p + 1, from: p + 1, how: 'once' },
    { id: id(), kind: 'spend', name: 'Weekend trip', amount: 5000, period: p + 2, from: p + 1, how: 'save' },
    { id: id(), kind: 'goal', name: 'Course fee fund', amount: 1500, period: p + 1, from: p + 1, how: 'once' },
  ];
  s.jars = [
    { id: id(), name: 'Emergency fund', type: 'rd', monthly: 3000, put: 18000, value: 18520, rate: 6.5, target: 60000, filled: null },
    { id: id(), name: 'Trip', type: 'none', monthly: 2000, put: 12000, value: 12000, rate: 0, target: 25000, filled: null },
    { id: id(), name: 'Index fund', type: 'sip', monthly: 5000, put: 40000, value: 42600, rate: 10, target: 200000, filled: null },
    { id: id(), name: 'Fixed deposit', type: 'fd', monthly: 0, put: 25000, value: 25900, rate: 7, target: 0, filled: null },
  ];
  s.loans = [
    { id: id(), kind: 'lent', who: 'Arun', amount: 1500, back: 0, day: at(9), due: now + 9, note: 'Concert ticket' },
    { id: id(), kind: 'borrowed', who: 'Rahul', amount: 1000, back: 0, day: at(12), due: now + 17, note: 'Dinner share' },
  ];
  s.budgets = { Food: 7000, Transport: 2500, Shopping: 4000, Home: 2000, Fun: 2500 };
  s.daily = { own: true, weekday: 300, weekend: 600 };
  s.cushion = 2000;
  return s;
}

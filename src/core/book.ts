// The Excel export: a summary, one sheet for each month, and balances. Totals are live formulas.
import * as X from 'xlsx';
import { balance, billsBetween, nameOf, owed, within } from './calc';
import { Day, iso, periodEnd, periodName, periodOf, periodStart } from './dates';
import { CATEGORIES, JAR_TYPES, State } from './model';
type Row = [Day, string, string, string, string, string, number | null, number | null, number | null];
export function rows(s: State, a: Day, z: Day): Row[] {
  const o: Row[] = [
    ...within(s.incomes, a, z).map((e): Row => [e.day, 'Income', e.name, e.kind, nameOf(s, e.account), '', e.amount, null, null]),
    ...within(s.spends, a, z).map((e): Row => [
      e.day,
      'Spending',
      e.name,
      e.category,
      nameOf(s, e.account),
      e.as === 'unplanned' ? 'Unplanned' : e.as === 'planned' ? 'Planned' : '',
      null,
      e.amount,
      null,
    ]),
    ...billsBetween(s, a, z).map((d): Row => {
      const p = d.bill.paid.find(q => q.due === d.day);
      return [
        d.day,
        'Bill',
        d.bill.name,
        '',
        p ? nameOf(s, p.account) : '',
        p ? 'Paid' : 'Not paid yet',
        null,
        p ? p.amount : null,
        p ? null : d.bill.amount,
      ];
    }),
    ...within(s.moves, a, z).map((m): Row => [
      m.day,
      'Moved',
      `${nameOf(s, m.from)} to ${nameOf(s, m.to)}`,
      '',
      '',
      'Not income or spending',
      null,
      null,
      null,
    ]),
  ];
  return o.sort((p, q) => p[0] - q[0]);
}
export function months(s: State, a: Day, z: Day) {
  const o: number[] = [];
  for (let p = periodOf(a, s.payday); p <= periodOf(z, s.payday); p++) o.push(p);
  return o;
}
export function book(s: State, a: Day, z: Day) {
  const B = X.utils.book_new(),
    serial = (d: Day) => d + 25569,
    H = 11,
    at = X.utils.encode_cell;
  const f = (v: number, q: string) => ({ t: 'n', v, f: q, z: '#,##0' }) as X.CellObject,
    asDate = (w: X.WorkSheet, k: string) => {
      w[k].z = 'dd mmm yyyy';
    };
  const M = months(s, a, z).map(p => {
    const x = Math.max(a, periodStart(p, s.payday)),
      y = Math.min(z, periodEnd(p, s.payday)),
      l = rows(s, x, y),
      t = (k: string, i: number) => l.reduce((q, r) => q + (r[1] === k ? Number(r[i]) || 0 : 0), 0);
    return { name: periodName(p, true), x, y, l, inc: t('Income', 6), sp: t('Spending', 7), bl: t('Bill', 7), due: t('Bill', 8) };
  });
  const sheet = X.utils.aoa_to_sheet([
    ['Money report'],
    ['From', serial(a)],
    ['To', serial(z)],
    [],
    ['Month', 'Income', 'Spending', 'Bills paid', 'Left over', 'Bills still due'],
    ...M.map((m, i) => {
      const r = 6 + i,
        c = (v: number, k: number) => f(v, `'${m.name}'!B${k}`);
      return [m.name, c(m.inc, 4), c(m.sp, 5), c(m.bl, 6), f(m.inc - m.sp - m.bl, `B${r}-C${r}-D${r}`), c(m.due, 8)];
    }),
    [
      'Total',
      ...(['inc', 'sp', 'bl', null, 'due'] as const).map((k, i) => {
        const L = 'BCDEF'[i];
        return f(
          M.reduce((q, m) => q + (k ? m[k] : m.inc - m.sp - m.bl), 0),
          `SUM(${L}6:${L}${5 + M.length})`,
        );
      }),
    ],
    [],
    ['Spending by budget', ...M.map(m => m.name)],
    ...CATEGORIES.map((c, i) => [
      c,
      ...M.map(m => {
        const e = H + Math.max(1, m.l.length),
          n = `'${m.name}'!`;
        return f(
          m.l.reduce((q, r) => q + (r[1] === 'Spending' && r[3] === c ? Number(r[7]) : 0), 0),
          `SUMIFS(${n}H${H + 1}:H${e},${n}B${H + 1}:B${e},"Spending",${n}D${H + 1}:D${e},A${9 + M.length + i})`,
        );
      }),
    ]),
  ]);
  asDate(sheet, 'B2');
  asDate(sheet, 'B3');
  sheet['!cols'] = [{ wch: 20 }, ...Array(Math.max(5, M.length)).fill({ wch: 15 })];
  X.utils.book_append_sheet(B, sheet, 'Summary');
  for (const m of M) {
    const e = H + Math.max(1, m.l.length),
      q = (k: string, L: string) => `SUMIF(B${H + 1}:B${e},"${k}",${L}${H + 1}:${L}${e})`;
    const w = X.utils.aoa_to_sheet([
      [m.name],
      ['From', serial(m.x), 'to', serial(m.y)],
      [],
      ['Income', f(m.inc, q('Income', 'G'))],
      ['Spending', f(m.sp, q('Spending', 'H'))],
      ['Bills paid', f(m.bl, q('Bill', 'H'))],
      ['Left over', f(m.inc - m.sp - m.bl, 'B4-B5-B6')],
      ['Bills still due', f(m.due, q('Bill', 'I'))],
      [],
      [],
      ['Date', 'Type', 'What', 'Budget or kind', 'Account', 'Note', 'In', 'Out', 'Still due'],
      ...m.l.map(r => [serial(r[0]), ...r.slice(1)]),
    ]);
    asDate(w, 'B2');
    asDate(w, 'D2');
    m.l.forEach((_, i) => {
      asDate(w, at({ r: H + i, c: 0 }));
      for (const c of [6, 7, 8]) {
        const y = w[at({ r: H + i, c })];
        if (y?.t === 'n') y.z = '#,##0';
      }
    });
    w['!cols'] = [14, 13, 24, 14, 14, 22, 11, 11, 11].map(wch => ({ wch }));
    if (m.l.length) w['!autofilter'] = { ref: `A${H}:I${H + m.l.length}` };
    X.utils.book_append_sheet(B, w, m.name);
  }
  const j = X.utils.aoa_to_sheet([
    ['Balances on the day of export'],
    [],
    ['Account', 'Balance'],
    ...s.accounts.map(x => [x.name, balance(s, x)]),
    [],
    ['Savings jar', 'Type', 'Put in', 'Value', 'Target'],
    ...s.jars.map(x => [x.name, JAR_TYPES[x.type].name, Math.round(x.put), Math.round(x.value), x.target || null]),
    [],
    ['Lent or borrowed', 'Person', 'Amount', 'Still open'],
    ...s.loans.map(l => [l.kind === 'lent' ? 'Lent' : 'Borrowed', l.who, l.amount, owed(l)]),
  ]);
  j['!cols'] = [22, 22, 12, 12, 12].map(wch => ({ wch }));
  X.utils.book_append_sheet(B, j, 'Accounts and jars');
  return B;
}
export const fileName = (a: Day, z: Day) => `money ${iso(a)} to ${iso(z)}.xlsx`;

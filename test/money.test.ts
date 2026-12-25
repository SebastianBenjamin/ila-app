import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addLoan, addSpend, boughtPlan, dropJar, jarMoney, payBill, receive, settle } from '../src/core/actions';
import { alerts } from '../src/core/alerts';
import { balance, billsBetween, calc, dates, habits, monthsToTarget } from '../src/core/calc';
import { addMonths, dayOf, fromIso, iso, periodEnd, periodOf, periodStart, weekday } from '../src/core/dates';
import { empty, sample, State } from '../src/core/model';
import { parse } from '../src/core/quick';
const d = (s: string) => fromIso(s)!,
  NOW = d('2026-12-24');
test('days and pay months', () => {
  assert.equal(iso(dayOf(2026, 11, 24)), '2026-12-24');
  assert.equal(weekday(NOW), 3);
  assert.equal(iso(addMonths(d('2027-01-31'), 1)), '2027-02-28');
  for (const pay of [1, 7, 28, 31])
    for (let x = d('2026-01-01'); x < d('2028-04-01'); x++) {
      const p = periodOf(x, pay);
      assert.ok(x >= periodStart(p, pay) && x <= periodEnd(p, pay), `${iso(x)} payday ${pay}`);
      assert.equal(periodStart(p + 1, pay), periodEnd(p, pay) + 1);
    }
});
test('repeating dates', () => {
  assert.deepEqual(dates({ day: d('2026-12-07'), repeat: 'days', every: 28 }, d('2027-01-01'), d('2027-03-01')).map(iso), [
    '2027-01-04',
    '2027-02-01',
    '2027-03-01',
  ]);
  assert.deepEqual(dates({ day: d('2026-01-31'), repeat: 'month' }, d('2027-02-01'), d('2027-03-31')).map(iso), [
    '2027-02-28',
    '2027-03-31',
  ]);
  assert.deepEqual(dates({ day: d('2027-06-01'), repeat: 'month' }, NOW, d('2027-01-30')), []);
  assert.equal(dates({ day: NOW, repeat: 'once' }, NOW, NOW + 60).length, 1);
});
test('the sample month matches the design', () => {
  const s = sample(NOW),
    v = calc(s, NOW);
  assert.deepEqual([v.limit, v.used, v.rest, v.spare, v.daysLeft], [300, 80, 220, 6647, 14]);
  assert.equal(v.spends.length, 29);
  assert.equal(alerts(s, NOW).length, 3);
  for (let x = NOW; x < NOW + 400; x++) {
    const q = sample(x),
      w = calc(q, x);
    assert.equal(w.now, x);
    assert.ok(w.spends.length > 20, iso(x));
  }
});
test('spending counts against the day only for everyday types', () => {
  const s = sample(NOW),
    a = addSpend(s, { day: NOW, name: 'Chai', amount: 20, category: 'Food', account: 'cash' }),
    b = addSpend(s, { day: NOW, name: 'Shirt', amount: 900, category: 'Shopping', account: 'bank' });
  assert.equal(calc(a, NOW).rest, 200);
  assert.equal(calc(a, NOW).spare, 6647);
  assert.equal(calc(b, NOW).rest, 220);
  assert.equal(calc(b, NOW).spare, 5747);
  assert.equal(
    calc(addSpend(s, { day: NOW, name: 'Doctor', amount: 1500, category: 'Fun', account: 'bank', as: 'unplanned' }), NOW).spare,
    6647,
  );
});
test('money never appears or vanishes between accounts', () => {
  const s = sample(NOW),
    own = (x: State) => x.accounts.reduce((t, a) => t + balance(x, a), 0) + x.jars.reduce((t, j) => t + j.value, 0);
  let x = jarMoney(s, s.jars[0], 3000, NOW, true);
  assert.equal(own(x), own(s));
  assert.equal(calc(x, NOW).spare, calc(s, NOW).spare);
  x = jarMoney(s, s.jars[1], 500, NOW);
  assert.equal(own(x), own(s));
  assert.equal(calc(x, NOW).spare, calc(s, NOW).spare - 500);
  x = dropJar(s, s.jars[1], NOW);
  assert.equal(own(x), own(s));
  x = addLoan(s, { kind: 'lent', who: 'A', amount: 700, back: 0, day: NOW, due: null, note: '' }, 'bank');
  assert.equal(own(x), own(s) - 700);
  assert.equal(calc(x, NOW).spare, 5947);
  const l = x.loans[x.loans.length - 1],
    y = settle(x, l, 700, 'cash', NOW);
  assert.equal(own(y), own(s));
  assert.equal(calc(y, NOW).spare, 6647);
  const r = settle(s, s.loans[1], 1000, 'bank', NOW);
  assert.equal(own(r), own(s) - 1000);
});
test('bills, income and planned buys', () => {
  const s = sample(NOW),
    b = billsBetween(s, NOW, NOW + 5).find(q => q.bill.name === 'Mobile recharge')!,
    x = payBill(s, b.bill, b.day, NOW);
  assert.equal(calc(x, NOW).spare, calc(s, NOW).spare);
  assert.equal(balance(x, x.accounts[0]), balance(s, s.accounts[0]) - 349);
  assert.equal(payBill(x, x.bills[2], b.day, NOW).bills[2].paid.length, 0);
  assert.equal(calc(receive(s, s.sources[1], NOW, 2000, NOW, 'cash'), NOW).spare, 8647);
  const p = boughtPlan(s, s.plans[0], NOW);
  assert.equal(calc(p, NOW).spare, 6647);
  assert.equal(calc(p, NOW).rest, 220);
});
test('the daily amount never plans with money that is gone', () => {
  // Payday on the 8th, 63,000 a month, and on 25 December 1,320 in the bank and 200 in cash.
  const now = d('2026-12-25'),
    day = d('2026-12-08'),
    e = empty(),
    s: State = {
      ...e,
      ready: true,
      payday: 8,
      daily: { own: false, weekday: 300, weekend: 600 },
      accounts: e.accounts.map(a => ({ ...a, opening: a.id === 'bank' ? 1320 - 63000 : 200 })),
      incomes: [{ id: 'i1', day, name: 'Salary', amount: 63000, account: 'bank', kind: 'Salary' }],
    },
    v = calc(s, now);
  assert.deepEqual([v.daysLeft, v.free, v.limit, v.rest, v.gone], [14, 1520, 108, 108, 61480]);
  const a = calc(addSpend(s, { day: now, name: 'Lunch', amount: 100, category: 'Food', account: 'bank' }), now);
  assert.deepEqual([a.free, a.limit, a.rest], [1420, 108, 8]);
  // The next morning it is split again over the days that are left.
  assert.equal(calc(s, now + 1).limit, Math.floor(1520 / 13));
  // A bill still to pay is kept aside first, and paying it changes nothing for the day.
  const b = { ...s, bills: [{ id: 'b', name: 'Wi-Fi', amount: 400, day: now + 2, repeat: 'month' as const, paid: [] }] };
  assert.deepEqual([calc(b, now).free, calc(b, now).limit], [1120, 80]);
  assert.equal(calc(payBill(b, b.bills[0], now + 2, now), now).free, 1120);
  // An amount the person set: it stays, and the app says how much it is too much.
  const o = { ...s, daily: { ...s.daily, own: true } },
    w = calc(o, now);
  assert.equal(w.limit, 300);
  assert.equal(w.spare, 1520 - (4 * 600 + 10 * 300));
  assert.equal(calc({ ...o, accounts: o.accounts.map(x => ({ ...x, opening: x.id === 'bank' ? 50 - 63000 : 0 })) }, now).limit, 50);
  // New income opens it up again. Savings that were there before do not count as this month's money.
  const inc = [...s.incomes, { id: 'i2', day: now, name: 'Refund', amount: 1400, account: 'bank', kind: 'Refund' }];
  assert.equal(calc({ ...s, incomes: inc }, now).limit, Math.floor(2920 / 14));
  assert.equal(calc({ ...s, accounts: s.accounts.map(x => ({ ...x, opening: 90000 })) }, now).free, 63000);
  for (let x = NOW; x < NOW + 400; x++) assert.equal(calc(sample(x), x).gone, 0, iso(x));
});
test('quick add understands what is typed', () => {
  const s = sample(NOW),
    q = (t: string, m?: 'lent') => parse(s, t, NOW, m);
  assert.deepEqual(q('chai 20'), { mode: 'spent', name: 'Chai', amount: 20, day: NOW, account: undefined, category: 'Food' });
  assert.deepEqual(q('petrol 300 card yesterday'), {
    mode: 'spent',
    name: 'Petrol',
    amount: 300,
    day: NOW - 1,
    account: 'card',
    category: 'Transport',
  });
  assert.equal(q('₹1,250.50 vada pav')!.amount, 1250.5);
  assert.equal(q('lent arun 500')!.mode, 'lent');
  assert.equal(q('arun 500', 'lent')!.name, 'Arun');
  assert.equal(q('got refund 500')!.kind, 'Refund');
  assert.equal(q('chai'), null);
  assert.equal(q('0 chai'), null);
});
test('jars, habits and an empty start', () => {
  const s = sample(NOW);
  assert.equal(monthsToTarget(s.jars[1]), 7);
  assert.equal(monthsToTarget({ ...s.jars[1], monthly: 0 }), -1);
  assert.deepEqual(
    habits(s, NOW, 2).map(h => h.name),
    ['Petrol', 'Chai'],
  );
  const v = calc(empty(), NOW);
  assert.equal(v.limit, 0);
  assert.ok(Number.isFinite(v.spare));
  assert.equal(habits(empty(), NOW).length, 4);
});

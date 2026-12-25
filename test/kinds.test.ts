import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addSpend } from '../src/core/actions';
import { calc, spentOn, sum } from '../src/core/calc';
import { fromIso } from '../src/core/dates';
import { addKind, changeKind, dropKind, share, tidy, usual, weigh } from '../src/core/kinds';
import { empty, KINDS, sample, State } from '../src/core/model';
import { parse } from '../src/core/quick';
const now = fromIso('2026-12-25')!,
  e = empty();
// 1,520 left until 8 January, on auto split
const s: State = {
  ...e,
  ready: true,
  payday: 8,
  accounts: e.accounts.map(a => ({ ...a, opening: a.id === 'bank' ? 1320 - 63000 : 200 })),
  incomes: [{ id: 'i1', day: fromIso('2026-12-08')!, name: 'Salary', amount: 63000, account: 'bank', kind: 'Salary' }],
};
const spend = (x: State, name: string, amount: number, category: string, day = now) =>
  addSpend(x, { day, name, amount, category, account: 'bank' });
const by = (x: State, k: 'day' | 'amount' | 'left' | 'dayLeft' | 'weight') =>
  Object.fromEntries(calc(x, now).parts.map(p => [p.name, p[k]]));
const whole = (x: State) => sum(x.kinds, k => k.weight);
test('auto split divides by weight and adds up to the last rupee', () => {
  assert.deepEqual(by(s, 'amount'), { Food: 760, Transport: 304, Shopping: 152, Home: 152, Fun: 152 });
  assert.deepEqual(by(s, 'day'), { Food: 54, Transport: 21, Shopping: 11, Home: 11, Fun: 11 });
  assert.deepEqual(share(10, [1, 1, 1]), [4, 3, 3]);
  assert.deepEqual(share(7, [0, 0]), [4, 3]);
});
test('a category that runs ahead uses up its own part, the others keep theirs', () => {
  const x = spend(s, 'Petrol', 300, 'Transport'),
    t = calc(x, now + 1).parts,
    before = calc(s, now + 1).parts;
  assert.equal(by(x, 'left').Transport, 4);
  assert.equal(by(x, 'left').Food, 760);
  assert.equal(t[1].day, 0);
  assert.ok(t[0].day >= before[0].day);
  assert.equal(
    sum(t, p => p.day),
    calc(x, now + 1).limit,
  );
});
test('a new category takes its weight from the others in their ratio', () => {
  const x = addKind(s, { name: 'Health', ...usual('Health') });
  assert.deepEqual(by(x, 'weight'), { Food: 45, Transport: 18, Shopping: 9, Home: 9, Fun: 9, Health: 10 });
  assert.equal(
    sum(calc(x, now).parts, p => p.day),
    108,
  );
  assert.equal(
    sum(calc(x, now).parts, p => p.amount),
    1520,
  );
  assert.deepEqual(by(dropKind(x, 'Health', 'Home'), 'weight'), { Food: 50, Transport: 20, Shopping: 10, Home: 10, Fun: 10 });
  assert.deepEqual(
    weigh(KINDS, 'Food', 100).map(k => k.weight),
    [100, 0, 0, 0, 0],
  );
  assert.deepEqual(
    weigh(weigh(KINDS, 'Food', 100), 'Food', 60).map(k => k.weight),
    [60, 10, 10, 10, 10],
  );
});
test('renaming and removing keep the spending', () => {
  const a = spend(s, 'Chai', 20, 'Food'),
    b = changeKind(a, 'Food', { ...a.kinds[0], name: 'Meals' });
  assert.equal(spentOn(calc(b, now), 'Meals'), 20);
  assert.equal(parse(b, 'chai 20', now)!.category, 'Meals');
  assert.equal(parse(b, 'biryani 200', now)!.category, 'Meals');
  const c = dropKind(b, 'Meals', 'Fun');
  assert.equal(spentOn(calc(c, now), 'Fun'), 20);
  assert.equal(whole(c), 100);
  const h = addKind(s, { name: 'Health', ...usual('Health') });
  assert.equal(parse(h, 'medicine 90', now)!.category, 'Health');
  assert.equal(parse(s, 'medicine 90', now)!.category, undefined);
});
test('weights stay whole through any order of changes', () => {
  let x = s,
    seed = 7;
  const r = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
  for (let i = 0; i < 3000; i++) {
    const k = x.kinds[r(x.kinds.length)],
      o = r(4);
    if (o === 0 && x.kinds.length < 14) x = addKind(x, { name: 'K' + i, ...usual('K' + i), weight: r(60) });
    else if (o === 1 && x.kinds.length > 1) x = dropKind(x, k.name, x.kinds.find(q => q !== k)!.name);
    else if (o === 2) x = changeKind(x, k.name, { ...k, weight: r(101) });
    else x = spend(x, 'x', r(90) + 1, k.name, now - r(20));
    if (x.spends.length > 25) x = { ...x, spends: [] };
    const v = calc(x, now);
    assert.equal(whole(x), 100);
    assert.ok(x.kinds.every(q => Number.isInteger(q.weight) && q.weight >= 0));
    assert.equal(
      sum(v.parts, p => p.day),
      Math.max(0, v.share),
    );
    assert.equal(
      sum(v.parts, p => p.amount),
      Math.max(0, v.pool),
    );
  }
});
test('older data gets the usual categories', () => {
  assert.equal(tidy(undefined, KINDS), KINDS);
  assert.equal(
    sum(
      tidy(
        [
          { ...KINDS[0], weight: 3 },
          { ...KINDS[1], weight: 4 },
        ],
        KINDS,
      ),
      k => k.weight,
    ),
    100,
  );
  const v = calc(sample(now), now);
  assert.equal(
    sum(v.parts, p => p.amount),
    v.pool,
  );
});

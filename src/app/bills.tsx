import React, { useState } from 'react';
import { dropBill, saveBill } from '../core/actions';
import { billsBetween, dates, repeats, rs, sum } from '../core/calc';
import { short } from '../core/dates';
import type { Bill } from '../core/model';
import { act } from '../store';
import { Btn, Card, Chip, Field, Item, num, Page, Sheet, T, Tap, Two } from '../ui/kit';
import { BillRow } from '../ui/lists';
import { draftOf, RepeatFields, repeatOf } from '../ui/repeat';
import { useApp } from '../ui/use';
export default function Bills() {
  const { s, v, c } = useApp(),
    [form, setForm] = useState<Bill | 'new' | null>(null),
    late = billsBetween(s, v.start - 62, v.start - 1).filter(d => !d.paid),
    here = billsBetween(s, v.start, v.end),
    all = [...late, ...here].sort((a, b) => +a.paid - +b.paid || a.day - b.day),
    due = all.filter(d => !d.paid),
    later = s.bills
      .filter(b => !here.some(d => d.bill.id === b.id))
      .map(b => ({ b, day: dates(b, v.end + 1, v.end + 800)[0] }))
      .filter(x => x.day);
  return (
    <Page title="Bills" right={<Chip icon="plus" text="Bill" onPress={() => setForm('new')} />}>
      <T color={c.gink} style={{ marginBottom: 12 }}>
        {due.length
          ? `${rs(sum(due, d => d.bill.amount))} still to pay before payday. It is already set aside.`
          : s.bills.length
            ? 'All paid for this month.'
            : 'Add rent, recharge, gym and other bills. They are set aside before your daily amount.'}
      </T>
      {all.length > 0 && (
        <Card>
          {all.map((d, i) => (
            <BillRow key={d.bill.id + d.day} d={d} first={!i} onEdit={() => setForm(d.bill)} />
          ))}
        </Card>
      )}
      {later.length > 0 && (
        <Card i={1} title="Later">
          {later.map(({ b, day }, i) => (
            <Item
              key={b.id}
              first={!i}
              name={b.name}
              sub={`Due ${short(day)}\n${repeats(b)}`}
              end={rs(b.amount)}
              onPress={() => setForm(b)}
            />
          ))}
        </Card>
      )}
      {form && <Form b={form === 'new' ? null : form} onClose={() => setForm(null)} />}
    </Page>
  );
}
function Form({ b, onClose }: { b: Bill | null; onClose: () => void }) {
  const { now, c } = useApp(),
    [name, setName] = useState(b?.name ?? ''),
    [amt, setAmt] = useState(b ? String(b.amount) : ''),
    [d, set] = useState(draftOf(b, now)),
    r = repeatOf(d),
    ok = name.trim() && num(amt) > 0 && r;
  return (
    <Sheet open onClose={onClose} title={b ? 'Edit bill' : 'Add a bill'}>
      <Two>
        <Field label="Name" value={name} onChangeText={setName} />
        <Field label="Amount" money placeholder="₹" value={amt} onChangeText={setAmt} />
      </Two>
      <RepeatFields d={d} set={set} label={b ? 'First due' : 'Next due'} />
      <Btn
        style={{ marginTop: 14 }}
        disabled={!ok}
        text="Save bill"
        onPress={() => {
          onClose();
          act(`${name.trim()} saved`, s =>
            saveBill(s, { ...(b ? { id: b.id } : {}), name: name.trim(), amount: num(amt), paid: b?.paid ?? [], ...r! }),
          );
        }}
      />
      {b && (
        <Tap
          style={{ alignItems: 'center', marginTop: 4 }}
          onPress={() => {
            onClose();
            act(`${b.name} deleted`, s => dropBill(s, b.id));
          }}
        >
          <T color={c.link}>Delete bill</T>
        </Tap>
      )}
    </Sheet>
  );
}

import React, { useState } from 'react';
import { View } from 'react-native';
import { boughtPlan, dropSpend, payBill, saveSpend } from '../core/actions';
import { Due, line, repeats, rs } from '../core/calc';
import { inDays, short } from '../core/dates';
import { iconOf } from '../core/kinds';
import { Category, Plan, Spend } from '../core/model';
import { act } from '../store';
import { Btn, Chip, css, DateField, Field, Item, num, Select, Sheet, T, Tap, Tick, Two } from './kit';
import { useApp } from './use';
export function SpendRow({ e, first }: { e: Spend; first?: boolean }) {
  const { s } = useApp(),
    [open, setOpen] = useState(false);
  return (
    <>
      <Item first={first} icon={iconOf(s, e.category)} name={e.name} sub={line(s, e)} end={rs(e.amount)} onPress={() => setOpen(true)} />
      {open && <EditSpend e={e} onClose={() => setOpen(false)} />}
    </>
  );
}
function EditSpend({ e, onClose }: { e: Spend; onClose: () => void }) {
  const { s, now, c } = useApp(),
    [x, set] = useState(e),
    [a, setA] = useState(String(e.amount)),
    ok = num(a) > 0 && x.name.trim();
  return (
    <Sheet open onClose={onClose} title="Edit spending">
      <Field label="What" value={x.name} onChangeText={name => set({ ...x, name })} />
      <Two>
        <Field label="Amount" money value={a} onChangeText={setA} />
        <DateField label="Date" value={x.day} max={now} onChange={day => day !== null && set({ ...x, day })} />
      </Two>
      <Two>
        <Select<Category>
          label="Expense type"
          value={x.category}
          items={s.kinds.map(k => [k.name, k.name])}
          onChange={category => set({ ...x, category })}
        />
        <Select
          label="Paid from"
          value={x.account}
          items={s.accounts.map(q => [q.id, q.name])}
          onChange={account => set({ ...x, account })}
        />
      </Two>
      <Select
        label="Counts as"
        box={{ marginTop: 8 }}
        value={x.as ?? 'day'}
        items={[
          ['day', 'Everyday'],
          ['unplanned', 'Unplanned'],
          ['planned', 'Planned'],
        ]}
        onChange={k => set({ ...x, as: k === 'day' ? undefined : (k as 'planned') })}
      />
      <Btn
        style={{ marginTop: 14 }}
        disabled={!ok}
        text="Save"
        onPress={() => {
          onClose();
          act(`${x.name.trim()} saved`, q => saveSpend(q, { ...x, name: x.name.trim(), amount: num(a) }));
        }}
      />
      <Tap
        onPress={() => {
          onClose();
          act(`${e.name} deleted`, q => dropSpend(q, e.id));
        }}
        style={{ alignItems: 'center', marginTop: 4 }}
      >
        <T color={c.link}>Delete</T>
      </Tap>
    </Sheet>
  );
}
export function BillRow({ d, first, onEdit }: { d: Due; first?: boolean; onEdit?: () => void }) {
  const { now } = useApp(),
    n = d.day - now;
  return (
    <Item
      first={first}
      name={d.bill.name}
      sub={`${d.paid ? 'Paid' : `Due ${short(d.day)}, ${n < 0 ? 'overdue' : inDays(n)}`}\n${repeats(d.bill)}`}
      onPress={onEdit}
      end={
        <View style={[css.row, { gap: 10 }]}>
          <T b>{rs(d.bill.amount)}</T>
          <Tick
            on={d.paid}
            label={`${d.bill.name} paid`}
            onPress={() => act(d.paid ? `${d.bill.name} marked unpaid` : `${d.bill.name} paid`, s => payBill(s, d.bill, d.day, now))}
          />
        </View>
      }
    />
  );
}
export const BuyRow = ({ x, first }: { x: Plan; first?: boolean }) => {
  const { now } = useApp();
  return (
    <Item
      first={first}
      icon="bag"
      name={x.name}
      sub={`${rs(x.amount)}, already set aside`}
      end={<Chip text="Bought" label={`Bought ${x.name}`} onPress={() => act(`${x.name} bought`, s => boughtPlan(s, x, now))} />}
    />
  );
};

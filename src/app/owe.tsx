import React, { useState } from 'react';
import { Share, View } from 'react-native';
import { addLoan, dropLoan, settle } from '../core/actions';
import { owed, primary, rs, sum } from '../core/calc';
import { Day, short } from '../core/dates';
import type { Loan } from '../core/model';
import { act } from '../store';
import { Bar, Btn, Card, Chip, Count, DateField, Field, Item, num, Page, Seg, Select, Sheet, T, Tap, Two } from '../ui/kit';
import { useApp } from '../ui/use';
export default function Owe() {
  const { s, now, c } = useApp(),
    [form, setForm] = useState(false),
    [open, setOpen] = useState<Loan | null>(null),
    by = (a: Loan, b: Loan) => (a.due ?? 1e9) - (b.due ?? 1e9),
    of = (k: Loan['kind']) => s.loans.filter(l => l.kind === k && owed(l) > 0).sort(by),
    done = s.loans.filter(l => owed(l) <= 0);
  const row = (l: Loan, i: number) => (
    <Item
      key={l.id}
      first={!i}
      letter={l.who[0]}
      name={l.who}
      sub={[
        owed(l) <= 0 ? 'All settled' : l.due === null ? 'No date' : l.due < now ? `Late, was due ${short(l.due)}` : `Due ${short(l.due)}`,
        l.note,
      ]
        .filter(Boolean)
        .join(', ')}
      end={rs(owed(l) || l.amount)}
      onPress={() => setOpen(l)}
    >
      {l.back > 0 && owed(l) > 0 && <Bar value={l.back / l.amount} />}
    </Item>
  );
  return (
    <Page title="Lent and borrowed" right={<Chip icon="plus" text="Add" onPress={() => setForm(true)} />}>
      <Card hero>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {(
            [
              ['lent', 'You will get'],
              ['borrowed', 'You owe'],
            ] as const
          ).map(([k, n]) => (
            <View key={k} style={{ flex: 1 }}>
              <T color={c.hink}>{n}</T>
              <Count n={sum(of(k), owed)} size={30} color={c.hink} />
            </View>
          ))}
        </View>
      </Card>
      <Card i={1} title="You will get">
        {of('lent').map(row)}
        {!of('lent').length && <T dim>Nobody owes you.</T>}
      </Card>
      <Card i={2} title="You owe">
        {of('borrowed').map(row)}
        {!of('borrowed').length && <T dim>You owe nobody.</T>}
      </Card>
      {done.length > 0 && (
        <Card i={3} title="Settled">
          {done.map(row)}
        </Card>
      )}
      <T size={14} color={c.gdim}>
        Lending is not counted as spending, but it lowers your spare money until it comes back. Money you owe is set aside in the month it
        is due.
      </T>
      {form && <Form onClose={() => setForm(false)} />}
      {open && <Settle l={open} onClose={() => setOpen(null)} />}
    </Page>
  );
}
function Form({ onClose }: { onClose: () => void }) {
  const { s, now } = useApp(),
    [kind, setKind] = useState<Loan['kind']>('lent'),
    [who, setWho] = useState(''),
    [amt, setAmt] = useState(''),
    [acc, setAcc] = useState(primary(s)),
    [due, setDue] = useState<Day | null>(null),
    [note, setNote] = useState('');
  return (
    <Sheet open onClose={onClose} title="Lent or borrowed">
      <Seg
        value={kind}
        onChange={setKind}
        items={[
          ['lent', 'I lent'],
          ['borrowed', 'I borrowed'],
        ]}
      />
      <Two>
        <Field label="Person’s name" value={who} onChangeText={setWho} />
        <Field label="Amount" money placeholder="₹" value={amt} onChangeText={setAmt} />
      </Two>
      <Two>
        <Select
          label={kind === 'lent' ? 'Paid from' : 'Save to'}
          value={acc}
          items={s.accounts.filter(a => a.type === 'bank').map(a => [a.id, a.name])}
          onChange={setAcc}
        />
        <DateField label="Due back" optional value={due} onChange={setDue} />
      </Two>
      <Field label="Note" box={{ marginTop: 8 }} placeholder="Optional" value={note} onChangeText={setNote} />
      <Btn
        style={{ marginTop: 14 }}
        disabled={!who.trim() || !(num(amt) > 0)}
        text="Save"
        onPress={() => {
          onClose();
          act(`${rs(num(amt))} ${kind === 'lent' ? 'lent to' : 'borrowed from'} ${who.trim()}`, x =>
            addLoan(x, { kind, who: who.trim(), amount: num(amt), back: 0, day: now, due, note: note.trim() }, acc),
          );
        }}
      />
    </Sheet>
  );
}
function Settle({ l, onClose }: { l: Loan; onClose: () => void }) {
  const { s, now, c } = useApp(),
    [amt, setAmt] = useState(String(owed(l))),
    [acc, setAcc] = useState(primary(s)),
    n = num(amt),
    lent = l.kind === 'lent';
  return (
    <Sheet open onClose={onClose} title={`${l.who}, ${rs(owed(l))}`}>
      <T size={14} dim>
        {lent ? 'Lent' : 'Borrowed'} {rs(l.amount)} on {short(l.day)}
        {l.note ? `, ${l.note}` : ''}
      </T>
      {owed(l) > 0 && (
        <>
          <Two>
            <Field label="Amount" money value={amt} onChangeText={setAmt} />
            <Select
              label={lent ? 'Save to' : 'Paid from'}
              value={acc}
              items={s.accounts.filter(a => a.type === 'bank').map(a => [a.id, a.name])}
              onChange={setAcc}
            />
          </Two>
          <Btn
            style={{ marginTop: 14 }}
            disabled={!(n > 0) || n > owed(l)}
            text={lent ? 'Received' : 'Paid back'}
            onPress={() => {
              onClose();
              act(`${rs(n)} ${lent ? 'received from' : 'paid back to'} ${l.who}`, x => settle(x, l, n, acc, now));
            }}
          />
          {lent && (
            <Chip
              style={{ marginTop: 8, minHeight: 48 }}
              text="Share a reminder"
              onPress={() => {
                void Share.share({
                  message: `Hi ${l.who}, a small reminder about the ${rs(owed(l))}${l.note ? ` for the ${l.note.toLowerCase()}` : ''}. Could you send it ${l.due === null ? 'when you can' : `by ${short(l.due)}`}? Thanks!`,
                }).catch(() => {});
              }}
            />
          )}
        </>
      )}
      <Tap
        style={{ alignItems: 'center', marginTop: 4 }}
        onPress={() => {
          onClose();
          act(`${l.who} deleted`, x => dropLoan(x, l.id));
        }}
      >
        <T color={c.link}>Delete</T>
      </Tap>
    </Sheet>
  );
}

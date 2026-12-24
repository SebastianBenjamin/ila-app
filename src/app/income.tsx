import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { dropIncome, dropSource, receive, saveSource } from '../core/actions';
import { incomeBetween, nameOf, newestFirst, primary, repeats, rs, sum, total, within } from '../core/calc';
import { Day, short } from '../core/dates';
import { INCOME_KINDS, Source } from '../core/model';
import { act } from '../store';
import { Btn, Card, Chip, Count, css, DateField, Field, Icon, Item, num, Page, Select, Sheet, T, Tap, Two } from '../ui/kit';
import { draftOf, RepeatFields, repeatOf } from '../ui/repeat';
import { useApp } from '../ui/use';
const REMIND: [string, string][] = [
  ['0', 'On the day'],
  ['1', 'One day before'],
  ['3', 'Three days before'],
  ['-1', 'Never'],
];
export default function IncomePage() {
  const { s, now, v, c } = useApp(),
    { got } = useLocalSearchParams<{ got?: string }>(),
    [form, setForm] = useState<Source | 'new' | null>(null),
    [take, setTake] = useState<{ source: Source; day: Day } | null>(null);
  useEffect(() => {
    const [i, d] = (got ?? '').split('@'),
      x = s.sources.find(y => y.id === i);
    if (x) setTake({ source: x, day: +d });
  }, [got]);
  const here = within(s.incomes, v.start, v.end),
    next = [
      ...incomeBetween(s, v.start - 31, v.start - 1).filter(d => !d.got && d.source.repeat !== 'once'),
      ...incomeBetween(s, v.start, v.end + 31),
    ].filter(d => !d.got),
    soon = next.filter(d => d.day >= v.start && d.day <= v.end);
  return (
    <Page title="Income" right={<Chip icon="plus" text="Source" onPress={() => setForm('new')} />}>
      <Card hero>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T color={c.hink}>Received</T>
            <Count n={total(here)} size={30} color={c.hink} />
          </View>
          <View style={{ flex: 1 }}>
            <T color={c.hink}>Still to come</T>
            <Count n={sum(soon, d => d.source.amount)} size={30} color={c.hink} />
          </View>
        </View>
        <T size={14} color={c.hink}>
          {short(v.start)} to {short(v.end)}
        </T>
      </Card>
      <Card i={1} title="Coming up">
        {next.length ? (
          next
            .slice(0, 6)
            .map((d, i) => (
              <Item
                key={d.source.id + d.day}
                first={!i}
                name={d.source.name}
                sub={`${d.day < now ? 'Was due ' : ''}${short(d.day)}, to ${nameOf(s, d.source.account)}`}
                end={d.day <= now + 3 ? <Chip text={`Add ${rs(d.source.amount)}`} onPress={() => setTake(d)} /> : rs(d.source.amount)}
              />
            ))
        ) : (
          <T dim>Add a source, like your salary, to see its dates here.</T>
        )}
      </Card>
      <Card i={2} title="Received">
        {here.length ? (
          newestFirst(here).map((e, i) => (
            <Item
              key={e.id}
              first={!i}
              name={e.name}
              sub={`${short(e.day)}, ${e.kind}, ${nameOf(s, e.account)}`}
              end={
                <View style={css.row}>
                  <T b>{rs(e.amount)}</T>
                  <Tap
                    label={`Delete ${e.name}`}
                    onPress={() => act(`${e.name} deleted`, x => dropIncome(x, e.id))}
                    style={{ width: 40, alignItems: 'center', marginRight: -10 }}
                  >
                    <Icon name="x" size={20} color={c.dim} />
                  </Tap>
                </View>
              }
            />
          ))
        ) : (
          <T dim>Nothing yet this month.</T>
        )}
      </Card>
      <Card i={3} title="Sources">
        {s.sources.length ? (
          s.sources.map((x, i) => (
            <Item
              key={x.id}
              first={!i}
              name={x.name}
              sub={`${x.kind}, ${repeats(x).toLowerCase()}, to ${nameOf(s, x.account)}`}
              end={rs(x.amount)}
              onPress={() => setForm(x)}
            />
          ))
        ) : (
          <T dim>No sources yet.</T>
        )}
      </Card>
      <T size={14} color={c.gdim}>
        Income counts in your daily amount only after you add it as received.
      </T>
      {form && <Form x={form === 'new' ? null : form} onClose={() => setForm(null)} />}
      {take && <Take {...take} onClose={() => setTake(null)} />}
    </Page>
  );
}
function Form({ x, onClose }: { x: Source | null; onClose: () => void }) {
  const { s, now, c } = useApp(),
    [name, setName] = useState(x?.name ?? ''),
    [amt, setAmt] = useState(x ? String(x.amount) : ''),
    [kind, setKind] = useState(x?.kind ?? 'Salary'),
    [acc, setAcc] = useState(x?.account ?? primary(s)),
    [rem, setRem] = useState(String(x?.remind ?? 0)),
    [d, set] = useState(draftOf(x, now)),
    r = repeatOf(d);
  return (
    <Sheet open onClose={onClose} title={x ? 'Edit source' : 'New income source'}>
      <Two>
        <Field label="Name" placeholder="Like Salary" value={name} onChangeText={setName} />
        <Field label="Amount" money placeholder="₹" value={amt} onChangeText={setAmt} />
      </Two>
      <Two>
        <Select label="Kind" value={kind} items={INCOME_KINDS.map(k => [k, k])} onChange={setKind} />
        <Select label="Save to" value={acc} items={s.accounts.filter(a => a.type === 'bank').map(a => [a.id, a.name])} onChange={setAcc} />
      </Two>
      <RepeatFields d={d} set={set} label={x ? 'First date' : 'Next date'} />
      <Select label="Remind me to add it" box={{ marginTop: 8 }} value={rem} items={REMIND} onChange={setRem} />
      <Btn
        style={{ marginTop: 14 }}
        disabled={!name.trim() || !(num(amt) > 0) || !r}
        text="Save source"
        onPress={() => {
          onClose();
          act(`${name.trim()} saved`, q =>
            saveSource(q, {
              ...(x ? { id: x.id } : {}),
              name: name.trim(),
              amount: num(amt),
              kind,
              account: acc,
              remind: +rem,
              got: x?.got ?? [],
              ...r!,
            }),
          );
        }}
      />
      {x && (
        <Tap
          style={{ alignItems: 'center', marginTop: 4 }}
          onPress={() => {
            onClose();
            act(`${x.name} deleted`, q => dropSource(q, x.id));
          }}
        >
          <T color={c.link}>Delete source</T>
        </Tap>
      )}
    </Sheet>
  );
}
function Take({ source, day, onClose }: { source: Source; day: Day; onClose: () => void }) {
  const { s, now } = useApp(),
    [amt, setAmt] = useState(String(source.amount)),
    [on, setOn] = useState(Math.min(now, day)),
    [acc, setAcc] = useState(source.account);
  return (
    <Sheet open onClose={onClose} title={`${source.name} received`}>
      <Two>
        <Field label="Amount received" money value={amt} onChangeText={setAmt} />
        <DateField label="Date" value={on} max={now} onChange={d => d !== null && setOn(d)} />
      </Two>
      <Select
        label="Save to"
        box={{ marginTop: 8 }}
        value={acc}
        items={s.accounts.filter(a => a.type === 'bank').map(a => [a.id, a.name])}
        onChange={setAcc}
      />
      <Btn
        style={{ marginTop: 14 }}
        disabled={!(num(amt) > 0)}
        text="Add income"
        onPress={() => {
          onClose();
          act(`${source.name} ${rs(num(amt))} added`, q => receive(q, source, day, num(amt), on, acc));
        }}
      />
    </Sheet>
  );
}

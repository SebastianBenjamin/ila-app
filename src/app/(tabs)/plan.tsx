import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { dropPlan, savePlan } from '../../core/actions';
import { billsBetween, incomeBetween, planned, rs, sum, takes, total, within } from '../../core/calc';
import { periodEnd, periodName, periodStart, short } from '../../core/dates';
import type { Plan as PlanItem } from '../../core/model';
import { act } from '../../store';
import { Btn, Card, Chip, Count, css, Field, Icon, Item, Link, num, Page, Select, T, Tap, Two } from '../../ui/kit';
import { BuyRow } from '../../ui/lists';
import { useApp } from '../../ui/use';
export default function Plan() {
  const { s, now, v, c } = useApp(),
    [m, setM] = useState(0),
    p = v.period + m,
    a = periodStart(p, s.payday),
    z = periodEnd(p, s.payday),
    [name, setName] = useState(''),
    [amt, setAmt] = useState(''),
    [kind, setKind] = useState<PlanItem['kind']>('spend'),
    [how, setHow] = useState<PlanItem['how']>('once');
  const got = total(within(s.incomes, a, z)),
    due = incomeBetween(s, a, z).filter(d => !d.got),
    income = got + sum(due, d => d.source.amount),
    bills = billsBetween(s, a, z),
    goals = planned(s, p, 'goal'),
    jars = sum(s.jars, j => j.monthly),
    buys = planned(s, p, 'spend');
  const people = sum(
      s.loans.filter(l => l.kind === 'borrowed' && l.due !== null && l.due >= a && l.due <= z),
      l => l.amount - l.back,
    ),
    free = income - sum(bills, d => d.bill.amount) - goals - jars - buys - s.cushion - people,
    items = s.plans.filter(x => takes(x, p) > 0);
  const add = () => {
    const n = num(amt);
    if (!(n > 0) || !name.trim()) return;
    act(`${name.trim()} added to ${periodName(p)}`, x =>
      savePlan(x, { kind, name: name.trim(), amount: n, period: p, from: how === 'save' ? v.period : p, how }),
    );
    setName('');
    setAmt('');
  };
  const row = (x: PlanItem, i: number) => (
    <Item
      key={x.id}
      first={!i}
      icon={x.kind === 'goal' ? 'jars' : 'bag'}
      name={x.name}
      sub={
        x.how === 'save'
          ? `${rs(takes(x, p))} a month, ${rs(x.amount)} in ${periodName(x.period)}`
          : x.how === 'every'
            ? 'Every month'
            : x.done
              ? 'Bought'
              : 'Once'
      }
      end={
        <View style={css.row}>
          <T b>{rs(takes(x, p))}</T>
          <Tap
            label={`Delete ${x.name}`}
            onPress={() => act(`${x.name} removed`, q => dropPlan(q, x.id))}
            style={{ width: 40, alignItems: 'center', marginRight: -10 }}
          >
            <Icon name="x" size={20} color={c.dim} />
          </Tap>
        </View>
      }
    />
  );
  return (
    <Page tab title="Plan">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -16, marginBottom: 14, flexGrow: 0 }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
      >
        {[0, 1, 2, 3, 4, 5, 6].map(i => (
          <Chip key={i} text={periodName(v.period + i)} on={i === m} onPress={() => setM(i)} />
        ))}
      </ScrollView>
      <Card title={`Add to ${periodName(p)}`}>
        <View style={[css.row, { gap: 8 }]}>
          <Field box={{ flex: 1 }} placeholder="Goal or expense" value={name} onChangeText={setName} />
          <Field box={{ width: 104 }} placeholder="₹" accessibilityLabel="Amount" money value={amt} onChangeText={setAmt} />
        </View>
        <Two>
          <Select
            label="Type"
            value={kind}
            items={[
              ['spend', 'Expense'],
              ['goal', 'Goal'],
            ]}
            onChange={setKind}
          />
          <Select
            label="How"
            value={how}
            items={[
              ['once', `In ${periodName(p)}`],
              ...(m ? [['save', 'Save up monthly'] as [PlanItem['how'], string]] : []),
              ['every', 'Every month'],
            ]}
            onChange={setHow}
          />
        </Two>
        <Btn style={{ marginTop: 12 }} text={`Add to ${periodName(p)}`} onPress={add} />
      </Card>
      <Card i={1} hero>
        <T color={c.hink}>
          {m ? 'Free to spend' : 'Left for everyday spending'}, {short(a)} to {short(z)}
        </T>
        <Count n={m ? free : v.free} color={c.hink} />
        <T color={c.hink}>
          {m
            ? `${rs(free / (z - a + 1))} a day, if your income arrives`
            : v.own
              ? v.spare < 0
                ? `${rs(-v.spare)} too little for your daily amount`
                : `${rs(v.spare)} of it is spare`
              : `${rs(v.limit)} a day`}
        </T>
      </Card>
      <Card i={2} title="Jars and goals" right={<Link text="Open jars" to="/jars" />}>
        {s.jars
          .filter(j => j.monthly)
          .map((j, i) => (
            <Item key={j.id} first={!i} icon="jars" name={j.name} sub="Every month" end={rs(j.monthly)} />
          ))}
        {items.filter(x => x.kind === 'goal').map(x => row(x, 1))}
        {!jars && !goals && <T dim>Nothing planned.</T>}
      </Card>
      <Card i={3} title="Planned spending">
        {m === 0 &&
          items.filter(x => x.kind === 'spend' && x.how === 'once' && !x.done).map((x, i) => <BuyRow key={'b' + x.id} x={x} first={!i} />)}
        {items.filter(x => x.kind === 'spend').map((x, i) => row(x, i + (m === 0 ? 1 : 0)))}
        {!items.some(x => x.kind === 'spend') && <T dim>Nothing planned.</T>}
      </Card>
      {due.length > 0 && (
        <Card i={4} title="Expected income">
          {due.map((d, i) => (
            <Item key={d.source.id + d.day} first={!i} name={d.source.name} sub={short(d.day)} end={rs(d.source.amount)} />
          ))}
        </Card>
      )}
      <Card i={5} title="Also set aside">
        <Item first name="Bills" sub={`${bills.length} this month`} end={rs(sum(bills, d => d.bill.amount))} />
        <Item name="Unplanned money" sub={m ? 'Kept for surprises' : `${rs(v.unplanned)} used so far`} end={rs(s.cushion)} />
        {people > 0 && <Item name="To pay back" end={rs(people)} />}
      </Card>
    </Page>
  );
}

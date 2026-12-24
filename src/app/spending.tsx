import React, { useState } from 'react';
import { View } from 'react-native';
import { dropIncome } from '../core/actions';
import { billsBetween, nameOf, rs, sum, total, within } from '../core/calc';
import { long, short } from '../core/dates';
import { CATEGORIES } from '../core/model';
import { act } from '../store';
import { Card, Chip, Count, css, Field, Icon, Item, Page, T, Tap } from '../ui/kit';
import { SpendRow } from '../ui/lists';
import { useApp } from '../ui/use';
export default function Spending() {
  const { s, now, v, c } = useApp(),
    [q, setQ] = useState(''),
    [f, setF] = useState(''),
    [n, setN] = useState(20),
    hit = (t: string) => t.toLowerCase().includes(q.trim().toLowerCase());
  const spends = s.spends.filter(e => (!f || e.category === f) && hit(e.name)),
    income = s.incomes.filter(e => (!f || f === 'Income') && hit(e.name)),
    all = [...new Set([...spends, ...income].map(e => e.day))].sort((a, b) => b - a),
    days = all.slice(0, n);
  const bills = sum(
    billsBetween(s, v.start, v.end).filter(d => d.paid),
    d => d.bill.amount,
  );
  return (
    <Page title="Money in and out">
      <Card hero>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T color={c.hink}>In</T>
            <Count n={total(within(s.incomes, v.start, now))} size={30} color={c.hink} />
          </View>
          <View style={{ flex: 1 }}>
            <T color={c.hink}>Out</T>
            <Count n={total(within(s.spends, v.start, now)) + bills} size={30} color={c.hink} />
          </View>
        </View>
        <T size={14} color={c.hink}>
          {short(v.start)} to today, bills included
        </T>
      </Card>
      <Field placeholder="Search" value={q} onChangeText={setQ} />
      <View style={[css.wrap, { marginVertical: 12 }]}>
        {['', ...CATEGORIES, 'Income'].map(k => (
          <Chip key={k} text={k || 'All'} on={f === k} onPress={() => setF(k)} />
        ))}
      </View>
      {days.map((d, i) => {
        const a = spends.filter(e => e.day === d),
          b = income.filter(e => e.day === d);
        return (
          <Card
            key={d}
            i={i}
            title={d === now ? 'Today' : d === now - 1 ? 'Yesterday' : long(d)}
            right={
              <T size={14} dim>
                {[b.length && `${rs(total(b))} in`, a.length && `${rs(total(a))} out`].filter(Boolean).join(', ')}
              </T>
            }
          >
            {b.map((e, k) => (
              <Item
                key={e.id}
                first={!k}
                icon="plus"
                name={e.name}
                sub={`${e.kind}, ${nameOf(s, e.account)}`}
                end={
                  <View style={css.row}>
                    <T b>+{rs(e.amount)}</T>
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
            ))}
            {[...a].reverse().map((e, k) => (
              <SpendRow key={e.id} e={e} first={!k && !b.length} />
            ))}
          </Card>
        );
      })}
      {!days.length && (
        <Card>
          <T dim>{s.spends.length ? 'Nothing matches.' : 'Nothing spent yet.'}</T>
        </Card>
      )}
      {all.length > n && <Chip text="Show older days" onPress={() => setN(n + 30)} />}
    </Page>
  );
}

import React, { useState } from 'react';
import { View } from 'react-native';
import { rs, spentOn, sum } from '../core/calc';
import { periodName, short } from '../core/dates';
import { CATEGORIES, Category } from '../core/model';
import { act, quiet } from '../store';
import { Bar, Btn, Card, Chip, Field, Item, num, Page, Seg, Sheet, T, Tap, Icon, css, Select, Two } from '../ui/kit';
import { useApp } from '../ui/use';
export default function Budgets() {
  const { s, v, c } = useApp(),
    d = s.daily,
    [edit, setEdit] = useState<Category | 'cushion' | null>(null),
    [from, setFrom] = useState<Category>('Home'),
    [to, setTo] = useState<Category>('Fun'),
    [amt, setAmt] = useState('');
  const step = (k: 'weekday' | 'weekend', n: number) => quiet(x => ({ ...x, daily: { ...x.daily, [k]: Math.max(0, x.daily[k] + n) } })),
    free = Math.max(0, s.budgets[from] - spentOn(v, from)),
    m = num(amt);
  const line = (n: string, x: number, minus = true) => (
    <View key={n} style={[css.row, { paddingVertical: 4 }]}>
      <T style={{ flex: 1 }}>{n}</T>
      <T b>
        {minus ? '−' : ''}
        {rs(x)}
      </T>
    </View>
  );
  return (
    <Page title="Budgets">
      <Card title="Daily amount">
        <Seg
          value={d.own ? 'own' : 'even'}
          onChange={k => quiet(x => ({ ...x, daily: { ...x.daily, own: k === 'own' } }))}
          items={[
            ['own', 'I set it'],
            ['even', 'Split equally'],
          ]}
        />
        {d.own ? (
          <>
            {(
              [
                ['weekday', 'Monday to Friday'],
                ['weekend', 'Saturday and Sunday'],
              ] as const
            ).map(([k, n], i) => (
              <Item
                key={k}
                first={!i}
                name={n}
                end={
                  <View style={[css.row, { gap: 8 }]}>
                    <Step icon="minus" label={`Less for ${n}`} onPress={() => step(k, -50)} />
                    <T b style={{ minWidth: 54, textAlign: 'center' }}>
                      {rs(d[k])}
                    </T>
                    <Step icon="plus" label={`More for ${n}`} onPress={() => step(k, 50)} />
                  </View>
                }
              />
            ))}
            <T style={{ marginTop: 8 }}>
              {v.spare < 0
                ? `You have ${rs(v.free)} until ${short(v.end + 1)}, so this is ${rs(-v.spare)} too much. ${v.share > 0 ? `About ${rs(v.share)} a day would last.` : ''}`
                : `Fits until ${short(v.end + 1)}, with ${rs(v.spare)} spare.`}
            </T>
            {v.spare < 0 && v.share > 0 && (
              <Btn
                style={{ marginTop: 10, marginBottom: 10 }}
                text={`Split ${rs(v.free)} equally`}
                onPress={() => quiet(x => ({ ...x, daily: { ...x.daily, own: false } }))}
              />
            )}
            <T size={14} dim>
              Food, Transport and Fun count against the day. Shopping and Home use the spare money.
            </T>
          </>
        ) : (
          <T style={{ marginTop: 10 }}>
            {v.free > 0 || v.used > 0
              ? `${rs(v.limit)} a day for ${v.daysLeft} days, from the ${rs(v.free)} you have until ${short(v.end + 1)}. All spending counts, and the amount is worked out again every morning.`
              : 'Nothing is left to split. Add your income or check your balances in Accounts.'}
          </T>
        )}
      </Card>
      <Card i={1} title={`${periodName(v.period)} budgets`}>
        {CATEGORIES.map((k, i) => {
          const u = spentOn(v, k),
            b = s.budgets[k];
          return (
            <Item
              key={k}
              first={!i}
              icon={k}
              name={k}
              sub={b ? `${rs(u)} of ${rs(b)}` : `${rs(u)} spent, no budget set`}
              end={b ? `${rs(Math.abs(b - u))} ${b < u ? 'over' : 'left'}` : <T color={c.link}>Set</T>}
              onPress={() => setEdit(k)}
            >
              {b > 0 && <Bar value={u / b} />}
            </Item>
          );
        })}
        <Item
          name="Unplanned money"
          sub={`${rs(v.unplanned)} of ${rs(s.cushion)} used`}
          end={<T color={c.link}>Change</T>}
          onPress={() => setEdit('cushion')}
        />
      </Card>
      {sum(CATEGORIES as unknown as Category[], k => s.budgets[k]) > 0 && (
        <Card i={2} title="Move money">
          <Two>
            <Select label="From" value={from} items={CATEGORIES.map(k => [k, k])} onChange={setFrom} />
            <Select label="To" value={to} items={CATEGORIES.map(k => [k, k])} onChange={setTo} />
          </Two>
          <Field box={{ marginTop: 8 }} label={`Amount, up to ${rs(free)}`} money placeholder="₹" value={amt} onChangeText={setAmt} />
          <Btn
            style={{ marginTop: 12 }}
            disabled={!(m > 0) || m > free || from === to}
            text="Move"
            onPress={() => {
              act(`${rs(m)} moved from ${from} to ${to}`, x => ({
                ...x,
                budgets: { ...x.budgets, [from]: x.budgets[from] - m, [to]: x.budgets[to] + m },
              }));
              setAmt('');
            }}
          />
        </Card>
      )}
      <Card i={3} title="How the daily amount works">
        {line('Income received', v.income, false)}
        {line('Bills this month', v.bills)}
        {line('Jars and goals', v.jars)}
        {line('Planned spending', v.plans)}
        {line('Unplanned money', s.cushion)}
        {line('Spent already', v.out)}
        {v.gone > 0 && line('Not in your accounts any more', v.gone)}
        <View style={{ borderTopWidth: 1, borderColor: c.line, marginTop: 6 }}>{line('Left until payday', v.pool - v.out, false)}</View>
        <T size={14} dim style={{ marginTop: 6 }}>
          {v.gone > 0
            ? 'Your accounts hold less than your income would leave, for example because it was spent before you began here. '
            : ''}
          Lending, repayments and extra jar money are counted too, so the last line can differ a little.
        </T>
      </Card>
      {edit && <Edit k={edit} onClose={() => setEdit(null)} />}
    </Page>
  );
}
const Step = ({ icon, label, onPress }: { icon: 'plus' | 'minus'; label: string; onPress: () => void }) => {
  const { c, t } = useApp();
  return (
    <Tap label={label} onPress={onPress} style={{ width: 44, alignItems: 'center', backgroundColor: c.hi, borderRadius: t.look.rs }}>
      <Icon name={icon} />
    </Tap>
  );
};
function Edit({ k, onClose }: { k: Category | 'cushion'; onClose: () => void }) {
  const { s } = useApp(),
    name = k === 'cushion' ? 'Unplanned money' : k,
    [a, setA] = useState(String((k === 'cushion' ? s.cushion : s.budgets[k]) || '')),
    n = a.trim() ? num(a) : 0;
  return (
    <Sheet open onClose={onClose} title={name}>
      <T size={14} dim style={{ marginBottom: 8 }}>
        {k === 'cushion' ? 'Kept each month for things nobody could plan.' : 'For each month, from payday to payday.'}
      </T>
      <Field label="Each month" money placeholder="₹0" value={a} onChangeText={setA} />
      <Btn
        style={{ marginTop: 14 }}
        disabled={!(n >= 0)}
        text="Save"
        onPress={() => {
          onClose();
          act(`${name} is now ${rs(n)}`, x => (k === 'cushion' ? { ...x, cushion: n } : { ...x, budgets: { ...x.budgets, [k]: n } }));
        }}
      />
    </Sheet>
  );
}

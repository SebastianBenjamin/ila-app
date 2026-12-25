import React, { useState } from 'react';
import { View } from 'react-native';
import { budgetOf, rs, spentOn, sum } from '../core/calc';
import { periodName, short } from '../core/dates';
import { Category } from '../core/model';
import { KindSheet } from '../ui/KindSheet';
import { act, quiet } from '../store';
import { Bar, Btn, Card, Chip, Field, Item, num, Page, Seg, Sheet, Step, T, css, Select, Two } from '../ui/kit';
import { mix } from '../theme/theme';
import { useApp } from '../ui/use';
export default function Budgets() {
  const { s, v, c, t } = useApp(),
    names = s.kinds.map(k => k.name),
    d = s.daily,
    [edit, setEdit] = useState(false),
    // The category that is open, or '' for a new one.
    [kind, setKind] = useState<Category | null>(null),
    [from, setFrom] = useState<Category>(names[names.length - 2] ?? names[0]),
    [to, setTo] = useState<Category>(names[names.length - 1]),
    [amt, setAmt] = useState('');
  const step = (k: 'weekday' | 'weekend', n: number) => quiet(x => ({ ...x, daily: { ...x.daily, [k]: Math.max(0, x.daily[k] + n) } })),
    free = Math.max(0, (s.budgets[from] ?? 0) - spentOn(v, from)),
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
            ['even', 'Auto split'],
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
                text={`Auto split ${rs(v.free)}`}
                onPress={() => quiet(x => ({ ...x, daily: { ...x.daily, own: false } }))}
              />
            )}
            <T size={14} dim>
              {and(s.kinds.filter(k => k.every).map(k => k.name)) || 'Nothing'} count{s.kinds.filter(k => k.every).length === 1 ? 's' : ''}{' '}
              against the day. The rest uses the spare money.
            </T>
          </>
        ) : (
          <T style={{ marginTop: 10 }}>
            {v.free > 0 || v.used > 0
              ? `${rs(v.limit)} a day for ${v.daysLeft} days, from the ${rs(v.free)} you have until ${short(v.end + 1)}. It is worked out again every morning.`
              : 'Nothing is left to split. Add your income or check your balances in Accounts.'}
          </T>
        )}
      </Card>
      <Card
        i={1}
        title={v.own ? `${periodName(v.period)} budgets` : 'Split by weight'}
        right={<Chip icon="plus" text="Category" onPress={() => setKind('')} />}
      >
        {!v.own && (
          <>
            <View
              style={{
                flexDirection: 'row',
                gap: 2,
                height: 14,
                borderRadius: Math.min(7, t.look.rs),
                overflow: 'hidden',
                marginBottom: 6,
              }}
            >
              {v.parts.map((p, i) => (
                <View
                  key={p.name}
                  style={{ flex: Math.max(0.01, p.weight), backgroundColor: mix(c.card, c.acc, 1 - (0.75 * i) / v.parts.length) }}
                />
              ))}
            </View>
            {v.parts.map((p, i) => (
              <Item
                key={p.name}
                first={!i}
                icon={p.icon}
                name={p.name}
                sub={`${rs(p.day)} a day. ${p.left < 0 ? `${rs(-p.left)} over its part` : `${rs(p.left)} left of ${rs(p.amount)}`}`}
                end={`${p.weight}%`}
                onPress={() => setKind(p.name)}
              >
                {p.spent > 0 && <Bar value={p.spent / Math.max(1, p.amount)} />}
              </Item>
            ))}
            <T size={14} dim style={{ marginVertical: 8 }}>
              Tap one to change its weight. If one runs ahead, its own days get smaller first and the others keep their part.
            </T>
          </>
        )}
        {v.own &&
          s.kinds.map((k, i) => {
            const u = spentOn(v, k.name),
              b = budgetOf(s, v, k.name);
            return (
              <Item
                key={k.name}
                first={!i}
                icon={k.icon}
                name={k.name}
                sub={b ? `${rs(u)} of ${rs(b)}` : `${rs(u)} spent, no budget set`}
                end={b ? `${rs(Math.abs(b - u))} ${b < u ? 'over' : 'left'}` : <T color={c.link}>Set</T>}
                onPress={() => setKind(k.name)}
              >
                {b > 0 && <Bar value={u / b} />}
              </Item>
            );
          })}
        <Item
          name="Unplanned money"
          sub={`${rs(v.unplanned)} of ${rs(s.cushion)} used`}
          end={<T color={c.link}>Change</T>}
          onPress={() => setEdit(true)}
        />
      </Card>
      {v.own && sum(names, k => s.budgets[k] ?? 0) > 0 && (
        <Card i={2} title="Move money">
          <Two>
            <Select label="From" value={from} items={names.map(k => [k, k])} onChange={setFrom} />
            <Select label="To" value={to} items={names.map(k => [k, k])} onChange={setTo} />
          </Two>
          <Field box={{ marginTop: 8 }} label={`Amount, up to ${rs(free)}`} money placeholder="₹" value={amt} onChangeText={setAmt} />
          <Btn
            style={{ marginTop: 12 }}
            disabled={!(m > 0) || m > free || from === to}
            text="Move"
            onPress={() => {
              act(`${rs(m)} moved from ${from} to ${to}`, x => ({
                ...x,
                budgets: { ...x.budgets, [from]: x.budgets[from] - m, [to]: (x.budgets[to] ?? 0) + m },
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
      {edit && <Edit onClose={() => setEdit(false)} />}
      {kind !== null && <KindSheet name={kind || undefined} onClose={() => setKind(null)} />}
    </Page>
  );
}
const and = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : (l[0] ?? ''));
function Edit({ onClose }: { onClose: () => void }) {
  const { s } = useApp(),
    [a, setA] = useState(String(s.cushion || '')),
    n = a.trim() ? num(a) : 0;
  return (
    <Sheet open onClose={onClose} title="Unplanned money">
      <T size={14} dim style={{ marginBottom: 8 }}>
        Kept each month for things nobody could plan.
      </T>
      <Field label="Each month" money placeholder="₹0" value={a} onChangeText={setA} />
      <Btn
        style={{ marginTop: 14 }}
        disabled={!(n >= 0)}
        text="Save"
        onPress={() => {
          onClose();
          act(`Unplanned money is now ${rs(n)}`, x => ({ ...x, cushion: n }));
        }}
      />
    </Sheet>
  );
}

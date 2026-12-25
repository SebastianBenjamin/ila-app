import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { alerts } from '../../core/alerts';
import { billsBetween, incomeBetween, nameOf, rs } from '../../core/calc';
import { short } from '../../core/dates';
import { Hero } from '../../ui/heroes';
import { Card, Chip, css, Icon, Item, Link, Page, T, Tap } from '../../ui/kit';
import { BillRow, BuyRow, SpendRow } from '../../ui/lists';
import { QuickAdd } from '../../ui/QuickAdd';
import { useApp } from '../../ui/use';
export default function Today() {
  const { s, now, v, c, t } = useApp(),
    { add } = useLocalSearchParams<{ add?: string }>(),
    n = alerts(s, now).length;
  const income = incomeBetween(s, v.start, now).filter(d => !d.got),
    bills = billsBetween(s, v.start - 31, v.end)
      .filter(d => !d.paid)
      .slice(0, 2),
    buys = s.plans.filter(x => x.kind === 'spend' && x.period === v.period && !x.done),
    list = [...v.today].reverse();
  const top = (icon: 'budgets' | 'bell' | 'theme', label: string, to: string) => (
    <Tap
      label={label}
      onPress={() => router.push(to as never)}
      style={{ width: 44, height: 44, alignItems: 'center', backgroundColor: c.hi, borderRadius: t.look.pill }}
    >
      <Icon name={icon} />
    </Tap>
  );
  return (
    <Page tab>
      <View style={[css.row, { gap: 8, marginBottom: 12 }]}>
        <T size={14} color={c.gdim} style={{ flex: 1 }}>
          {s.sample ? 'Sample numbers. Start your own in Settings.' : ''}
        </T>
        {top('budgets', 'Reports', '/reports')}
        <View>
          {top('bell', `Notifications, ${n}`, '/alerts')}
          {n > 0 && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -4,
                right: -4,
                minWidth: 20,
                height: 20,
                borderRadius: 10,
                paddingHorizontal: 5,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: c.acc,
              }}
            >
              <T size={12} b color={c.on} style={{ lineHeight: 16 }}>
                {n}
              </T>
            </View>
          )}
        </View>
        {top('theme', 'Settings', '/settings')}
      </View>
      <Hero />
      <Card i={1}>
        <QuickAdd focus={add} />
      </Card>
      {!v.own && v.limit > 0 && (
        <Card i={2} title="Today’s split" right={<Link text="Weights" to="/budgets" />}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
            {v.parts
              .filter(p => p.weight > 0 || p.used > 0)
              .map(p => (
                <View key={p.name} style={{ width: '50%', padding: 4 }}>
                  <View style={[css.row, { gap: 8, backgroundColor: c.hi, borderRadius: t.look.rs, padding: 10 }]}>
                    <Icon name={p.icon} size={20} />
                    <View style={{ flex: 1 }}>
                      <T size={14} lines={1}>
                        {p.name}
                      </T>
                      <T b lines={1}>
                        {rs(Math.abs(p.dayLeft))} {p.dayLeft < 0 ? 'over' : 'left'}
                      </T>
                    </View>
                  </View>
                </View>
              ))}
          </View>
        </Card>
      )}
      {income.length > 0 && (
        <Card i={2} title="Income to add">
          {income.map((d, i) => (
            <Item
              key={d.source.id + d.day}
              first={!i}
              name={d.source.name}
              sub={`${short(d.day)}, to ${nameOf(s, d.source.account)}`}
              end={
                <Chip
                  text={`Add ${rs(d.source.amount)}`}
                  onPress={() => router.push({ pathname: '/income', params: { got: `${d.source.id}@${d.day}` } } as never)}
                />
              }
            />
          ))}
        </Card>
      )}
      <Card i={3} title="Next bills" right={<Link text="All bills" to="/bills" />}>
        {bills.length ? (
          bills.map((d, i) => <BillRow key={d.bill.id + d.day} d={d} first={!i} />)
        ) : (
          <T dim>{s.bills.length ? 'Every bill this month is paid.' : 'No bills yet.'}</T>
        )}
      </Card>
      {buys.length > 0 && (
        <Card i={4} title="To buy this month" right={<Link text="Plan ahead" to="/plan" />}>
          {buys.map((x, i) => (
            <BuyRow key={x.id} x={x} first={!i} />
          ))}
        </Card>
      )}
      <Card i={5} title="Today’s spending" right={<Link text="All spending" to="/spending" />}>
        {list.length ? list.map((e, i) => <SpendRow key={e.id} e={e} first={!i} />) : <T dim>Nothing yet today.</T>}
      </Card>
    </Page>
  );
}

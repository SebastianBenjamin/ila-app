import React, { useState } from 'react';
import { View } from 'react-native';
import { billsBetween, rs, sum, total, within } from '../core/calc';
import { Day, periodEnd, periodName, periodOf, periodStart, range, short, utc, WEEK, weekday } from '../core/dates';
import { CATEGORIES } from '../core/model';
import { Bars, Chart, Columns, Legend, RunLine } from '../ui/charts';
import { Card, Chip, Count, css, Page, Seg, T, Tap } from '../ui/kit';
import { useApp } from '../ui/use';
import { best, mix } from '../theme/theme';
type Kind = 'day' | 'week' | 'month';
export default function Reports() {
  const { s, now, c, t } = useApp(),
    [k, setK] = useState<Kind>('week'),
    [o, setO] = useState(0);
  const span = (x: number): [Day, Day] => {
    if (k === 'day') return [now + x, now + x];
    if (k === 'week') {
      const a = now - weekday(now) + x * 7;
      return [a, a + 6];
    }
    const p = periodOf(now, s.payday) + x;
    return [periodStart(p, s.payday), periodEnd(p, s.payday)];
  };
  const on = (d: Day) => total(s.spends.filter(e => e.day === d)),
    first = Math.min(now, ...s.spends.map(e => e.day), ...s.incomes.map(e => e.day)),
    limit = (d: Day) => (weekday(d) > 4 ? s.daily.weekend : s.daily.weekday),
    out = (a: Day, z: Day) =>
      total(within(s.spends, a, z)) +
      sum(
        billsBetween(s, a, z).filter(d => d.paid),
        d => d.bill.amount,
      );
  const [a, z] = span(o),
    [pa, pz] = span(o - 1),
    live = z >= now,
    end = Math.min(z, now),
    L = within(s.spends, a, z),
    B = within(s.spends, pa, live ? pa + (end - a) : pz),
    tot = total(L),
    was = total(B),
    days = range(a, end).map(on),
    n = days.length,
    big = [...L].sort((x, y) => y.amount - x.amount)[0],
    inc = total(within(s.incomes, a, z)),
    bills = sum(
      billsBetween(s, a, z).filter(d => d.paid),
      d => d.bill.amount,
    ),
    p = periodOf(a, s.payday),
    known = pz >= first;
  const four: [string, string][] =
    k === 'day'
      ? [
          [String(L.length), 'entries'],
          [big ? rs(big.amount) : 'None', big ? `biggest, ${big.name}` : 'biggest'],
          [rs(total(within(s.spends, a - 6, a)) / 7), 'a day, last 7 days'],
          [s.daily.own ? rs(limit(a)) : 'Shared', 'your amount that day'],
        ]
      : [
          [rs(tot / n), 'a day on average'],
          [String(days.filter(x => !x).length), 'days with no spending'],
          [big ? rs(big.amount) : 'None', big ? `biggest, ${big.name}` : 'biggest'],
          k === 'month' && inc
            ? [`${Math.round(((inc - tot - bills) / inc) * 100)}%`, 'of income not spent']
            : [String(L.length), 'entries'],
        ];
  const title =
      k === 'day'
        ? o === 0
          ? 'Today'
          : o === -1
            ? 'Yesterday'
            : `${WEEK[weekday(a)]} ${short(a)}`
        : k === 'week'
          ? o === 0
            ? 'This week'
            : `${short(a)} to ${short(z)}`
          : periodName(p, true),
    unit = k === 'day' ? 'day' : k;
  const cats = CATEGORIES.map(x => ({ x, v: total(L.filter(e => e.category === x)), before: total(B.filter(e => e.category === x)) })).sort(
      (x, y) => y.v - x.v,
    ),
    names = Object.values(
      L.reduce<Record<string, { x: string; v: number; n: number }>>((m, e) => {
        const q = (m[e.name] ??= { x: e.name, v: 0, n: 0 });
        q.v += e.amount;
        q.n++;
        return m;
      }, {}),
    )
      .sort((x, y) => y.v - x.v)
      .slice(0, 6);
  const run = (x: Day, y: Day, stop: Day) => {
      let q = 0;
      return range(x, y).map(d => (d > stop ? null : (q += on(d))));
    },
    weekCols = (d0: Day, d1: Day, mark: (d: Day) => boolean) =>
      range(d0, d1).map(d => ({
        x: WEEK[weekday(d)],
        v: d > now ? (s.daily.own ? limit(d) : 0) : on(d),
        soon: d > now,
        on: mark(d),
        tip: d > now ? `${short(d)}: still to come` : `${WEEK[weekday(d)]} ${short(d)}: ${rs(on(d))}`,
      }));
  let i = 1;
  return (
    <Page title="Reports">
      <Seg
        value={k}
        onChange={x => {
          setK(x);
          setO(0);
        }}
        items={[
          ['day', 'Daily'],
          ['week', 'Weekly'],
          ['month', 'Monthly'],
        ]}
      />
      <View style={[css.row, { marginVertical: 12 }]}>
        <Chip text="Earlier" disabled={span(o - 1)[1] < first} onPress={() => setO(o - 1)} />
        <T b color={c.gink} style={{ flex: 1, textAlign: 'center' }}>
          {title}
        </T>
        <Chip text="Later" disabled={o >= 0} onPress={() => setO(o + 1)} />
      </View>
      <React.Fragment key={k + o}>
        <Card hero>
          <T color={c.hink}>{k === 'day' ? `Spent on ${short(a)}` : `Spent, ${short(a)} to ${short(end)}`}</T>
          <Count n={tot} color={c.hink} />
          <T color={c.hink}>
            {!known
              ? `No records before this ${unit}`
              : tot === was
                ? `The same as the ${unit} before`
                : `${rs(Math.abs(tot - was))} ${tot > was ? 'more' : 'less'} than ${live && k !== 'day' ? `the same days of the ${unit} before` : `the ${unit} before`}`}
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
            {four.map(([x, y]) => (
              <View key={y} style={{ width: '50%', paddingVertical: 5, paddingRight: 8 }}>
                <T b size={20} color={c.hink}>
                  {x}
                </T>
                <T size={14} color={c.hink}>
                  {y}
                </T>
              </View>
            ))}
          </View>
        </Card>
        {k === 'day' && (
          <Chart
            i={i++}
            title="The last 7 days"
            sub="Tap a column to read it."
            table={[['Day', 'Spent'], ...range(a - 6, a).map(d => [short(d), rs(on(d))])]}
          >
            {tip => <Columns tip={tip} data={weekCols(a - 6, a, d => d === a)} />}
          </Chart>
        )}
        {k === 'week' && (
          <Chart
            i={i++}
            title="Day by day"
            sub={live && s.daily.own ? 'Dashed columns are your amounts for the days to come.' : 'Tap a column to read it.'}
            table={[['Day', 'Spent'], ...range(a, end).map(d => [short(d), rs(on(d))])]}
          >
            {tip => <Columns tip={tip} data={weekCols(a, z, d => d === now)} />}
          </Chart>
        )}
        {k === 'month' && (
          <Chart
            i={i++}
            title="How the month added up"
            sub="Slide along the lines to compare a day."
            table={[
              ['Day', 'This month', 'Before'],
              ...run(a, z, now)
                .map((x, j) => [String(j + 1), x === null ? '' : rs(x), known ? rs(run(pa, pz, pz)[j] ?? 0) : ''])
                .filter((_, j) => j % 5 === 4),
            ]}
          >
            {tip => <RunLine tip={tip} now={run(a, z, now)} before={known ? (run(pa, pz, pz) as number[]) : null} />}
          </Chart>
        )}
        {(tot > 0 || was > 0) && (
          <Chart
            i={i++}
            title="Where it went"
            sub={known ? `The thin mark is the ${unit} before.` : 'By expense type.'}
            table={[['Type', 'Spent', 'Before'], ...cats.map(x => [x.x, rs(x.v), rs(x.before)])]}
          >
            {() => <Bars data={cats} />}
          </Chart>
        )}
        {k === 'week' &&
          (() => {
            const l = range(o - 7, o)
              .map(j => span(j))
              .filter(x => x[1] >= first)
              .map(([x, y]) => ({
                x: String(utc(x).getUTCDate()),
                v: total(within(s.spends, x, y)),
                on: x === a,
                tip: `${short(x)} to ${short(y)}: ${rs(total(within(s.spends, x, y)))}`,
              }));
            return (
              l.length > 1 && (
                <Chart
                  i={i++}
                  title="Week after week"
                  sub="Each column starts on a Monday."
                  table={[['Week', 'Spent'], ...l.map(x => x.tip.split(': '))]}
                >
                  {tip => <Columns data={l} tip={tip} />}
                </Chart>
              )
            );
          })()}
        {k === 'month' &&
          (() => {
            const soft = mix(c.link, c.card, 0.5),
              l = range(p - 5, p)
                .map(q => {
                  const x = periodStart(q, s.payday),
                    y = periodEnd(q, s.payday);
                  return {
                    x: periodName(q).slice(0, 3),
                    v: total(within(s.incomes, x, y)),
                    w: out(x, y),
                    on: q === p,
                    y,
                    tip: `${periodName(q)}: ${rs(total(within(s.incomes, x, y)))} in, ${rs(out(x, y))} out`,
                  };
                })
                .filter(x => x.y >= first);
            return (
              <Chart
                i={i++}
                title="Money in and money out"
                sub="Out includes bills. Tap a month to read it."
                table={[['Month', 'In', 'Out'], ...l.map(x => [x.x, rs(x.v), rs(x.w)])]}
              >
                {tip => (
                  <>
                    <Columns data={l} tip={tip} />
                    <Legend
                      items={[
                        [c.link, 'In'],
                        [soft, 'Out'],
                      ]}
                    />
                  </>
                )}
              </Chart>
            );
          })()}
        {k === 'month' && (
          <Chart
            i={i++}
            title="Which days cost the most"
            sub="Stronger colour means more. Tap a day to read it."
            table={[
              ['Day', 'Spent'],
              ...range(a, end)
                .map(d => [short(d), on(d)] as const)
                .sort((x, y) => y[1] - x[1])
                .slice(0, 10)
                .map(([d, x]) => [d, rs(x)]),
            ]}
          >
            {tip => {
              const top = Math.max(1, ...days);
              return (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {WEEK.map(w => (
                    <T key={w} size={13} dim style={css.cell}>
                      {w}
                    </T>
                  ))}
                  {Array.from({ length: weekday(a) }, (_, j) => (
                    <View key={'e' + j} style={css.cell} />
                  ))}
                  {range(a, z).map(d => {
                    const v = d > now ? 0 : on(d),
                      bg = mix(c.hi, c.link, v / top);
                    return (
                      <View key={d} style={[css.cell, { padding: 1.5 }]}>
                        <Tap
                          label={`${short(d)} ${rs(v)}`}
                          onPress={() => tip(`${WEEK[weekday(d)]} ${short(d)}: ${d > now ? 'still to come' : rs(v)}`)}
                          style={{
                            minHeight: 36,
                            borderRadius: Math.min(6, t.look.rs),
                            alignItems: 'center',
                            backgroundColor: bg,
                            opacity: d > now ? 0.5 : 1,
                          }}
                        >
                          <T size={13} color={best(bg, 0)}>
                            {utc(d).getUTCDate()}
                          </T>
                        </Tap>
                      </View>
                    );
                  })}
                </View>
              );
            }}
          </Chart>
        )}
        {k === 'month' &&
          tot > 0 &&
          (() => {
            const l = WEEK.map((x, j) => {
                const g = days.filter((_, q) => weekday(a + q) === j);
                return { x, v: g.length ? sum(g, y => y) / g.length : 0 };
              }),
              top = Math.max(...l.map(x => x.v));
            return (
              <Chart
                i={i++}
                title="A usual week for you"
                sub={`${l.find(x => x.v === top)!.x} costs you the most.`}
                table={[['Day', 'Average'], ...l.map(x => [x.x, rs(x.v)])]}
              >
                {tip => <Columns tip={tip} data={l.map(x => ({ ...x, on: x.v === top, tip: `${x.x}: ${rs(x.v)} on average` }))} />}
              </Chart>
            );
          })()}
        {k === 'month' &&
          inc > 0 &&
          (() => {
            const l = [
              { x: 'Bills', v: bills },
              { x: 'Spending', v: tot },
              { x: 'Kept', v: Math.max(0, inc - bills - tot) },
            ].map(x => ({ ...x, end: `${rs(x.v)}, ${Math.round((x.v / inc) * 100)}%` }));
            return (
              <Chart
                i={i++}
                title="What your income did"
                sub={`${rs(inc)} came in.`}
                table={[['Part', 'Amount'], ...l.map(x => [x.x, x.end])]}
              >
                {() => <Bars data={l} max={inc} />}
              </Chart>
            );
          })()}
        {k === 'month' &&
          inc > 0 &&
          (() => {
            const m: Record<string, number> = {};
            for (const e of within(s.incomes, a, z)) m[e.kind] = (m[e.kind] ?? 0) + e.amount;
            const l = Object.entries(m)
              .map(([x, v]) => ({ x, v }))
              .sort((x, y) => y.v - x.v);
            return (
              <Chart i={i++} title="Where income came from" sub="By kind." table={[['Kind', 'Amount'], ...l.map(x => [x.x, rs(x.v)])]}>
                {() => <Bars data={l} />}
              </Chart>
            );
          })()}
        {names.length > 0 && (
          <Chart
            i={i++}
            title={k === 'day' ? 'What you bought' : 'What you spend on most'}
            sub="Same names are added together."
            table={[['What', 'Times', 'Amount'], ...names.map(x => [x.x, String(x.n), rs(x.v)])]}
          >
            {() => <Bars data={names.map(x => ({ ...x, end: `${rs(x.v)}${x.n > 1 ? `, ${x.n} times` : ''}` }))} />}
          </Chart>
        )}
        {k !== 'day' &&
          (() => {
            const l = s.accounts.map(q => ({ x: q.name, v: total(L.filter(e => e.account === q.id)) })).filter(x => x.v);
            return (
              l.length > 1 && (
                <Chart
                  i={i++}
                  title="How you paid"
                  sub="Bills are not included."
                  table={[['Account', 'Spent'], ...l.map(x => [x.x, rs(x.v)])]}
                >
                  {() => <Bars data={l} />}
                </Chart>
              )
            );
          })()}
      </React.Fragment>
    </Page>
  );
}

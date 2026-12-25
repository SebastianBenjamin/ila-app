import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { rs } from '../core/calc';
import { periodStart, periodOf, short, today } from '../core/dates';
import { load, loadSample, save } from '../store';
import { LOOKS } from '../theme/theme';
import { Btn, Card, Chip, css, Field, num, Page, T } from '../ui/kit';
import { LookPic } from '../ui/LookPic';
import { useApp } from '../ui/use';
export default function Start() {
  const { c, s } = useApp(),
    [pay, setPay] = useState('1'),
    [inc, setInc] = useState(''),
    [bank, setBank] = useState(''),
    [cash, setCash] = useState(''),
    [day, setDay] = useState('300'),
    [end, setEnd] = useState('600'),
    n = (t: string) => Math.max(0, num(t) || 0),
    p = Math.round(num(pay)),
    now = today(),
    ok = p >= 1 && p <= 31;
  const go = () => {
    const x = load(),
      d = periodStart(periodOf(now, p), p),
      i = n(inc);
    // The income of the month that is already running is counted, and the next ones are asked for on payday.
    save({
      ...x,
      ready: true,
      sample: false,
      payday: p,
      daily: { own: true, weekday: n(day), weekend: n(end) },
      accounts: x.accounts.map(a => ({ ...a, opening: a.id === 'cash' ? n(cash) : bank.trim() ? n(bank) - i : 0 })),
      sources: i
        ? [{ id: 's1', name: 'Salary', kind: 'Salary', amount: i, account: 'bank', day: d, repeat: 'month', remind: 0, got: [d] }]
        : [],
      incomes: i ? [{ id: 'i1', day: d, name: 'Salary', amount: i, account: 'bank', kind: 'Salary' }] : [],
    });
    router.replace('/');
  };
  return (
    <Page>
      <T b size={34} color={c.gink} style={{ marginTop: 10, lineHeight: 38 }}>
        What can you spend today?
      </T>
      <T color={c.gdim} style={{ marginTop: 8, marginBottom: 16 }}>
        A few numbers and the app tells you every day. Everything stays on this phone.
      </T>
      <Card>
        <Field label="Payday, the date your month starts" keyboardType="number-pad" value={pay} onChangeText={setPay} maxLength={2} />
        {ok && (
          <T size={14} dim style={{ marginTop: 4 }}>
            This month started on {short(periodStart(periodOf(now, p), p))}.
          </T>
        )}
        <Field box={{ marginTop: 10 }} label="Money you get each month" money placeholder="₹" value={inc} onChangeText={setInc} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <Field box={{ flex: 1 }} label="In the bank now" money placeholder="₹" value={bank} onChangeText={setBank} />
          <Field box={{ flex: 1 }} label="Cash now" money placeholder="₹" value={cash} onChangeText={setCash} />
        </View>
        <T size={14} dim style={{ marginTop: 8 }}>
          What you have now is what gets split until payday. Leave the bank empty if your income is all still there.
        </T>
      </Card>
      <Card i={1} title="Daily amount">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Field box={{ flex: 1 }} label="Monday to Friday" money value={day} onChangeText={setDay} />
          <Field box={{ flex: 1 }} label="Saturday, Sunday" money value={end} onChangeText={setEnd} />
        </View>
        <T size={14} dim style={{ marginTop: 8 }}>
          For food, transport and fun. About {rs(((n(day) * 5 + n(end) * 2) / 7) * 30.4)} a month. You can change it any time.
        </T>
      </Card>
      <Card i={2} title="Pick a design">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
          {['soft', 'sunset', 'chai', 'dial', 'moon', 'paper'].map(k => (
            <View key={k} style={{ width: '33.333%', padding: 5 }}>
              <LookPic id={k} />
              <Chip
                style={{ marginTop: 6 }}
                on={s.design.look === k}
                text={LOOKS.find(l => l.id === k)!.name}
                onPress={() => save({ ...load(), design: { ...load().design, look: k } })}
              />
            </View>
          ))}
        </View>
        <T size={14} dim style={{ marginTop: 8 }}>
          Ten more are in Settings, with their colours.
        </T>
      </Card>
      <Btn text="Start" disabled={!ok} onPress={go} />
      <View style={[css.row, { justifyContent: 'center', marginTop: 10 }]}>
        <Chip
          text="Look around with sample numbers"
          onPress={() => {
            loadSample();
            router.replace('/');
          }}
        />
      </View>
    </Page>
  );
}

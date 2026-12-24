import React, { useState } from 'react';
import { View } from 'react-native';
import { dropJar, jarMoney, saveJar } from '../../core/actions';
import { monthlyRate, monthsToTarget, rs, sum } from '../../core/calc';
import { periodName } from '../../core/dates';
import { Jar, JAR_TYPES, JarType } from '../../core/model';
import { act } from '../../store';
import { mix } from '../../theme/theme';
import { Btn, Card, Chip, Count, css, Field, num, Page, Select, Sheet, T, Tap, Two } from '../../ui/kit';
import { JarPic } from '../../ui/Jar';
import { useApp } from '../../ui/use';
const GROUPS = [
    ['none', 'No interest'],
    ['interest', 'Earns interest'],
    ['market', 'Market-linked'],
  ] as const,
  KINDS = (Object.keys(JAR_TYPES) as JarType[]).map(k => [k, JAR_TYPES[k].name] as [JarType, string]);
export default function Jars() {
  const { s, v, c, now } = useApp(),
    [form, setForm] = useState<Jar | 'new' | null>(null),
    [money, setMoney] = useState<Jar | null>(null),
    all = sum(s.jars, j => j.value),
    shade = [1, 0.62, 0.32].map(k => mix(c.hero, c.hink, k));
  const facts = (j: Jar) => {
    const g = JAR_TYPES[j.type].group,
      up = j.value - j.put,
      m = monthsToTarget(j),
      r = monthlyRate(j),
      o = [`${rs(j.put)} put in${g === 'none' ? '' : up < 0 ? `, ${rs(-up)} down` : `, ${rs(up)} ${g === 'market' ? 'up' : 'interest'}`}`];
    if (j.target)
      o.push(
        m === 0
          ? 'Target reached'
          : m === -1
            ? `Target ${rs(j.target)}. Add a monthly amount to get there.`
            : `${g === 'market' ? `If it grows ${j.rate}% a year, reaches` : 'Reaches'} ${rs(j.target)} in ${periodName(v.period + m!, true)}${g === 'market' ? '. Not guaranteed.' : ''}`,
      );
    else if (j.rate)
      o.push(
        `${g === 'market' ? 'Your guess: ' : ''}${j.rate}% a year, about ${rs(j.value * (1 + r) ** 12 + (j.monthly ? (j.monthly * ((1 + r) ** 12 - 1)) / r : 0))} in a year`,
      );
    return o;
  };
  return (
    <Page tab title="Savings jars" right={<Chip icon="plus" text="New jar" onPress={() => setForm('new')} />}>
      <Card hero>
        <T color={c.hink}>In all jars</T>
        <Count n={all} color={c.hink} />
        {all > 0 && (
          <>
            <View style={{ flexDirection: 'row', gap: 3, height: 12, marginVertical: 12 }}>
              {GROUPS.map(([g], i) => {
                const x = sum(
                  s.jars.filter(j => JAR_TYPES[j.type].group === g),
                  j => j.value,
                );
                return x ? <View key={g} style={{ flex: x, borderRadius: 3, backgroundColor: shade[i] }} /> : null;
              })}
            </View>
            <View style={[css.wrap, { columnGap: 16, rowGap: 4 }]}>
              {GROUPS.map(([g, n], i) => {
                const x = sum(
                  s.jars.filter(j => JAR_TYPES[j.type].group === g),
                  j => j.value,
                );
                return x ? (
                  <View key={g} style={[css.row, { gap: 6 }]}>
                    <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: shade[i] }} />
                    <T size={14} color={c.hink}>
                      {n} {rs(x)}
                    </T>
                  </View>
                ) : null;
              })}
            </View>
          </>
        )}
      </Card>
      {s.jars.map((j, i) => {
        const filled = j.filled === v.period,
          t = JAR_TYPES[j.type];
        return (
          <Card key={j.id} i={i + 1}>
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <JarPic jar={j} />
              <View style={{ flex: 1 }}>
                <T b size={18}>
                  {j.name}
                </T>
                <T size={14} dim>
                  {t.name}
                  {j.rate && t.group === 'interest' ? `, ${j.rate}%` : ''}
                </T>
                <Count n={j.value} size={28} />
                {facts(j).map(x => (
                  <T key={x} size={14} dim style={{ marginTop: 3 }}>
                    {x}
                  </T>
                ))}
                <View style={[css.wrap, { marginTop: 12 }]}>
                  {j.monthly > 0 && (
                    <Chip
                      disabled={filled}
                      text={filled ? `${periodName(v.period)} added` : `Add ${rs(j.monthly)}`}
                      onPress={() => act(`${rs(j.monthly)} put in ${j.name}`, x => jarMoney(x, j, j.monthly, now, true))}
                    />
                  )}
                  <Chip text="Change" label={`Change ${j.name}`} onPress={() => setMoney(j)} />
                </View>
              </View>
            </View>
          </Card>
        );
      })}
      {!s.jars.length && (
        <Card i={1}>
          <T>No jars yet.</T>
          <T dim size={14} style={{ marginVertical: 8 }}>
            A jar keeps money for one thing, like a trip or an emergency fund. It can earn interest or follow a fund.
          </T>
          <Btn text="Make a jar" onPress={() => setForm('new')} />
        </Card>
      )}
      {form && <JarForm jar={form === 'new' ? null : form} onClose={() => setForm(null)} />}
      {money && (
        <Money
          jar={money}
          onClose={() => setMoney(null)}
          onEdit={() => {
            setForm(money);
            setMoney(null);
          }}
        />
      )}
    </Page>
  );
}
function JarForm({ jar, onClose }: { jar: Jar | null; onClose: () => void }) {
  const [name, setName] = useState(jar?.name ?? ''),
    [type, setType] = useState<JarType>(jar?.type ?? 'none'),
    [f, set] = useState({
      value: '',
      monthly: jar ? String(jar.monthly || '') : '',
      rate: jar ? String(jar.rate || '') : '',
      target: jar ? String(jar.target || '') : '',
    }),
    g = JAR_TYPES[type].group,
    n = (t: string) => Math.max(0, num(t) || 0);
  const save = () => {
    const value = jar ? jar.value : n(f.value),
      x = {
        name: name.trim(),
        type,
        monthly: type === 'fd' ? 0 : n(f.monthly),
        rate: g === 'none' ? 0 : Math.min(50, n(f.rate)),
        target: n(f.target),
        value,
        put: jar ? jar.put : value,
        filled: jar?.filled ?? null,
        ...(jar ? { id: jar.id } : {}),
      };
    onClose();
    act(`${x.name} ${jar ? 'saved' : 'added'}`, s => saveJar(s, x));
  };
  return (
    <Sheet open onClose={onClose} title={jar ? 'Edit jar' : 'New jar'}>
      <Field label="Name" value={name} onChangeText={setName} />
      <Select label="Type" box={{ marginTop: 8 }} value={type} items={KINDS} onChange={setType} />
      <T size={14} dim style={{ marginTop: 8 }}>
        {JAR_TYPES[type].about}
      </T>
      <Two>
        {!jar && <Field label="In it now" money placeholder="₹0" value={f.value} onChangeText={value => set({ ...f, value })} />}
        {type !== 'fd' && (
          <Field label="Each month" money placeholder="₹0" value={f.monthly} onChangeText={monthly => set({ ...f, monthly })} />
        )}
      </Two>
      <Two>
        {g !== 'none' && (
          <Field
            label={g === 'market' ? 'Your guess, % a year' : 'Interest, % a year'}
            money
            placeholder="%"
            value={f.rate}
            onChangeText={rate => set({ ...f, rate })}
          />
        )}
        <Field label="Target" money placeholder="Optional" value={f.target} onChangeText={target => set({ ...f, target })} />
      </Two>
      <Btn style={{ marginTop: 14 }} disabled={!name.trim()} text={jar ? 'Save' : 'Add jar'} onPress={save} />
    </Sheet>
  );
}
function Money({ jar, onClose, onEdit }: { jar: Jar; onClose: () => void; onEdit: () => void }) {
  const { now, c } = useApp(),
    [a, setA] = useState(''),
    [val, setVal] = useState(String(Math.round(jar.value))),
    n = num(a),
    market = JAR_TYPES[jar.type].group !== 'none',
    go = (k: number) => {
      onClose();
      act(k > 0 ? `${rs(n)} put in ${jar.name}` : `${rs(n)} taken out of ${jar.name}`, s => jarMoney(s, jar, k * n, now));
    };
  return (
    <Sheet open onClose={onClose} title={jar.name}>
      <Field label="Amount" money placeholder="₹" value={a} onChangeText={setA} />
      <Two>
        <Btn text="Put in" disabled={!(n > 0)} onPress={() => go(1)} />
        <Chip style={{ minHeight: 48 }} text="Take out" disabled={!(n > 0) || n > jar.value} onPress={() => go(-1)} />
      </Two>
      {market && (
        <View style={{ marginTop: 14 }}>
          <Field label="Value today, from your bank or fund app" money value={val} onChangeText={setVal} />
          <Chip
            style={{ marginTop: 8 }}
            text="Save value"
            disabled={!(num(val) >= 0)}
            onPress={() => {
              onClose();
              act(`${jar.name} is now ${rs(num(val))}`, s => saveJar(s, { ...jar, value: num(val) }));
            }}
          />
        </View>
      )}
      <Two>
        <Tap onPress={onEdit} style={{ alignItems: 'center' }}>
          <T color={c.link}>Edit jar</T>
        </Tap>
        <Tap
          onPress={() => {
            onClose();
            act(`${jar.name} deleted. Its money is back in your main account.`, s => dropJar(s, jar, now));
          }}
          style={{ alignItems: 'center' }}
        >
          <T color={c.link}>Delete jar</T>
        </Tap>
      </Two>
    </Sheet>
  );
}

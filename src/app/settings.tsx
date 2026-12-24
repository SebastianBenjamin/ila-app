import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { exportBackup, exportExcel, pickBackup } from '../core/files';
import { months } from '../core/book';
import { Day, periodName, short } from '../core/dates';
import { AlertKind, ALERTS, Design } from '../core/model';
import { allowed, ask } from '../core/notify';
import { act, load, loadSample, quiet, restore, say, startFresh } from '../store';
import { isTree, LOOKS } from '../theme/theme';
import { Btn, Card, Chip, css, DateField, Field, Item, Page, Seg, Sheet, Switch, T, Tap, Two } from '../ui/kit';
import { LookPic } from '../ui/LookPic';
import { useApp } from '../ui/use';
const HEX = /^#[0-9a-f]{6}$/i,
  SWATCHES = [
    '#ffffff',
    '#f4ead8',
    '#ffc21f',
    '#ff8f3f',
    '#e2402b',
    '#cf3f72',
    '#7b2f9f',
    '#1733c9',
    '#0b5c86',
    '#0f8078',
    '#2f7d24',
    '#86d85e',
    '#8a5a2b',
    '#30363d',
    '#0e1626',
    '#000000',
  ];
export default function Settings() {
  const { s, now, v, t, c } = useApp(),
    d = s.design,
    set = (x: Partial<Design>) => quiet(q => ({ ...q, design: { ...q.design, ...x } })),
    [ok, setOk] = useState<boolean | null>(null),
    [a, setA] = useState<Day>(v.start),
    [z, setZ] = useState<Day>(now),
    [busy, setBusy] = useState(false),
    [pay, setPay] = useState(false),
    own = t.palette === 'own';
  useEffect(() => {
    void allowed().then(setOk);
  }, []);
  const run = async (f: () => Promise<unknown>, bad: string) => {
    setBusy(true);
    try {
      await f();
    } catch {
      say(bad);
    }
    setBusy(false);
  };
  const sure = (title: string, text: string, yes: () => void) =>
    Platform.OS === 'web'
      ? yes()
      : Alert.alert(title, text, [
          { text: 'Cancel', style: 'cancel' },
          { text: title, style: 'destructive', onPress: yes },
        ]);
  const palette = (k: string) => set({ palettes: { ...d.palettes, [t.look.id]: k } }),
    colour = (i: number, x: string) =>
      set({ own: { ...d.own, [t.look.id]: t.colors.map((y, j) => (j === i ? x : y)) }, palettes: { ...d.palettes, [t.look.id]: 'own' } });
  return (
    <Page title="Settings">
      <Card title="Design">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
          {LOOKS.map(l => {
            const on = l.id === t.look.id;
            return (
              <Tap
                key={l.id}
                label={`${l.name}. ${l.about}`}
                on={on}
                onPress={() => set({ look: l.id })}
                style={{ width: '33.333%', padding: 5 }}
              >
                <View style={{ borderRadius: 14, borderWidth: 3, borderColor: on ? c.ink : 'transparent', padding: 2 }}>
                  <LookPic id={l.id} />
                </View>
                <T size={14} b={on} style={{ textAlign: 'center' }}>
                  {l.name}
                </T>
              </Tap>
            );
          })}
        </View>
        <T b size={18} style={{ marginTop: 14, marginBottom: 6 }}>
          Colours
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {t.look.palettes.map(p => {
            const on = p.id === t.palette;
            return (
              <Tap
                key={p.id}
                on={on}
                label={p.name}
                onPress={() => palette(p.id)}
                style={{
                  width: '25%',
                  alignItems: 'center',
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: on ? c.hi : 'transparent',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    width: 60,
                    height: 30,
                    borderRadius: 15,
                    overflow: 'hidden',
                    borderWidth: 1,
                    borderColor: c.dim,
                  }}
                >
                  {p.colors.map((x, i) => (
                    <View key={i} style={{ flex: 1, backgroundColor: x }} />
                  ))}
                </View>
                <T size={13} b={on} style={{ textAlign: 'center', marginTop: 4 }}>
                  {p.name}
                </T>
              </Tap>
            );
          })}
        </View>
        <Chip
          style={{ marginTop: 10 }}
          on={own}
          text={own ? 'Using your own colours' : 'Choose your own colours'}
          onPress={() => (own ? palette(t.look.palettes[0].id) : colour(0, t.colors[0]))}
        />
        {own && t.look.seeds.map((n, i) => <ColourRow key={n + t.look.id} name={n} value={t.colors[i]} onChange={x => colour(i, x)} />)}
        {own && (
          <T size={14} dim style={{ marginTop: 8 }}>
            Text colours adjust by themselves, so everything stays readable.
          </T>
        )}
        {isTree(t.look.id) && (
          <View style={{ borderTopWidth: 1, borderColor: c.line, marginTop: 14, paddingTop: 12 }}>
            <T b>New tree</T>
            <T size={14} dim style={{ marginBottom: 8 }}>
              {d.tree === 'month'
                ? 'Each spend dries one bunch of leaves. Older dry leaves fall.'
                : 'All leaves are green each morning. A bigger spend dries more, and going over today’s amount drops them all.'}
            </T>
            <Seg
              value={d.tree}
              onChange={tree => set({ tree })}
              items={[
                ['month', 'Every month'],
                ['day', 'Every day'],
              ]}
            />
          </View>
        )}
        <Item
          name="Animations"
          sub="Also off when your phone is set to reduce motion"
          end={<Switch label="Animations" on={d.motion} onPress={() => set({ motion: !d.motion })} />}
        />
      </Card>
      <Card i={1}>
        <Item
          first
          name="Home screen widgets"
          sub="Ten designs, with quick add"
          onPress={() => router.push('/widgets')}
          end={
            <T b color={c.link}>
              Open
            </T>
          }
        />
      </Card>
      <Card i={2} title="Money setup">
        <Item
          first
          name="Payday"
          sub={`Your month runs from ${short(v.start)} to ${short(v.end)}`}
          onPress={() => setPay(true)}
          end={
            <T b color={c.link}>
              Change
            </T>
          }
        />
        <Item
          name="Income"
          sub="Salary and other money in"
          onPress={() => router.push('/income')}
          end={
            <T b color={c.link}>
              Open
            </T>
          }
        />
        <Item
          name="Daily amount and budgets"
          onPress={() => router.push('/budgets')}
          end={
            <T b color={c.link}>
              Open
            </T>
          }
        />
      </Card>
      <Card i={3} title="Notifications">
        {ok === false && (
          <>
            <T size={14} dim style={{ marginBottom: 8 }}>
              Notifications are not allowed yet, so reminders only show inside the app.
            </T>
            <Btn
              text="Allow notifications"
              onPress={() =>
                void ask().then(x => {
                  setOk(x);
                  if (x) quiet(q => ({ ...q }));
                  else say('Allow them in your phone’s settings for Ila.');
                })
              }
            />
          </>
        )}
        {(Object.keys(ALERTS) as AlertKind[]).map((k, i) => (
          <Item
            key={k}
            first={!i}
            name={ALERTS[k][0]}
            sub={ALERTS[k][1]}
            end={
              <Switch
                label={ALERTS[k][0]}
                on={s.alerts[k]}
                onPress={() => quiet(q => ({ ...q, alerts: { ...q.alerts, [k]: !q.alerts[k] } }))}
              />
            }
          />
        ))}
        {s.alerts.eve && (
          <View>
            <T size={14} dim style={{ marginBottom: 6 }}>
              Evening reminder time
            </T>
            <View style={css.wrap}>
              {['20:00', '20:30', '21:00', '21:30', '22:00', '22:30'].map(x => {
                const [h, m] = x.split(':');
                return (
                  <Chip
                    key={x}
                    on={s.eveningAt === x}
                    text={`${+h - 12}${m === '00' ? '' : ':' + m} pm`}
                    onPress={() => quiet(q => ({ ...q, eveningAt: x }))}
                  />
                );
              })}
            </View>
          </View>
        )}
      </Card>
      <Card i={4} title="Export to Excel">
        <Two>
          <DateField label="From" value={a} onChange={x => x !== null && setA(x)} />
          <DateField label="To" value={z} onChange={x => x !== null && setZ(x)} />
        </Two>
        <T size={14} dim style={{ marginVertical: 10 }}>
          {a > z
            ? 'The first date must come before the last one.'
            : `One sheet for each month: ${months(s, a, z)
                .slice(0, 4)
                .map(p => periodName(p))
                .join(', ')}${months(s, a, z).length > 4 ? ' and more' : ''}, plus a summary.`}
        </T>
        <Btn
          disabled={busy || a > z}
          text="Export .xlsx"
          onPress={() => void run(() => exportExcel(load(), a, z), 'The file could not be made. Please try again.')}
        />
      </Card>
      <Card i={5} title="Your data">
        <T>Everything is saved inside the app on this phone. It is not sent to a sheet or a server.</T>
        <T size={14} dim style={{ marginVertical: 8 }}>
          If you remove the app, its data goes too. Save a backup now and then.
        </T>
        <Two>
          <Chip
            style={{ minHeight: 48 }}
            disabled={busy}
            text="Save a backup"
            onPress={() => void run(() => exportBackup(load()), 'The backup could not be saved.')}
          />
          <Chip
            style={{ minHeight: 48 }}
            disabled={busy}
            text="Restore"
            onPress={() =>
              void run(async () => {
                const x = await pickBackup();
                if (x) restore(x);
              }, 'That file is not a backup of this app.')
            }
          />
        </Two>
        <Tap
          style={{ alignItems: 'center', marginTop: 6 }}
          onPress={() =>
            sure(
              s.sample ? 'Start my own' : 'Erase everything',
              s.sample ? 'The sample numbers will be removed.' : 'All your entries will be removed from this phone. Save a backup first.',
              () => {
                startFresh();
                router.replace('/start');
              },
            )
          }
        >
          <T color={c.link}>{s.sample ? 'Start with my own numbers' : 'Erase everything and start again'}</T>
        </Tap>
      </Card>
      {pay && <Payday onClose={() => setPay(false)} />}
    </Page>
  );
}
function Payday({ onClose }: { onClose: () => void }) {
  const { s, t, c } = useApp();
  return (
    <Sheet open onClose={onClose} title="Payday">
      <T size={14} dim style={{ marginBottom: 10 }}>
        Your months start on this date. Shorter months use their last day.
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: 31 }, (_, i) => i + 1).map(n => (
          <Tap
            key={n}
            on={n === s.payday}
            onPress={() => {
              onClose();
              act(
                `Payday is now the ${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`,
                x => ({ ...x, payday: n }),
              );
            }}
            style={[css.cell, { alignItems: 'center', borderRadius: t.look.rs, backgroundColor: n === s.payday ? c.acc : 'transparent' }]}
          >
            <T b={n === s.payday} color={n === s.payday ? c.on : c.ink}>
              {n}
            </T>
          </Tap>
        ))}
      </View>
    </Sheet>
  );
}
function ColourRow({ name, value, onChange }: { name: string; value: string; onChange: (x: string) => void }) {
  const { c } = useApp(),
    [x, setX] = useState(value);
  useEffect(() => setX(value), [value]);
  return (
    <View style={{ marginTop: 12 }}>
      <View style={[css.row, { gap: 10 }]}>
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: value, borderWidth: 1, borderColor: c.dim }} />
        <Field
          box={{ flex: 1 }}
          label={name}
          value={x}
          autoCapitalize="none"
          maxLength={7}
          onChangeText={y => {
            const q = y.startsWith('#') ? y : '#' + y;
            setX(q);
            if (HEX.test(q)) onChange(q.toLowerCase());
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
        {SWATCHES.map(q => (
          <Tap key={q} label={q} on={q === value} onPress={() => onChange(q)} style={{ width: '12.5%', alignItems: 'center' }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: q,
                borderWidth: q === value ? 3 : 1,
                borderColor: q === value ? c.ink : c.dim,
              }}
            />
          </Tap>
        ))}
      </View>
    </View>
  );
}

import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { canDropAccount, dropAccount, move, saveAccount } from '../../core/actions';
import { nextDate } from '../../core/alerts';
import { short } from '../../core/dates';
import { balance, owed, primary, rs, sum } from '../../core/calc';
import type { Account } from '../../core/model';
import { act } from '../../store';
import { Btn, Card, Check, Chip, Count, css, Field, Item, Link, num, Page, Select, Sheet, T, Tap, Two } from '../../ui/kit';
import { useApp } from '../../ui/use';
export default function Accounts() {
  const { s, now, c } = useApp(),
    [form, setForm] = useState<Account | 'new' | null>(null),
    [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [amt, setAmt] = useState(''),
    main = primary(s),
    f = from || main,
    t = to || s.accounts.find(a => a.id !== f)?.id || '',
    list = s.accounts.map(a => [a.id, a.name] as [string, string]),
    name = (i: string) => list.find(x => x[0] === i)?.[1] ?? '';
  const go = () => {
    const n = num(amt);
    if (!(n > 0) || f === t || !t) return;
    act(`${rs(n)} moved from ${name(f)} to ${name(t)}`, x => move(x, now, f, t, n));
    setAmt('');
  };
  const get = (k: 'lent' | 'borrowed') =>
    sum(
      s.loans.filter(l => l.kind === k),
      owed,
    );
  return (
    <Page tab title="Accounts" right={<Chip icon="plus" text="Account" onPress={() => setForm('new')} />}>
      <Card hero>
        <T color={c.hink}>Yours after card bills</T>
        <Count n={sum(s.accounts, a => balance(s, a))} color={c.hink} />
        <View style={css.row}>
          <T color={c.hink} style={{ flex: 1 }}>
            {rs(sum(s.jars, j => j.value))} more in savings jars
          </T>
        </View>
      </Card>
      <Card i={1}>
        {s.accounts.map((a, i) => {
          const b = balance(s, a),
            card = a.type === 'card';
          return (
            <Item
              key={a.id}
              first={!i}
              icon={card ? 'card' : 'accounts'}
              name={a.name}
              sub={[
                a.id === main ? 'Primary' : '',
                card ? (b < 0 ? `Owed${a.dueDate ? `, due ${short(nextDate(now, a.dueDate))}` : ''}` : 'Nothing owed') : 'Balance',
              ]
                .filter(Boolean)
                .join('. ')}
              onPress={() => setForm(a)}
              end={
                <View style={[css.row, { gap: 8 }]}>
                  <T b>{rs(card ? -b : b)}</T>
                  {card && b < 0 && main !== a.id && (
                    <Chip
                      text="Pay"
                      label={`Pay ${a.name}`}
                      onPress={() => act(`${a.name} bill paid from ${name(main)}`, x => move(x, now, main, a.id, -b))}
                    />
                  )}
                </View>
              }
            />
          );
        })}
        <T size={14} dim style={{ marginTop: 6 }}>
          Quick add uses your primary account. Tap an account to change it.
        </T>
      </Card>
      <Card i={2}>
        <Item
          first
          icon="plus"
          name="Income"
          sub="Salary and other money in"
          end={<Link text="Open" to="/income" />}
          onPress={() => router.push('/income' as never)}
        />
        <Item
          icon="people"
          name="Lent and borrowed"
          sub={`You will get ${rs(get('lent'))}, you owe ${rs(get('borrowed'))}`}
          end={<Link text="Open" to="/owe" />}
          onPress={() => router.push('/owe' as never)}
        />
      </Card>
      {s.accounts.length > 1 && (
        <Card i={3} title="Move or pay">
          <T size={14} dim>
            Paying a card bill or taking out cash is never counted as spending.
          </T>
          <Two>
            <Select label="From" value={f} items={list} onChange={setFrom} />
            <Select label="To" value={t} items={list} onChange={setTo} />
          </Two>
          <Field box={{ marginTop: 8 }} money placeholder="₹" accessibilityLabel="Amount to move" value={amt} onChangeText={setAmt} />
          <Btn style={{ marginTop: 12 }} text="Move" onPress={go} />
        </Card>
      )}
      {form && <AccountForm key={form === 'new' ? 'new' : form.id} a={form === 'new' ? null : form} onClose={() => setForm(null)} />}
    </Page>
  );
}
function AccountForm({ a, onClose }: { a: Account | null; onClose: () => void }) {
  const { s, c } = useApp(),
    [name, setName] = useState(a?.name ?? ''),
    [type, setType] = useState<Account['type']>(a?.type ?? 'bank'),
    bal = a ? balance(s, a) : 0,
    card = type === 'card',
    [amt, setAmt] = useState(a ? String(Math.round(card ? -bal : bal)) : ''),
    [due, setDue] = useState(a?.dueDate ? String(a.dueDate) : ''),
    [first, setFirst] = useState(a ? primary(s) === a.id : false);
  // Setting a balance changes the opening amount, so everything recorded since stays as it is.
  const save = () => {
    const n = amt.trim() ? num(amt) : 0,
      d = Math.round(num(due));
    if (!Number.isFinite(n) || !name.trim()) return;
    const opening = a ? a.opening + (card ? n - Math.round(-bal) : n - Math.round(bal)) : n;
    onClose();
    act(`${name.trim()} saved`, x =>
      saveAccount(
        x,
        { ...(a ? { id: a.id } : {}), name: name.trim(), type, opening, ...(card && d >= 1 && d <= 31 ? { dueDate: d } : {}) },
        first,
      ),
    );
  };
  return (
    <Sheet open onClose={onClose} title={a ? 'Edit account' : 'Add an account'}>
      <T size={14} dim style={{ marginBottom: 10 }}>
        A name is enough. Never enter a card or account number.
      </T>
      <Field label="Name" value={name} onChangeText={setName} />
      <Two>
        {a ? null : (
          <Select
            label="Type"
            value={type}
            items={[
              ['bank', 'Bank or cash'],
              ['card', 'Credit card'],
            ]}
            onChange={setType}
          />
        )}
        <Field label={card ? 'Owed now' : 'Balance now'} money placeholder="₹0" value={amt} onChangeText={setAmt} />
        {card && <Field label="Bill due date" keyboardType="number-pad" placeholder="1 to 31" value={due} onChangeText={setDue} />}
      </Two>
      <View style={{ marginTop: 6 }}>
        <Check on={first} onPress={() => setFirst(!first)} text="Primary account for quick add" />
      </View>
      <Btn style={{ marginTop: 10 }} disabled={!name.trim()} text="Save" onPress={save} />
      {a && canDropAccount(s, a.id) && (
        <Tap
          style={{ alignItems: 'center', marginTop: 4 }}
          onPress={() => {
            onClose();
            act(`${a.name} deleted`, x => dropAccount(x, a.id));
          }}
        >
          <T color={c.link}>Delete account</T>
        </Tap>
      )}
    </Sheet>
  );
}

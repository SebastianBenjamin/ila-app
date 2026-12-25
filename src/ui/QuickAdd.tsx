// The same quick add in two places: on Today, and in the small window that a widget opens over the home screen.
import React, { useContext, useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { addIncome, addLoan, addSpend } from '../core/actions';
import { budgetOf, habits, primary, rs, spentOn } from '../core/calc';
import { Day, short } from '../core/dates';
import { Category, INCOME_KINDS } from '../core/model';
import { Mode, parse } from '../core/quick';
import { act } from '../store';
import { Btn, Check, Chip, css, DateField, Field, Seg, Select, T, Two } from './kit';
import { KindSheet } from './KindSheet';
import { RevealCtx } from './motion';
import { useApp } from './use';
const NEW = '+';
const HINT: Record<Mode, [string, string]> = {
  spent: ['Type chai 20', 'Or tap one you buy often'],
  received: ['Type refund 500', 'Regular income is set up under Accounts, Income.'],
  lent: ['Type arun 500', 'Who, then how much. It is not counted as spending.'],
  borrowed: ['Type meera 200', 'Who, then how much. It is not counted as income.'],
};
export function QuickAdd({ focus, onDone, small }: { focus?: string; onDone?: () => void; small?: boolean }) {
  const { s, now, v } = useApp(),
    [text, setText] = useState(''),
    [mode, setMode] = useState<Mode>('spent'),
    [cat, setCat] = useState<Category | ''>(''),
    [kind, setKind] = useState(''),
    [acc, setAcc] = useState(''),
    [due, setDue] = useState<Day | null>(null),
    [un, setUn] = useState(false),
    [fresh, setFresh] = useState(false),
    input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const box = useRef<React.ComponentRef<typeof View>>(null),
    reveal = useContext(RevealCtx);
  useEffect(() => {
    if (!focus) return;
    const f = setTimeout(() => input.current?.focus(), small ? 120 : 400);
    return () => clearTimeout(f);
  }, [focus]);
  const p = parse(s, text, now, mode),
    m = p?.mode ?? mode,
    loan = m === 'lent' || m === 'borrowed',
    category = cat || p?.category || '',
    k = kind || p?.kind || 'Other';
  const accounts = s.accounts.filter(a => m === 'spent' || m === 'lent' || a.type !== 'card'),
    want = acc || p?.account || primary(s),
    account = accounts.some(a => a.id === want) ? want : (accounts[0]?.id ?? ''),
    left = v.rest;
  const clear = () => {
    setText('');
    setCat('');
    setKind('');
    setAcc('');
    setDue(null);
    setUn(false);
    setMode('spent');
  };
  const done = (t: string, f: Parameters<typeof act>[1]) => {
    act(t, f);
    clear();
    onDone?.();
  };
  const hint = !p
    ? text
      ? 'Add the amount too, like petrol 200.'
      : HINT[m][1]
    : !p.name
      ? loan
        ? 'Now type the person’s name.'
        : 'Now type what it was for.'
      : m === 'received'
        ? `${rs(p.amount)} received: ${p.name}. Adds to your spare money.`
        : loan
          ? `${rs(p.amount)} ${m === 'lent' ? 'lent to' : 'borrowed from'} ${p.name}.`
          : !category
            ? `“${p.name}” is new. Choose its type once and it will be remembered.`
            : un
              ? `${rs(p.amount)} from unplanned money, ${rs(Math.max(0, s.cushion - v.unplanned - p.amount))} will be left there.`
              : small
                ? `${rs(p.amount)} from ${category}. ${left - p.amount < 0 ? `${rs(p.amount - left)} over today` : `${rs(left - p.amount)} left today`} after this.`
                : `${rs(p.amount)} from ${category}${p.day < now ? `, ${short(p.day)}` : ''}.${budgetOf(s, v, category) ? ` ${rs(Math.abs(budgetOf(s, v, category) - spentOn(v, category) - p.amount))} ${budgetOf(s, v, category) - spentOn(v, category) - p.amount < 0 ? 'over its part' : 'will be left there'}.` : ''}`;
  const add = () => {
    if (!p || !p.name || (m === 'spent' && !category)) return input.current?.focus();
    if (m === 'received')
      return done(`${rs(p.amount)} received: ${p.name}`, x =>
        addIncome(x, { day: p.day, name: p.name, amount: p.amount, account, kind: k }),
      );
    if (m === 'lent' || m === 'borrowed')
      return done(`${rs(p.amount)} ${m === 'lent' ? 'lent to' : 'borrowed from'} ${p.name}`, x =>
        addLoan(x, { kind: m, who: p.name, amount: p.amount, back: 0, day: p.day, due, note: '' }, account),
      );
    done(`${p.name} ${rs(p.amount)} added`, x =>
      addSpend(x, {
        day: p.day,
        name: p.name,
        amount: p.amount,
        category: category as Category,
        account,
        ...(un ? { as: 'unplanned' as const } : {}),
      }),
    );
  };
  return (
    <View ref={box} collapsable={false}>
      <Seg<Mode>
        value={m}
        onChange={setMode}
        items={[
          ['spent', 'Spent'],
          ['received', 'Received'],
          ['lent', 'Lent'],
          ['borrowed', 'Borrowed'],
        ]}
      />
      <View style={[css.row, { gap: 8, marginTop: 10 }]}>
        <Field
          ref={input}
          box={{ flex: 1 }}
          value={text}
          onChangeText={setText}
          placeholder={HINT[m][0]}
          accessibilityLabel="Name and amount"
          autoCorrect={false}
          onFocus={() => setTimeout(() => reveal?.(box.current), 350)}
          returnKeyType="done"
          onSubmitEditing={add}
          submitBehavior="submit"
        />
        <Btn text="Add" onPress={add} />
      </View>
      <Two>
        {loan ? (
          <DateField label="Due back" value={due} onChange={setDue} optional min={now} />
        ) : m === 'received' ? (
          <Select label="Kind" value={k} items={INCOME_KINDS.map(x => [x, x])} onChange={setKind} />
        ) : (
          <Select<Category>
            label="Expense type"
            value={category}
            placeholder={p?.name ? 'Choose one' : 'Automatic'}
            items={[...s.kinds.map(x => [x.name, x.name] as [string, string]), [NEW, 'New category']]}
            // The list closes first: Android shows one sheet at a time.
            onChange={x => (x === NEW ? setTimeout(() => setFresh(true), 350) : setCat(x))}
          />
        )}
        <Select
          label={m === 'spent' || m === 'lent' ? 'Paid from' : 'Save to'}
          value={account}
          items={accounts.map(a => [a.id, a.name])}
          onChange={setAcc}
        />
      </Two>
      {m === 'spent' && !!p?.name && s.cushion > 0 && <Check on={un} onPress={() => setUn(!un)} text="Unplanned expense" />}
      <T size={14} dim style={{ marginTop: 10, minHeight: 20 }} accessibilityLiveRegion="polite">
        {hint}
      </T>
      {m === 'spent' && !text && (
        <View style={[css.wrap, { marginTop: 8 }]}>
          {habits(s, now, 3).map(h => (
            <Chip
              key={h.name}
              text={`${h.name} ${rs(h.amount)}`}
              onPress={() => done(`${h.name} ${rs(h.amount)} added`, x => addSpend(x, { day: now, ...h, account }))}
            />
          ))}
        </View>
      )}
      {fresh && <KindSheet onClose={() => setFresh(false)} onSaved={setCat} />}
    </View>
  );
}

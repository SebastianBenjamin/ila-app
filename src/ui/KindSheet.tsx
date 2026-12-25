// Adds or changes a spending category: its name, picture and weight. The other weights follow, so all of them stay at 100%.
import React, { useState } from 'react';
import { View } from 'react-native';
import { rs } from '../core/calc';
import { addKind, changeKind, dropKind, freeName, kindOf, usual, weigh } from '../core/kinds';
import { KIND_ICONS, Kind } from '../core/model';
import { act } from '../store';
import { Btn, Check, css, Field, Icon, num, Select, Sheet, Step, T, Tap } from './kit';
import { useApp } from './use';
export function KindSheet({
  name: was,
  start = '',
  onClose,
  onSaved,
}: {
  name?: string;
  start?: string;
  onClose: () => void;
  onSaved?: (name: string) => void;
}) {
  const { s, v, c, t } = useApp(),
    old = was ? kindOf(s, was) : undefined,
    [k, set] = useState<Kind>(old ?? { name: start, ...usual(start) }),
    [own, setOwn] = useState(!!old),
    [budget, setBudget] = useState(String((was && s.budgets[was]) || '')),
    [into, setInto] = useState(s.kinds.find(x => x.name !== was)?.name ?? ''),
    [drop, setDrop] = useState(false),
    name = k.name.trim(),
    ok = freeName(s, name, was),
    b = budget.trim() ? num(budget) : 0,
    n = was ? s.spends.filter(e => e.category === was).length : 0;
  const after = weigh(old ? s.kinds.map(x => (x === old ? { ...k, name: '\n' } : x)) : [...s.kinds, { ...k, name: '\n' }], '\n', k.weight),
    others = after.filter(x => x.name !== '\n'),
    mine = after.find(x => x.name === '\n')!.weight,
    // The name picks a fitting picture and weight until the person chooses their own.
    type = (x: string) => set({ ...k, name: x, ...(own ? {} : usual(x)) }),
    pick = (x: Partial<Kind>) => {
      setOwn(true);
      set({ ...k, ...x });
    };
  return (
    <Sheet open onClose={onClose} title={old ? old.name : 'New category'}>
      <Field label="Name" value={k.name} placeholder="Health, Pets, Church" onChangeText={type} maxLength={18} autoFocus={!old} />
      {!!name && !ok && (
        <T size={14} dim style={{ marginTop: 4 }}>
          There is already a category with this name.
        </T>
      )}
      <View style={[css.wrap, { marginTop: 12, gap: 6 }]}>
        {KIND_ICONS.map(i => (
          <Tap
            key={i}
            label={`Picture ${i}`}
            on={i === k.icon}
            onPress={() => pick({ icon: i })}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: t.look.rs,
              backgroundColor: i === k.icon ? c.acc : c.hi,
            }}
          >
            <Icon name={i} color={i === k.icon ? c.on : c.ink} />
          </Tap>
        ))}
      </View>
      {v.own ? (
        <>
          <Field box={{ marginTop: 12 }} label="Budget each month" money placeholder="₹0" value={budget} onChangeText={setBudget} />
          <Check on={k.every} onPress={() => pick({ every: !k.every })} text="Counts against the daily amount" />
        </>
      ) : (
        <>
          <View style={[css.row, { marginTop: 14, gap: 8 }]}>
            <View style={{ flex: 1 }}>
              <T>Weight</T>
              <T size={14} dim>
                {rs((Math.max(0, v.pool) * mine) / 100)} of {rs(Math.max(0, v.pool))}
              </T>
            </View>
            <Step icon="minus" label="Less weight" onPress={() => pick({ weight: Math.max(0, mine - 5) })} />
            <T b style={{ minWidth: 54, textAlign: 'center' }}>
              {mine}%
            </T>
            <Step icon="plus" label="More weight" onPress={() => pick({ weight: Math.min(100, mine + 5) })} />
          </View>
          <T size={14} dim style={{ marginTop: 6 }}>
            The others adjust: {others.map(x => `${x.name} ${x.weight}%`).join(', ')}.
          </T>
        </>
      )}
      <Btn
        style={{ marginTop: 14 }}
        disabled={!ok || !(b >= 0)}
        text={old ? 'Save' : 'Add category'}
        onPress={() => {
          const x = { ...k, weight: mine };
          act(old ? `${name} saved` : `${name} added, at ${mine}%`, q => {
            const z = old ? changeKind(q, old.name, x) : addKind(q, x);
            return v.own ? { ...z, budgets: { ...z.budgets, [name]: b } } : z;
          });
          onClose();
          onSaved?.(name);
        }}
      />
      {old && s.kinds.length > 1 && !drop && (
        <Tap onPress={() => setDrop(true)} style={{ alignItems: 'center', marginTop: 4 }}>
          <T color={c.link}>Remove this category</T>
        </Tap>
      )}
      {old && drop && (
        <View style={{ marginTop: 14 }}>
          <Select
            label={n ? `Move its ${n} spend${n === 1 ? '' : 's'} to` : 'New spending like this goes to'}
            value={into}
            items={s.kinds.filter(x => x.name !== old.name).map(x => [x.name, x.name])}
            onChange={setInto}
          />
          <Btn
            style={{ marginTop: 8 }}
            text={`Remove ${old.name}`}
            onPress={() => {
              act(`${old.name} removed`, q => dropKind(q, old.name, into));
              onClose();
            }}
          />
        </View>
      )}
    </Sheet>
  );
}

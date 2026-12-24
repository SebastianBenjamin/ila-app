import React from 'react';
import { dates } from '../core/calc';
import { Day, short } from '../core/dates';
import type { Repeat } from '../core/model';
import { Chip, css, DateField, Field, num, Select, T, Two } from './kit';
import { View } from 'react-native';
export type Draft = { day: Day; repeat: Repeat['repeat']; every: string };
export const draftOf = (x: Repeat | null, day: Day): Draft => ({
  day: x?.day ?? day,
  repeat: x?.repeat ?? 'month',
  every: String(x?.every ?? 28),
});
export const repeatOf = (d: Draft): Repeat | null => {
  const n = Math.round(num(d.every));
  return d.repeat === 'days' ? (n >= 1 && n <= 730 ? { day: d.day, repeat: 'days', every: n } : null) : { day: d.day, repeat: d.repeat };
};
export function RepeatFields({ d, set, label }: { d: Draft; set: (d: Draft) => void; label: string }) {
  const r = repeatOf(d),
    next = r
      ? dates(r, d.day, d.day + 2300)
          .slice(0, 3)
          .map(short)
      : [];
  return (
    <>
      <Two>
        <DateField label={label} value={d.day} onChange={day => day !== null && set({ ...d, day })} />
        <Select
          label="Repeats"
          value={d.repeat}
          items={[
            ['month', 'Monthly'],
            ['days', 'Every few days'],
            ['once', 'Does not repeat'],
          ]}
          onChange={repeat => set({ ...d, repeat })}
        />
      </Two>
      {d.repeat === 'days' && (
        <View style={[css.wrap, { marginTop: 8, alignItems: 'flex-end' }]}>
          <Field
            label="Every how many days"
            keyboardType="number-pad"
            box={{ width: 150 }}
            value={d.every}
            onChangeText={every => set({ ...d, every })}
          />
          {['7', '28', '84', '90'].map(n => (
            <Chip key={n} text={n} on={d.every === n} onPress={() => set({ ...d, every: n })} />
          ))}
        </View>
      )}
      <T size={14} dim style={{ marginTop: 10 }}>
        {!r ? 'Use 1 to 730 days.' : d.repeat === 'once' ? `Only on ${next[0]}.` : `Dates: ${next.join(', ')} and so on.`}
      </T>
    </>
  );
}

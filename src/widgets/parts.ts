// What all widgets share: colours, buttons and text that fits its room.
import { habits, rs, View } from '../core/calc';
import { CATEGORIES, State } from '../core/model';
import { iconSvg, IconName } from '../theme/icon-svg';
import { mix, Theme } from '../theme/theme';
import { Node, row, Tap, text } from './node';

export type C = { s: State; v: View; t: Theme; w: number; h: number };
// `look` names the design a widget belongs to: it always wears that design's font and colours. The others follow the app.
// `cells` is the starting size and `least` the smallest one, both in home screen cells. `size` is the starting size in dp.
export type Design = {
  id: string;
  name: string;
  about: string;
  look?: string;
  cells: [number, number];
  least: [number, number];
  size: [number, number];
  draw: (c: C) => Node;
};
export const ADD: Tap = { do: 'open', path: 'add' },
  HOME: Tap = { do: 'open', path: '' };
export const icon = (c: C, name: IconName, size: number, color: string): Node => ({
  k: 'svg',
  w: size,
  h: size,
  svg: iconSvg(name, color, c.t.look.icons),
});
export const plus = (c: C, size: number, bg = c.t.v.acc, on = c.t.v.on): Node =>
  row(
    { w: size, h: size, r: Math.min(size / 2, c.t.look.rs * 1.2), bg, align: 'center', justify: 'center' },
    [icon(c, 'plus', Math.round(size * 0.5), on)],
    ADD,
    'Add spending',
  );
export const word = (v: View) => (v.rest < 0 ? 'over today' : 'left today'),
  big = (v: View) => rs(Math.abs(v.rest));
export const round = (c: C, r = 24) => Math.min(28, Math.max(c.t.look.r, c.t.look.id === 'poster' ? 0 : r));
// After a tap the widget says what it did, with a way back.
export const last = (c: C) => {
  const e = c.v.today.find(x => x.id === c.s.widget.last);
  return e ?? null;
};
export const status = (c: C, color: string, link: string, plain: string, size = 13, room = 999): Node => {
  const e = last(c);
  if (!e) return text(plain, size, color);
  const k = Math.floor(room / (size * 0.62));
  // In a narrow widget the way back matters more than the words.
  return k < 34
    ? text(`Undo ${cut(e.name, Math.max(4, Math.min(12, k - 6)))}`, size, link, { bold: true, tap: { do: 'undo', id: e.id }, s: { py: 4 } })
    : row({ gap: 8, align: 'center' }, [
        text(`${cut(e.name, 14)} ${rs(e.amount)} added`, size, color),
        text('Undo', size, link, { bold: true, tap: { do: 'undo', id: e.id }, s: { py: 4, px: 4 } }),
      ]);
};
export const cut = (n: string, k = 9) => (n.length > k ? n.slice(0, k - 1).trim() + '…' : n);
export const spend = (h: { name: string; amount: number; category: (typeof CATEGORIES)[number] }): Tap => ({ do: 'add', ...h });

// The largest size at which a number still fits its room. Digits are about 0.62 of the size wide, a little more in the heavy fonts.
export const fit = (t: string, w: number, most: number, least = 12) => Math.max(least, Math.min(most, Math.floor(w / (t.length * 0.64))));
// How much height a line of text takes. Baloo 2 has tall lines.
export const line = (c: C, size: number) => Math.ceil(size * (c.t.look.id === 'chai' ? 1.62 : 1.32));
// The things bought most, each one tap away.
export const chips = (c: C, w: number, h: number, bg = mix(c.t.v.hero, c.t.v.hink, 0.13), ink = c.t.v.hink): Node =>
  row(
    { w: 'fill', h, gap: 8 },
    habits(c.s, c.v.now, Math.max(1, Math.min(4, Math.floor(w / 92)))).map(i =>
      row(
        { flex: 1, h: 'fill', r: Math.min(h / 2, c.t.look.pill), bg, align: 'center', justify: 'center' },
        [text(`${cut(i.name)} ${i.amount}`, 13, ink, { bold: true })],
        spend(i),
        `Add ${i.name} ${i.amount}`,
      ),
    ),
  );

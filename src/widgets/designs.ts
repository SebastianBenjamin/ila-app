// The home screen widgets. Each design gets the day's numbers, the chosen theme and its size in dp, and must work at any size from `least` up.
import { calc, habits, rs, total } from '../core/calc';
import { Day, range, WEEK, weekday } from '../core/dates';
import { iconOf } from '../core/kinds';
import { State } from '../core/model';
import { Theme, themeOf } from '../theme/theme';
import { LOOK_WIDGETS } from './looks';
import { col, Node, row, svg, Tap, text } from './node';
import { ADD, big, C, chips, cut, Design, fit, HOME, icon, last, plus, round, spend, status, word } from './parts';
export type { Design } from './parts';

// ---------- Quick add: type anything, or tap what you buy most
// Android widgets cannot hold a text box. The field opens the small quick add window over the home screen, with the keyboard up.
const field = (c: C, h: number): Node =>
  row(
    { flex: 1, h, r: c.t.look.rs, bg: c.t.v.field, border: c.t.v.line, px: c.w < 190 ? 9 : 14, align: 'center' },
    [text(c.w < 190 ? 'chai 20' : 'Type chai 20', c.w < 190 ? 13 : 15, c.t.v.dim)],
    ADD,
    'Type a spend',
  );
const quick: Design = {
  id: 'QuickAdd',
  name: 'Quick add',
  about: 'Type a name and amount, or tap one you buy often',
  cells: [4, 2],
  least: [2, 1],
  size: [330, 172],
  draw: c => {
    // One row of cells is up to 130 dp high on some phones, too low for the typing row.
    if (c.h < 134) return strip.draw(c);
    const {
        v,
        w,
        h,
        t: { v: x, look },
      } = c,
      narrow = w < 230,
      F = Math.max(38, Math.min(52, h * 0.27)),
      room = h - 28 - 38 - F - (narrow ? 18 : 0) - (last(c) ? 8 : 0),
      lines = room < 38 ? 0 : Math.min(4, Math.floor((room + 2) / (narrow ? 54 : 62)) || 1),
      most = Math.max(1, Math.min(4, Math.floor((w - 20) / 98))),
      all = habits(c.s, v.now, lines * most),
      // Two rows of two rather than three and one.
      each = all.length === 4 && most === 3 ? 2 : most,
      items = all.slice(0, all.length > each ? all.length - (all.length % each) : each),
      n = big(v),
      e = last(c);
    return col({ w: 'fill', h: 'fill', bg: x.card, r: round(c), p: 14, gap: 10 }, [
      narrow
        ? col(
            { w: 'fill' },
            [text(n, fit(n, w - 28, 26), v.rest < 0 ? x.link : x.ink, { bold: true }), status(c, x.dim, x.link, word(v), 12, w - 28)],
            HOME,
          )
        : row({ w: 'fill', align: 'center', gap: 8 }, [
            row(
              { flex: 1, align: 'center', gap: 8 },
              [text(n, 28, v.rest < 0 ? x.link : x.ink, { bold: true }), text(word(v), 13, x.dim)],
              HOME,
            ),
            e ? status(c, x.dim, x.link, '', 12, w < 300 ? 90 : w - 170) : w >= 280 && text(`of ${rs(v.limit)}`, 13, x.dim),
          ]),
      row({ w: 'fill', gap: 8, align: 'center' }, [field(c, F), plus(c, F)]),
      ...range(0, Math.ceil(items.length / each) - 1).map(q =>
        row(
          { w: 'fill', flex: 1, gap: 8 },
          items
            .slice(q * each, q * each + each)
            .map(i =>
              row(
                { flex: 1, h: 'fill', bg: x.hi, r: look.rs, align: 'center', justify: 'center' },
                [text(`${cut(i.name)} ${rs(i.amount)}`, 14, x.ink, { bold: true })],
                spend(i),
                `Add ${i.name} ${i.amount}`,
              ),
            ),
        ),
      ),
    ]);
  },
};

// ---------- Two taps: pick a type, then an amount, without opening the app
const taps: Design = {
  id: 'TwoTaps',
  name: 'Two taps',
  about: 'Pick a type, then an amount. The app stays closed',
  cells: [4, 3],
  least: [3, 2],
  size: [330, 240],
  draw: c => {
    const {
        v,
        s,
        w,
        h,
        t: { v: x, look },
      } = c,
      // Five fit side by side: the ones with the most weight, in their usual order.
      kinds = [...s.kinds]
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 5)
        .map(k => k.name),
      five = s.kinds.map(k => k.name).filter(k => kinds.includes(k)),
      on = s.widget.category && five.includes(s.widget.category) ? s.widget.category : five[0],
      head = h >= 176,
      wide = w >= 250,
      K = h < 150 ? 40 : 52,
      room = h - 28 - (head ? 54 : 0) - K - 8,
      rows = Math.max(1, Math.min(4, Math.floor((room + 6) / 44))),
      each = wide ? 4 : 3,
      list = [10, 20, 50, 100, 150, 200, 300, 500, 30, 40, 80, 120, 250, 400, 750, 1000];
    const sums = rows === 1 ? (wide ? [20, 50, 100, 200] : [20, 50, 100]) : list.slice(0, rows * each).sort((a, b) => a - b);
    return col({ w: 'fill', h: 'fill', bg: x.card, r: round(c), p: 14, gap: 8 }, [
      head &&
        row({ w: 'fill', align: 'center', gap: 8 }, [
          col(
            { flex: 1 },
            [
              text(wide ? `${big(v)} ${word(v)}` : big(v), 19, x.ink, { bold: true }),
              status(c, x.dim, x.link, wide ? `${rs(v.used)} spent so far` : word(v), wide ? 13 : 12, w - 110),
            ],
            HOME,
          ),
          row(
            { h: 44, r: look.rs, border: x.line, px: 12, align: 'center' },
            [text('Other', 14, x.ink, { bold: true })],
            ADD,
            'Type another amount',
          ),
        ]),
      row(
        { w: 'fill', gap: wide ? 6 : 4 },
        five.map(k =>
          col(
            { flex: 1, h: K, r: look.rs, bg: k === on ? x.acc : x.hi, align: 'center', justify: 'center' },
            [
              icon(c, iconOf(s, k), 20, k === on ? x.on : x.ink),
              wide && K > 44 && text(cut(k, 10), w < 320 ? 10 : 11, k === on ? x.on : x.ink),
            ],
            { do: 'pick', category: k },
            k,
          ),
        ),
      ),
      ...range(0, Math.ceil(sums.length / each) - 1).map(q =>
        row(
          { w: 'fill', flex: 1, gap: 6 },
          sums
            .slice(q * each, q * each + each)
            .map(a =>
              row(
                { flex: 1, h: 'fill', r: look.rs, border: x.line, align: 'center', justify: 'center' },
                [text(rs(a), wide ? 16 : 14, x.ink, { bold: true })],
                { do: 'add', name: on, amount: a, category: on },
                `Add ${a} to ${on}`,
              ),
            ),
        ),
      ),
    ]);
  },
};

// ---------- Week: seven days against the daily amount
const week: Design = {
  id: 'Week',
  name: 'Seven days',
  about: 'Each day’s spending against its amount',
  cells: [4, 2],
  least: [2, 1],
  size: [330, 156],
  draw: c => {
    const {
        v,
        s,
        w,
        h,
        t: { v: x },
      } = c,
      flat = h < 100 || (h < 134 && w < 230),
      side = w >= 230 && !flat && h < 230,
      n = rs(v.used),
      left = v.rest < 0 ? `${big(v)} over` : `${big(v)} left`,
      L = flat ? Math.round(Math.min(110, w * 0.4)) : 106,
      W = Math.max(14, Math.round(side || flat ? w - 28 - L - 12 : w - 28)),
      names = !flat || h >= 84,
      top0 = flat ? 16 : 28,
      H = Math.max(18, Math.round(h - top0 - (names ? 20 : 0) - (side || flat ? 0 : 66))),
      days = Array.from({ length: 7 }, (_, i) => v.now - 6 + i);
    const paid = days.map(d => total(s.spends.filter(e => e.day === d))),
      lim = days.map(d => v.limitOn(d)),
      top = Math.max(1, ...lim, Math.min(Math.max(...paid), Math.max(...lim, 1) * 3)) * 1.05,
      step = W / 7,
      bw = Math.max(4, Math.min(34, step * 0.62));
    const y = (a: number) => H - Math.min(1, a / top) * H,
      m = (i: number) => step * i + (step - bw) / 2;
    const body = days
      .map(
        (d, i) =>
          `<rect x="${m(i)}" y="${Math.min(H - 3, y(paid[i]))}" width="${bw}" height="${Math.max(3, H - y(paid[i]))}" rx="${Math.min(5, bw / 4)}" fill="${d === v.now ? x.now : x.bar}"/><path d="M${m(i) - 2} ${y(lim[i])}H${m(i) + bw + 2}" stroke="${x.hink}" stroke-width="${flat ? 1.5 : 2}"/>`,
      )
      .join('');
    const chart = col(
      { ...(side || flat ? { flex: 1, h: 'fill' as const } : { w: 'fill' as const, flex: 1 }), justify: 'end', gap: names ? 2 : 0 },
      [
        svg(W, H, body),
        names &&
          row(
            { w: 'fill' },
            days.map(d => text(WEEK[weekday(d)][0], flat ? 10 : 12, x.hink, { bold: d === v.now, align: 'center', s: { flex: 1 } })),
          ),
      ],
      { do: 'open', path: 'reports' },
      'Open reports',
    );
    if (flat)
      return row({ w: 'fill', h: 'fill', bg: x.hero, r: Math.min(round(c), h / 2), px: 14, py: 8, gap: 12, align: 'center' }, [
        col(
          { w: L },
          [text(n, fit(n, L, 22), x.hink, { bold: true }), h >= 54 && text(w < 230 ? 'spent' : 'spent today', 12, x.hink)],
          ADD,
          'Add spending',
        ),
        chart,
      ]);
    if (side)
      return row({ w: 'fill', h: 'fill', bg: x.hero, r: round(c), p: 14, gap: 12 }, [
        col({ w: L, h: 'fill', justify: 'between' }, [
          col(
            {},
            [h >= 130 && text('Spent today', 13, x.hink), text(n, fit(n, L, 28), x.hink, { bold: true }), text(left, 13, x.hink)],
            HOME,
          ),
          row(
            { h: Math.min(40, h * 0.27), w: 96, r: c.t.look.rs, bg: x.hink, align: 'center', justify: 'center', gap: 4 },
            [icon(c, 'plus', 18, x.hero), text('Add', 15, x.hero, { bold: true })],
            ADD,
            'Add spending',
          ),
        ]),
        chart,
      ]);
    return col({ w: 'fill', h: 'fill', bg: x.hero, r: round(c), p: 14, gap: 10 }, [
      row({ w: 'fill', align: 'center' }, [
        col(
          { flex: 1 },
          [text(n, fit(n, w - 88, 26), x.hink, { bold: true }), text(w < 200 ? 'spent today' : `spent today, ${left}`, 12, x.hink)],
          HOME,
        ),
        plus(c, 42, x.hink, x.hero),
      ]),
      chart,
    ]);
  },
};

// ---------- Today: what was bought, with undo
const list: Design = {
  id: 'TodayList',
  name: 'Today’s list',
  about: 'What you bought today, and the total',
  cells: [4, 3],
  least: [2, 1],
  size: [330, 240],
  draw: c => {
    const {
        v,
        w,
        h,
        t: { v: x },
      } = c,
      wide = w >= 230,
      only = h < 110,
      spent = rs(total(v.today)),
      all = [...v.today].reverse(),
      room = Math.max(0, Math.floor((h - 72) / 36)),
      n = all.length > room ? Math.max(1, Math.floor((h - 90) / 36)) : room,
      l = all.slice(0, n);
    const head = row(
      {
        w: 'fill',
        ...(only ? { h: 'fill' as const } : { h: 62 }),
        bg: x.hero,
        px: wide ? 16 : 12,
        align: 'center',
        r: Math.min(round(c), h / 2),
      },
      [
        col(
          { flex: 1 },
          [
            text(wide ? `${spent} spent` : spent, fit(spent, w - 90, 22), x.hink, { bold: true }),
            h >= 54 && text(wide ? `${big(v)} ${word(v)}` : 'spent today', wide ? 13 : 12, x.hink),
          ],
          HOME,
        ),
        plus(c, Math.min(44, h - 14), x.hink, x.hero),
      ],
    );
    if (only) return head;
    return col({ w: 'fill', h: 'fill', bg: x.card, r: round(c), pb: 8 }, [
      head,
      ...(l.length
        ? l.map(e =>
            row(
              { w: 'fill', h: 36, px: wide ? 16 : 12, align: 'center', gap: wide ? 10 : 6 },
              [
                wide && icon(c, iconOf(c.s, e.category), 20, x.dim),
                text(e.name, 15, x.ink, { s: { flex: 1 } }),
                e.id === c.s.widget.last && text('Undo', 13, x.link, { bold: true, tap: { do: 'undo', id: e.id }, s: { px: 6, py: 8 } }),
                (wide || e.id !== c.s.widget.last) && text(rs(e.amount), 15, x.ink, { bold: true }),
              ],
              { do: 'open', path: 'spending' },
            ),
          )
        : [
            col(
              { w: 'fill', flex: 1, align: 'center', justify: 'center' },
              [text(wide ? 'Nothing bought yet today' : 'Nothing yet', 14, x.dim)],
              ADD,
            ),
          ]),
      // A tall widget has room left for quick taps.
      all.length > 0 &&
        room - l.length >= 3 &&
        col({ w: 'fill', flex: 1, justify: 'end', px: 12, pb: 4 }, [chips(c, w - 24, 40, x.hi, x.ink)]),
      all.length > n && text(`${all.length - n} more in the app`, 12, x.dim, { s: { px: wide ? 16 : 12 } }),
    ]);
  },
};

// ---------- Strip: a thin bar for the top or bottom of a screen
const strip: Design = {
  id: 'Strip',
  name: 'Strip',
  about: 'One thin row with two quick taps',
  cells: [4, 1],
  least: [2, 1],
  size: [330, 72],
  draw: c => {
    if (c.h >= 134) return quick.draw(c);
    const {
        v,
        w,
        h,
        t: { v: x, look },
      } = c,
      k = w < 230 ? 0 : w < 300 ? 1 : w < 420 ? 2 : 3,
      items = habits(c.s, v.now, k),
      e = last(c),
      B = Math.min(48, h - 14),
      n = big(v),
      chip = (t: string, tap: Tap, label?: string) =>
        row({ h: B - 2, px: 12, r: look.pill, bg: x.hi, align: 'center' }, [text(t, 14, x.ink, { bold: true })], tap, label);
    return row(
      { w: 'fill', h: 'fill', bg: x.card, r: Math.min(h / 2, look.id === 'poster' ? 0 : 36), pl: 18, pr: 10, align: 'center', gap: 8 },
      [
        col(
          { flex: 1 },
          [
            text(n, k ? 21 : fit(n, w - 92, 24), x.ink, { bold: true }),
            h >= 54 && (e && w < 230 ? status(c, x.dim, x.link, '', 12, w - 92) : text(e ? 'Added' : word(v), 12, x.dim)),
          ],
          HOME,
        ),
        e && w >= 230 && chip('Undo', { do: 'undo', id: e.id }),
        ...items.slice(0, e ? Math.max(0, k - 1) : k).map(i => chip(`${cut(i.name)} ${i.amount}`, spend(i), `Add ${i.name} ${i.amount}`)),
        plus(c, B),
      ],
    );
  },
};

export const TOOLS: Design[] = [quick, taps, week, list, strip];
export const DESIGNS: Design[] = [...TOOLS, ...LOOK_WIDGETS];
// The theme a widget wears: its own design, or the one the app uses now.
export const themeFor = (id: string, s: State): Theme => themeOf(s.design, DESIGNS.find(x => x.id === id)?.look);
export const drawWidget = (id: string, s: State, now: Day, t: Theme, w: number, h: number): Node => {
  const d = DESIGNS.find(x => x.id === id) ?? quick;
  return d.draw({ s, v: calc(s, now), t, w: Math.max(40, Math.round(w)), h: Math.max(40, Math.round(h)) });
};

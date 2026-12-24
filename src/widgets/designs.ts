// The home screen widgets. Each design gets the day's numbers, the chosen theme and its size in dp.
import { calc, habits, rs, total, View } from '../core/calc';
import { Day, short, utc, WEEK, weekday } from '../core/dates';
import { CATEGORIES, State } from '../core/model';
import { iconSvg, IconName } from '../theme/icon-svg';
import { best, isTree, mix, reads, Theme } from '../theme/theme';
import { col, Node, row, stack, svg, Tap, text } from './node';

type C = { s: State; v: View; t: Theme; w: number; h: number };
export type Design = { id: string; name: string; about: string; cells: [number, number]; size: [number, number]; draw: (c: C) => Node };
const ADD: Tap = { do: 'open', path: 'add' },
  HOME: Tap = { do: 'open', path: '' };
const icon = (c: C, name: IconName, size: number, color: string): Node => ({
  k: 'svg',
  w: size,
  h: size,
  svg: iconSvg(name, color, c.t.look.icons),
});
const plus = (c: C, size: number, bg = c.t.v.acc, on = c.t.v.on): Node =>
  row(
    { w: size, h: size, r: Math.min(size / 2, c.t.look.rs * 1.2), bg, align: 'center', justify: 'center' },
    [icon(c, 'plus', Math.round(size * 0.5), on)],
    ADD,
    'Add spending',
  );
const word = (v: View) => (v.rest < 0 ? 'over today' : 'left today'),
  big = (v: View) => rs(Math.abs(v.rest));
const round = (c: C, r = 24) => Math.min(28, Math.max(c.t.look.r, c.t.look.id === 'poster' ? 0 : r));
// After a tap the widget says what it did, with a way back.
const last = (c: C) => {
  const e = c.v.today.find(x => x.id === c.s.widget.last);
  return e ?? null;
};
const status = (c: C, color: string, link: string, plain: string, size = 13): Node => {
  const e = last(c);
  return e
    ? row({ gap: 8, align: 'center' }, [
        text(`${e.name} ${rs(e.amount)} added`, size, color),
        text('Undo', size, link, { bold: true, tap: { do: 'undo', id: e.id }, s: { py: 4, px: 4 } }),
      ])
    : text(plain, size, color);
};
const cut = (n: string, k = 9) => (n.length > k ? n.slice(0, k - 1).trim() + '…' : n);
const spend = (h: { name: string; amount: number; category: (typeof CATEGORIES)[number] }): Tap => ({ do: 'add', ...h });

// ---------- 1. Quick add: type anything, or tap what you buy most
// Android widgets cannot hold a text box. The field opens the small quick add window over the home screen, with the keyboard up.
const field = (c: C, h: number, bg = c.t.v.field, ink = c.t.v.dim): Node =>
  row(
    { flex: 1, h, r: c.t.look.rs, bg, border: c.t.v.line, px: 14, align: 'center' },
    [text('Type chai 20', 15, ink)],
    ADD,
    'Type a spend',
  );
const quick: Design = {
  id: 'QuickAdd',
  name: 'Quick add',
  about: 'Type a name and amount, or tap one you buy often',
  cells: [4, 2],
  size: [330, 172],
  draw: c => {
    const {
        v,
        t: { v: x, look },
      } = c,
      items = habits(c.s, v.now, c.w < 270 ? 2 : 3);
    return col({ w: 'fill', h: 'fill', bg: x.card, r: round(c), p: 14, gap: 10 }, [
      row({ w: 'fill', align: 'center', gap: 8 }, [
        row(
          { flex: 1, align: 'center', gap: 8 },
          [text(big(v), 28, v.rest < 0 ? x.link : x.ink, { bold: true }), text(word(v), 13, x.dim)],
          HOME,
        ),
        last(c) ? status(c, x.dim, x.link, '', 12) : text(`of ${rs(v.limit)}`, 13, x.dim),
      ]),
      row({ w: 'fill', gap: 8, align: 'center' }, [field(c, 46), plus(c, 46)]),
      row(
        { w: 'fill', flex: 1, gap: 8 },
        items.map(i =>
          row(
            { flex: 1, h: 'fill', bg: x.hi, r: look.rs, align: 'center', justify: 'center' },
            [text(`${cut(i.name)} ${rs(i.amount)}`, 14, x.ink, { bold: true })],
            spend(i),
            `Add ${i.name} ${i.amount}`,
          ),
        ),
      ),
    ]);
  },
};

// ---------- 2. Two taps: pick a type, then an amount, without opening the app
const taps: Design = {
  id: 'TwoTaps',
  name: 'Two taps',
  about: 'Pick a type, then an amount. The app stays closed',
  cells: [4, 3],
  size: [330, 240],
  draw: c => {
    const {
        v,
        s,
        t: { v: x, look },
      } = c,
      on = s.widget.category ?? 'Food',
      sums = [
        [10, 20, 50, 100],
        [150, 200, 300, 500],
      ];
    return col({ w: 'fill', h: 'fill', bg: x.card, r: round(c), p: 14, gap: 8 }, [
      row({ w: 'fill', align: 'center', gap: 8 }, [
        col(
          { flex: 1 },
          [text(`${big(v)} ${word(v)}`, 19, x.ink, { bold: true }), status(c, x.dim, x.link, `${rs(v.used)} spent so far`)],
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
        { w: 'fill', gap: 6 },
        CATEGORIES.map(k =>
          col(
            { flex: 1, h: 52, r: look.rs, bg: k === on ? x.acc : x.hi, align: 'center', justify: 'center' },
            [icon(c, k, 20, k === on ? x.on : x.ink), text(k, c.w < 320 ? 10 : 11, k === on ? x.on : x.ink)],
            { do: 'pick', category: k },
            k,
          ),
        ),
      ),
      ...sums.map(l =>
        row(
          { w: 'fill', flex: 1, gap: 6 },
          l.map(a =>
            row(
              { flex: 1, h: 'fill', r: look.rs, border: x.line, align: 'center', justify: 'center' },
              [text(rs(a), 16, x.ink, { bold: true })],
              { do: 'add', name: on, amount: a, category: on },
              `Add ${a} to ${on}`,
            ),
          ),
        ),
      ),
    ]);
  },
};

// ---------- 3. Week: seven days against the daily amount
const week: Design = {
  id: 'Week',
  name: 'Seven days',
  about: 'Each day’s spending against its amount',
  cells: [4, 2],
  size: [330, 156],
  draw: c => {
    const {
        v,
        s,
        t: { v: x },
      } = c,
      W = Math.max(120, c.w - 28 - 118),
      H = Math.max(50, c.h - 28 - 22),
      days = Array.from({ length: 7 }, (_, i) => v.now - 6 + i);
    const paid = days.map(d => total(s.spends.filter(e => e.day === d))),
      lim = days.map(d => v.limitOn(d)),
      top = Math.max(1, ...lim, Math.min(Math.max(...paid), Math.max(...lim, 1) * 3)) * 1.05,
      step = W / 7,
      bw = Math.min(26, step - 8);
    const y = (n: number) => H - Math.min(1, n / top) * H,
      m = (i: number) => step * i + (step - bw) / 2;
    const body = days
      .map(
        (d, i) =>
          `<rect x="${m(i)}" y="${Math.min(H - 4, y(paid[i]))}" width="${bw}" height="${Math.max(4, H - y(paid[i]))}" rx="5" fill="${d === v.now ? x.now : x.bar}"/><path d="M${m(i) - 3} ${y(lim[i])}H${m(i) + bw + 3}" stroke="${x.hink}" stroke-width="2"/>`,
      )
      .join('');
    return row({ w: 'fill', h: 'fill', bg: x.hero, r: round(c), p: 14, gap: 12 }, [
      col({ w: 106, h: 'fill', justify: 'between' }, [
        col(
          {},
          [
            text('Spent today', 13, x.hink),
            text(rs(v.used), 28, x.hink, { bold: true }),
            text(v.rest < 0 ? `${big(v)} over` : `${big(v)} left`, 13, x.hink),
          ],
          HOME,
        ),
        row(
          { h: 40, w: 96, r: c.t.look.rs, bg: x.hink, align: 'center', justify: 'center', gap: 4 },
          [icon(c, 'plus', 18, x.hero), text('Add', 15, x.hero, { bold: true })],
          ADD,
          'Add spending',
        ),
      ]),
      col(
        { flex: 1, h: 'fill', gap: 4 },
        [
          svg(W, H, body),
          row(
            { w: 'fill' },
            days.map(d => text(WEEK[weekday(d)][0], 12, x.hink, { bold: d === v.now, align: 'center', s: { flex: 1 } })),
          ),
        ],
        { do: 'open', path: 'reports' },
        'Open reports',
      ),
    ]);
  },
};

// ---------- 4. Dial: a bike meter for the day
const dial: Design = {
  id: 'Dial',
  name: 'Dial',
  about: 'The needle climbs as you spend. Tap to add',
  cells: [2, 2],
  size: [156, 156],
  draw: c => {
    const {
        v,
        t: { v: x },
      } = c,
      S = Math.min(c.w, c.h) - 8,
      f = v.limit ? Math.min(1.06, v.used / v.limit) : 1.06,
      P = (a: number, q: number) => {
        const r = ((a - 90) * Math.PI) / 180;
        return `${(80 + q * Math.cos(r)).toFixed(1)} ${(80 + q * Math.sin(r)).toFixed(1)}`;
      };
    const arc = (a: number, b: number, q: number) => `M${P(a, q)}A${q} ${q} 0 ${b - a > 180 ? 1 : 0} 1 ${P(b, q)}`,
      end = -125 + Math.min(1, f) * 250;
    const ticks = Array.from(
      { length: 11 },
      (_, i) =>
        `<path d="M${P(-125 + i * 25, 58)}L${P(-125 + i * 25, i % 5 ? 53 : 48)}" stroke="${x.hink}" stroke-width="2" opacity=".7"/>`,
    ).join('');
    return stack(
      { w: 'fill', h: 'fill', bg: x.hero, r: round(c), align: 'center', justify: 'center' },
      [
        {
          k: 'svg',
          w: S,
          h: S,
          svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="${S}" height="${S}"><path d="${arc(-125, 125, 68)}" fill="none" stroke="${mix(x.hero, x.hink, 0.16)}" stroke-width="12" stroke-linecap="round"/>${f > 0.01 ? `<path d="${arc(-125, Math.max(-123, end), 68)}" fill="none" stroke="${x.now}" stroke-width="12" stroke-linecap="round"/>` : ''}${ticks}<path d="M${P(end - 90, 4)}L${P(end, 44)}L${P(end + 90, 4)}Z" fill="${x.hink}"/><circle cx="80" cy="80" r="7" fill="${x.hink}"/></svg>`,
        },
        col({ w: 'fill', h: 'fill', align: 'center', justify: 'end', pb: 10 }, [
          text(big(v), 22, x.hink, { bold: true }),
          text(word(v), 12, x.hink),
        ]),
      ],
      ADD,
      `${big(v)} ${word(v)}. Add spending`,
    );
  },
};

// ---------- 5. Sunset: the sun goes down with the money
const sunset: Design = {
  id: 'Sunset',
  name: 'Sunset',
  about: 'The sun goes down as you spend',
  cells: [4, 2],
  size: [330, 156],
  draw: c => {
    const {
        v,
        t: { v: x, look, colors },
      } = c,
      w = Math.round(c.w),
      h = Math.round(c.h),
      is = look.id === 'sunset',
      [, h0, a0] = colors;
    const s1 = is ? x.s1 : mix(x.hero, x.hink, 0.06),
      s3 = is ? x.s3 : mix(h0, a0, 0.45),
      g3 = is ? x.h3 : mix(h0, '#0a0a12', 0.72),
      g1 = is ? x.h1 : mix(s3, g3, 0.45),
      g2 = is ? x.h2 : mix(s3, g3, 0.72),
      low = best(g3, 0.05),
      sun = is ? x.sun : reads(a0, s3, x.hink, 1.7),
      y = h * (0.24 + 0.5 * (1 - v.left)),
      ground = h - 50;
    const chips = habits(c.s, v.now, w < 270 ? 2 : 3);
    return stack({ w: 'fill', h: 'fill', bg: g3, r: round(c) }, [
      svg(
        w,
        h,
        `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset=".7" stop-color="${s3}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * 0.76}" cy="${y}" r="34" fill="${sun}" opacity=".3"/><circle cx="${w * 0.76}" cy="${y}" r="24" fill="${sun}"/><path d="M0 ${ground - 12}Q${w * 0.2} ${ground - 40} ${w * 0.45} ${ground - 14}T${w} ${ground - 24}V${h}H0Z" fill="${g1}"/><path d="M0 ${ground}Q${w * 0.3} ${ground - 24} ${w * 0.6} ${ground - 4}T${w} ${ground - 8}V${h}H0Z" fill="${g2}"/><path d="M0 ${ground + 10}Q${w * 0.35} ${ground - 8} ${w * 0.7} ${ground + 6}T${w} ${ground + 2}V${h}H0Z" fill="${g3}"/>`,
      ),
      col({ w: 'fill', h: 'fill', px: 16, pt: 10, pb: 10, justify: 'between' }, [
        col({ w: 'fill' }, [text(big(v), 34, x.hink, { bold: true }), text(`${word(v)} of ${rs(v.limit)}`, 13, x.hink)], HOME),
        row({ w: 'fill', gap: 8, align: 'center' }, [
          ...chips.map(i =>
            row(
              { flex: 1, h: 36, r: Math.min(18, look.pill), bg: mix(g3, low, 0.2), align: 'center', justify: 'center' },
              [text(`${cut(i.name)} ${i.amount}`, 13, low, { bold: true })],
              spend(i),
              `Add ${i.name} ${i.amount}`,
            ),
          ),
          plus(c, 38, sun, best(sun, 0)),
        ]),
      ]),
    ]);
  },
};

// ---------- 6. Tree: a real picture of the tree, greener when you have spent less
export const STAGES = 8;
const tree: Design = {
  id: 'Tree',
  name: 'Tree',
  about: 'Leaves dry through the day as you spend',
  cells: [2, 3],
  size: [156, 240],
  draw: c => {
    const {
        v,
        t: { v: x, look },
      } = c,
      id = isTree(look.id) ? look.id : 'soft',
      stage = v.rest < 0 ? STAGES - 1 : Math.min(STAGES - 2, Math.ceil((1 - v.left) * (STAGES - 2) - 0.001)),
      wall = id === 'paper' || id === 'layered';
    const s = Math.max(60, Math.min(c.w, c.h - 74)),
      bg = wall ? (id === 'paper' ? '#ffb91d' : '#afdab1') : x.hero,
      ink = wall ? best(bg) : x.hink;
    return col(
      { w: 'fill', h: 'fill', bg, r: round(c), align: 'center' },
      [
        col({ w: 'fill', px: 14, pt: 12 }, [text(big(v), 26, ink, { bold: true }), text(word(v), 13, ink)]),
        col({ w: 'fill', flex: 1, align: 'center', justify: 'end' }, [{ k: 'image', name: `${id}-${stage}`, w: s, h: s }]),
      ],
      ADD,
      `${big(v)} ${word(v)}. Add spending`,
    );
  },
};

// ---------- 7. Today: what was bought, with undo
const list: Design = {
  id: 'TodayList',
  name: 'Today’s list',
  about: 'What you bought today, and the total',
  cells: [4, 3],
  size: [330, 240],
  draw: c => {
    const {
        v,
        t: { v: x, look },
      } = c,
      n = Math.max(1, Math.floor((c.h - 86) / 38)),
      all = [...v.today].reverse(),
      l = all.slice(0, n);
    return col({ w: 'fill', h: 'fill', bg: x.card, r: round(c), pb: 8 }, [
      row({ w: 'fill', bg: x.hero, px: 16, py: 10, align: 'center', r: round(c) }, [
        col({ flex: 1 }, [text(`${rs(total(v.today))} spent`, 22, x.hink, { bold: true }), text(`${big(v)} ${word(v)}`, 13, x.hink)], HOME),
        plus(c, 44, x.hink, x.hero),
      ]),
      ...(l.length
        ? l.map(e =>
            row(
              { w: 'fill', h: 38, px: 16, align: 'center', gap: 10 },
              [
                icon(c, e.category, 20, x.dim),
                text(e.name, 15, x.ink, { s: { flex: 1 } }),
                e.id === c.s.widget.last && text('Undo', 13, x.link, { bold: true, tap: { do: 'undo', id: e.id }, s: { px: 6, py: 8 } }),
                text(rs(e.amount), 15, x.ink, { bold: true }),
              ],
              { do: 'open', path: 'spending' },
            ),
          )
        : [col({ w: 'fill', flex: 1, align: 'center', justify: 'center' }, [text('Nothing bought yet today', 14, x.dim)], ADD)]),
      all.length > n && text(`${all.length - n} more in the app`, 12, x.dim, { s: { px: 16 } }),
    ]);
  },
};

// ---------- 8. Month: a stronger square is a costlier day
const month: Design = {
  id: 'Month',
  name: 'Month',
  about: 'A stronger square is a costlier day',
  cells: [4, 3],
  size: [330, 240],
  draw: c => {
    const {
        v,
        t: { v: x },
      } = c,
      W = Math.round(c.w - 28),
      lead = weekday(v.start),
      rows = Math.ceil((lead + v.days.length) / 7),
      H = Math.max(80, Math.round(c.h - 28 - 58)),
      cw = W / 7,
      ch = Math.min(38, H / rows),
      top = Math.max(1, ...v.days.map(d => Math.min(d, v.limit * 4 || d)));
    const body = v.days
      .map((a, i) => {
        const d: Day = v.start + i,
          k = lead + i,
          X = (k % 7) * cw + 2,
          Y = Math.floor(k / 7) * ch + 2,
          w = cw - 4,
          h = ch - 4,
          q = i > v.index ? 0 : a ? 0.18 + 0.82 * Math.min(1, a / top) : 0,
          bg = mix(x.hero, x.now, q);
        return `<rect x="${X}" y="${Y}" width="${w}" height="${h}" rx="${Math.min(8, c.t.look.rs)}" fill="${i === v.index ? x.hink : i > v.index ? x.hero : bg}" ${i > v.index ? `stroke="${mix(x.hero, x.hink, 0.25)}" stroke-width="1.2"` : ''}/><text x="${X + w / 2}" y="${Y + h / 2 + 4.5}" text-anchor="middle" font-size="13" font-family="sans-serif" font-weight="${i === v.index ? 700 : 400}" fill="${i === v.index ? x.hero : best(bg, 0)}">${utc(d).getUTCDate()}</text>`;
      })
      .join('');
    return col({ w: 'fill', h: 'fill', bg: x.hero, r: round(c), p: 14, gap: 8 }, [
      row({ w: 'fill', align: 'center' }, [
        col(
          { flex: 1 },
          [
            text(`${big(v)} ${word(v)}`, 20, x.hink, { bold: true }),
            text(`${rs(total(v.spends))} spent since ${short(v.start)}`, 13, x.hink),
          ],
          HOME,
        ),
        plus(c, 44, x.now, best(x.now, 0)),
      ]),
      col({ w: 'fill', flex: 1, align: 'center' }, [svg(W, Math.round(ch * rows), body)], { do: 'open', path: 'reports' }, 'Open reports'),
    ]);
  },
};

// ---------- 9. Strip: a thin bar for the top or bottom of a screen
const strip: Design = {
  id: 'Strip',
  name: 'Strip',
  about: 'One thin row with two quick taps',
  cells: [4, 1],
  size: [330, 72],
  draw: c => {
    const {
        v,
        t: { v: x, look },
      } = c,
      items = habits(c.s, v.now, c.w < 270 ? 1 : 2),
      e = last(c);
    return row(
      { w: 'fill', h: 'fill', bg: x.card, r: Math.min(36, look.id === 'poster' ? 0 : 36), pl: 18, pr: 10, align: 'center', gap: 8 },
      [
        col({ flex: 1 }, [text(big(v), 21, x.ink, { bold: true }), text(e ? `${e.name} added` : word(v), 12, x.dim)], HOME),
        ...(e
          ? [
              row({ h: 46, px: 14, r: look.pill, bg: x.hi, align: 'center' }, [text('Undo', 14, x.ink, { bold: true })], {
                do: 'undo',
                id: e.id,
              }),
              ...items.slice(0, 1),
            ]
          : items
        ).map(i =>
          'k' in i
            ? i
            : row(
                { h: 46, px: 12, r: look.pill, bg: x.hi, align: 'center' },
                [text(`${cut(i.name)} ${i.amount}`, 14, x.ink, { bold: true })],
                spend(i),
                `Add ${i.name} ${i.amount}`,
              ),
        ),
        plus(c, 48),
      ],
    );
  },
};

// ---------- 10. Battery: ten cells of charge for the day
const battery: Design = {
  id: 'Battery',
  name: 'Battery',
  about: 'Ten cells for the day. Each is a tenth of it',
  cells: [2, 1],
  size: [156, 72],
  draw: c => {
    const {
        v,
        t: { v: x },
      } = c,
      W = Math.round(c.w - 28),
      n = Math.ceil(v.left * 10 - 0.001),
      k = (W - 6) / 10;
    return col(
      { w: 'fill', h: 'fill', bg: x.hero, r: Math.min(24, round(c)), px: 14, justify: 'center', gap: 6 },
      [
        row({ w: 'fill', align: 'end', justify: 'between' }, [
          text(big(v), 19, x.hink, { bold: true }),
          text(v.rest < 0 ? 'over' : 'left', 13, x.hink),
        ]),
        svg(
          W,
          20,
          Array.from(
            { length: 10 },
            (_, i) =>
              `<rect x="${(i * k).toFixed(1)}" y="0" width="${(k - 3).toFixed(1)}" height="20" rx="3" fill="${i < n ? x.now : mix(x.hero, x.hink, 0.16)}"/>`,
          ).join('') + `<rect x="${W - 5}" y="6" width="5" height="8" rx="2" fill="${x.hink}"/>`,
        ),
      ],
      ADD,
      `${big(v)} ${word(v)}. Add spending`,
    );
  },
};

export const DESIGNS: Design[] = [quick, taps, week, sunset, dial, tree, list, month, strip, battery];
export const drawWidget = (id: string, s: State, now: Day, t: Theme, w: number, h: number): Node => {
  const d = DESIGNS.find(x => x.id === id) ?? quick;
  return d.draw({ s, v: calc(s, now), t, w, h });
};

// One widget for each design of the app. They share four layouts, chosen by the room they get:
// tiny (one cell), strip (one row), side (words left, picture right) and stacked (words over picture).
import { habits, rs, sum } from '../core/calc';
import { range, utc, weekday } from '../core/dates';
import { best, mix, reads } from '../theme/theme';
import { col, Node, row, stack, svg, text } from './node';
import { ADD, big, C, chips, Design, fit, HOME, last, line, plus, round, status, word } from './parts';

type Form = 'tiny' | 'strip' | 'side' | 'stacked';
type Art = (c: C, w: number, h: number, form: Form) => Node;
type Plan = {
  art: Art;
  bg?: string;
  ink?: string;
  // How wide the picture wants to be for its height, in a strip.
  wide?: number;
  // The words stand on the picture in a small square: at its middle or its foot.
  on?: 'center' | 'end';
  // The picture stands on the lower edge.
  ground?: boolean;
};
const f1 = (n: number) => n.toFixed(1);
const view = (w: number, h: number, box: string, body: string): Node => ({
  k: 'svg',
  w: Math.max(1, Math.round(w)),
  h: Math.max(1, Math.round(h)),
  svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${Math.round(w)}" height="${Math.round(h)}">${body}</svg>`,
});
const spoken = (c: C) => `${big(c.v)} ${word(c.v)}. Add spending`;

function plan(c: C, p: Plan): Node {
  const { w, h, v } = c,
    x = c.t.v,
    bg = p.bg ?? x.hero,
    ink = p.ink ?? x.hink,
    n = big(v),
    base = { w: 'fill', h: 'fill', bg, r: round(c) } as const,
    dot = reads(x.now, bg, ink, 1.6);
  if (w < 112) {
    if (p.on && h < w * 1.35)
      return stack(
        { ...base, align: 'center', justify: 'center' },
        [
          p.art(c, w - 8, h - 8, 'tiny'),
          col({ w: 'fill', h: 'fill', align: 'center', justify: p.on, pb: p.on === 'end' ? 4 : 0 }, [
            text(n, fit(n, Math.min(w, h) * 0.6, 20, 10), ink, { bold: true }),
          ]),
        ],
        ADD,
        spoken(c),
      );
    const s = fit(n, w - 12, 20, 11),
      say = h >= 100,
      H = h - (p.ground ? 6 : 14) - line(c, s) - (say ? line(c, 11) : 0);
    return col(
      { ...base, align: 'center', justify: 'between', pt: 6, pb: p.ground ? 0 : 6 },
      [col({ align: 'center' }, [text(n, s, ink, { bold: true }), say && text(word(v), 11, ink)]), H > 14 && p.art(c, w - 14, H, 'tiny')],
      ADD,
      spoken(c),
    );
  }
  if (h < 100 || (h < 134 && w < 230 && w >= h * 1.25)) {
    const H = h - (p.ground ? 8 : 18),
      add = w >= 250,
      W = Math.round(Math.min(H * (p.wide ?? 1), w - (add ? 86 : 28) - 76)),
      B = Math.min(46, h - 16),
      room = w - 28 - W - 10 - (add ? B + 10 : 0);
    return row({ ...base, r: Math.min(round(c), h / 2), px: 14, align: 'center', gap: 10 }, [
      col({ flex: 1 }, [text(n, fit(n, room, h < 56 ? 19 : 24), ink, { bold: true }), h >= 54 && text(word(v), 12, ink)], add ? HOME : ADD),
      col({ w: W, h: 'fill', align: 'center', justify: p.ground ? 'end' : 'center' }, [p.art(c, W, H, 'strip')], ADD, spoken(c)),
      add && plus(c, B, dot, best(dot, 0)),
    ]);
  }
  if (w >= h * 1.3 && h < 230) {
    const L = Math.round(Math.max(88, Math.min(150, w * 0.36))),
      W = w - L - 14 - 12 - 12,
      s = fit(n, L, h < 124 ? 26 : 34),
      tall = h >= 142;
    return row({ ...base, pl: 14, pr: 12, gap: 12 }, [
      col({ w: L, h: 'fill', py: 12, justify: 'between' }, [
        col(
          { w: 'fill' },
          [text(n, s, ink, { bold: true }), text(word(v), 13, ink), tall && status(c, ink, ink, `of ${rs(v.limit)}`, L < 110 ? 11 : 13, L)],
          HOME,
        ),
        row(
          { w: 'fill', h: 34, r: Math.min(17, c.t.look.pill), bg: dot, align: 'center', justify: 'center' },
          [text('Add', 14, best(dot, 0), { bold: true })],
          ADD,
          'Add spending',
        ),
      ]),
      col(
        { w: W, h: 'fill', align: 'center', justify: p.ground ? 'end' : 'center' },
        [p.art(c, W, h - (p.ground && !p.bg ? 10 : 24), 'side')],
        HOME,
      ),
    ]);
  }
  if (w >= 230) {
    const s = fit(n, w - 90, h >= 320 ? 42 : 32),
      top = Math.max(44, line(c, s) + line(c, 13) + (last(c) ? 8 : 0)) + 4,
      quick = h >= 230,
      H = h - 24 - top - 10 - (quick ? 48 : 0);
    return col({ ...base, pt: 12, pb: quick || !p.ground ? 12 : 0, gap: 10 }, [
      row({ w: 'fill', px: 14, align: 'center' }, [
        col({ flex: 1 }, [text(n, s, ink, { bold: true }), status(c, ink, ink, `${word(v)} of ${rs(v.limit)}`, 13, w - 86)], HOME),
        plus(c, 44, dot, best(dot, 0)),
      ]),
      col({ w: 'fill', flex: 1, align: 'center', justify: p.ground ? 'end' : 'center' }, [p.art(c, w - 28, H, 'stacked')], HOME),
      quick && row({ w: 'fill', px: 14 }, [chips(c, w - 28, 38, mix(bg, ink, 0.13), ink)]),
    ]);
  }
  if (p.on && h < w * 1.35)
    return stack(
      { ...base, align: 'center', justify: 'center' },
      [
        p.art(c, w - 12, h - 12, 'tiny'),
        col({ w: 'fill', h: 'fill', align: 'center', justify: p.on, pb: p.on === 'end' ? 9 : 0 }, [
          text(n, fit(n, Math.min(w, h) * (p.on === 'end' ? 0.42 : 0.52), 30), ink, { bold: true }),
          text(word(v), 12, ink),
        ]),
      ],
      ADD,
      spoken(c),
    );
  const s = fit(n, w - 28, h >= 220 ? 32 : 26);
  return col(
    { ...base, pt: 10, pb: p.ground ? 0 : 12 },
    [
      col({ w: 'fill', px: 14 }, [text(n, s, ink, { bold: true }), text(word(v), 13, ink)]),
      col({ w: 'fill', flex: 1, align: 'center', justify: p.ground ? 'end' : 'center' }, [
        p.art(c, w - (p.ground ? 0 : 28), h - (p.ground ? 12 : 30) - line(c, s) - line(c, 13) - 4, 'stacked'),
      ]),
    ],
    ADD,
    spoken(c),
  );
}

// ---------- the pictures
const dial: Art = (c, w, h) => {
  const { v } = c,
    x = c.t.v,
    S = Math.min(w, h),
    f = v.limit ? Math.min(1.06, v.used / v.limit) : 1.06,
    P = (a: number, q: number) => {
      const r = ((a - 90) * Math.PI) / 180;
      return `${f1(80 + q * Math.cos(r))} ${f1(80 + q * Math.sin(r))}`;
    },
    arc = (a: number, b: number, q: number) => `M${P(a, q)}A${q} ${q} 0 ${b - a > 180 ? 1 : 0} 1 ${P(b, q)}`,
    end = -125 + Math.min(1, f) * 250,
    ticks =
      S < 74
        ? ''
        : range(0, 10)
            .map(
              i =>
                `<path d="M${P(-125 + i * 25, 58)}L${P(-125 + i * 25, i % 5 ? 53 : 48)}" stroke="${x.hink}" stroke-width="2" opacity=".7"/>`,
            )
            .join('');
  return view(
    S,
    S,
    '4 4 152 152',
    `<path d="${arc(-125, 125, 68)}" fill="none" stroke="${mix(x.hero, x.hink, 0.16)}" stroke-width="12" stroke-linecap="round"/>${
      f > 0.01
        ? `<path d="${arc(-125, Math.max(-123, end), 68)}" fill="none" stroke="${x.now}" stroke-width="12" stroke-linecap="round"/>`
        : ''
    }${ticks}<path d="M${P(end - 90, 4)}L${P(end, 44)}L${P(end + 90, 4)}Z" fill="${x.hink}"/><circle cx="80" cy="80" r="7" fill="${x.hink}"/>`,
  );
};
const ring: Art = (c, w, h, form) => {
  const { v } = c,
    x = c.t.v,
    S = Math.min(w, h),
    n = v.days.length;
  let s = '';
  for (let i = 0; i <= 144; i++) {
    const t = (i / 144) * 2 * Math.PI,
      q = 118 + 7 * Math.cos(12 * t);
    s += (i ? 'L' : 'M') + f1(175 + q * Math.sin(t)) + ' ' + f1(175 - q * Math.cos(t));
  }
  const dots = v.days
    .map((a, d) => {
      const t = ((d / n) * 360 - 90) * (Math.PI / 180),
        at = `cx="${f1(175 + 154 * Math.cos(t))}" cy="${f1(175 + 154 * Math.sin(t))}"`;
      return d === v.index
        ? `<circle ${at} r="13" fill="${x.now}" stroke="${x.gink}" stroke-width="4"/>`
        : d > v.index
          ? `<circle ${at} r="6" fill="none" stroke="${x.soon}" stroke-width="3"/>`
          : `<circle ${at} r="${f1(5 + 8 * Math.sqrt(a / v.max))}" fill="${x.bar}"/>`;
    })
    .join('');
  const pic = view(S, S, '0 0 350 350', `<path d="${s}Z" fill="${x.hero}"/>${dots}`);
  if (form === 'tiny' || S < 84) return pic;
  return stack({ w: S, h: S }, [
    pic,
    col({ w: 'fill', h: 'fill', align: 'center', justify: 'center' }, [
      text(String(v.daysLeft), Math.min(44, Math.round(S * 0.22)), x.hink, { bold: true }),
      text(v.daysLeft === 1 ? 'day left' : 'days left', Math.max(10, Math.min(15, Math.round(S * 0.09))), x.hink),
    ]),
  ]);
};
const chai: Art = (c, w, h) => {
  const x = c.t.v,
    k = Math.min(w / 126, h / 208),
    l = c.v.left,
    y = 196 - l * 150,
    glass = 'M14 40H116L102 200Q101 206 95 206H35Q29 206 28 200Z';
  return view(
    126 * k,
    208 * k,
    '2 2 126 208',
    `<defs><clipPath id="cup"><path d="${glass}"/></clipPath></defs>${
      l > 0.05
        ? `<path d="M48 30c-8-9 8-14 0-26M66 30c-8-9 8-14 0-26M84 30c-8-9 8-14 0-26" fill="none" stroke="${x.hink}" stroke-width="4" stroke-linecap="round" opacity=".55"/>`
        : ''
    }<g clip-path="url(#cup)"><rect width="130" height="214" fill="${x.hink}" opacity=".12"/>${
      l > 0 ? `<path d="M0 ${f1(y)}q16 -5 33 0t33 0t33 0t33 0V214H0Z" fill="${x.now}"/>` : ''
    }<path d="M34 40L45 206M50 40L56 206M80 40L74 206M96 40L85 206" stroke="${x.hero}" stroke-width="2.5" opacity=".3"/></g><path d="${glass}" fill="none" stroke="${x.hink}" stroke-width="5" stroke-linejoin="round"/>`,
  );
};
const metro: Art = (c, w, h) => {
  const { v } = c,
    x = c.t.v,
    m = v.days.length + 1;
  // As many stations in a row as make the map largest.
  let k = m,
    s = 0;
  for (let i = 4; i <= m; i++) {
    const q = Math.min(w / i, (h / Math.ceil(m / i)) * 0.95);
    if (q > s) [k, s] = [i, q];
  }
  const rows = Math.ceil(m / k),
    pad = Math.min(w * 0.12, Math.max(6, s * 0.62)),
    dx = (w - 2 * pad) / (k - 1),
    dy = rows > 1 ? Math.min(dx * 1.5, (h - Math.max(10, s * 0.9)) / (rows - 1)) : 0,
    y0 = (h - dy * (rows - 1)) / 2,
    X = (i: number) => pad + (Math.floor(i / k) % 2 ? k - 1 - (i % k) : i % k) * dx,
    Y = (i: number) => y0 + Math.floor(i / k) * dy,
    lw = Math.max(2.5, Math.min(7, s * 0.2)),
    turn = Math.min(pad - lw / 2, dy * 0.6) * 1.25;
  let all = `M${f1(X(0))} ${f1(Y(0))}`,
    done = all;
  for (let i = 1; i < m; i++) {
    const o = X(i) > w / 2 ? turn : -turn;
    all +=
      Y(i) !== Y(i - 1)
        ? `C${f1(X(i) + o)} ${f1(Y(i - 1))} ${f1(X(i) + o)} ${f1(Y(i))} ${f1(X(i))} ${f1(Y(i))}`
        : `L${f1(X(i))} ${f1(Y(i))}`;
    if (i === v.index) done = all;
  }
  const dots = v.days
      .map((a, i) => {
        const over = i < v.index && a > v.limitOn(v.start + i);
        return `<circle cx="${f1(X(i))}" cy="${f1(Y(i))}" r="${f1(s * (over ? 0.24 : 0.17))}" fill="${over ? x.hink : x.hero}" stroke="${i < v.index ? x.now : x.soon}" stroke-width="${f1(lw * 0.5)}"/>`;
      })
      .join(''),
    t = Math.max(12, Math.min(30, s * 0.95)),
    tx = X(v.index),
    ty = Y(v.index),
    e = Math.max(8, Math.min(24, s * 0.72)),
    ex = X(m - 1),
    ey = Y(m - 1);
  return svg(
    Math.round(w),
    Math.round(h),
    `<path d="${all}" fill="none" stroke="${x.soon}" stroke-width="${f1(lw)}" stroke-linecap="round"/>${v.index ? `<path d="${done}" fill="none" stroke="${x.now}" stroke-width="${f1(lw)}" stroke-linecap="round"/>` : ''}${dots}<rect x="${f1(ex - e / 2)}" y="${f1(ey - e / 2)}" width="${f1(e)}" height="${f1(e)}" rx="${f1(e * 0.22)}" fill="${x.now}"/><path d="M${f1(ex - e * 0.2)} ${f1(ey)}l${f1(e * 0.15)} ${f1(e * 0.16)}l${f1(e * 0.27)} ${f1(-e * 0.31)}" stroke="${x.hero}" stroke-width="${f1(e * 0.12)}" fill="none"/><rect x="${f1(tx - t / 2)}" y="${f1(ty - t * 0.4)}" width="${f1(t)}" height="${f1(t * 0.8)}" rx="${f1(t * 0.22)}" fill="${x.hink}"/><rect x="${f1(tx - t * 0.32)}" y="${f1(ty - t * 0.22)}" width="${f1(t * 0.26)}" height="${f1(t * 0.26)}" rx="${f1(t * 0.06)}" fill="${x.hero}"/><rect x="${f1(tx + t * 0.06)}" y="${f1(ty - t * 0.22)}" width="${f1(t * 0.26)}" height="${f1(t * 0.26)}" rx="${f1(t * 0.06)}" fill="${x.hero}"/>`,
  );
};
const battery: Art = (c, w, h) => {
  const x = c.t.v,
    n = Math.ceil(c.v.left * 10 - 0.001),
    up = h > w * 1.25,
    // Drawn lying down, then stood up when the room is tall.
    L = Math.round(up ? Math.min(h, w * 2.4) : Math.min(w, h * 3.4)),
    T = Math.round(up ? Math.min(w, L * 0.62) : Math.min(h, L * 0.5)),
    b = Math.max(2, Math.min(5, T * 0.05)),
    cap = Math.max(4, L * 0.035),
    B = L - cap - 2,
    p = b * 2,
    k = (B - 2 * p) / 10,
    g = Math.max(1.5, k * 0.16),
    r = Math.min(14, T * 0.16),
    q = (a: number, y: number, l: number, t: number, rx: number, rest: string) =>
      up
        ? `<rect x="${f1(y)}" y="${f1(L - a - l)}" width="${f1(t)}" height="${f1(l)}" rx="${f1(rx)}" ${rest}/>`
        : `<rect x="${f1(a)}" y="${f1(y)}" width="${f1(l)}" height="${f1(t)}" rx="${f1(rx)}" ${rest}/>`;
  return svg(
    up ? T : L,
    up ? L : T,
    q(b / 2, b / 2, B - b, T - b, r, `fill="none" stroke="${x.hink}" stroke-width="${f1(b)}"`) +
      q(B + 1, T * 0.33, cap, T * 0.34, cap / 2, `fill="${x.hink}"`) +
      range(0, 9)
        .map(i =>
          q(
            p + i * k + g / 2,
            p + 1,
            Math.max(0.6, k - g),
            Math.max(1, T - 2 * p - 2),
            Math.min(5, k * 0.2),
            `fill="${i < n ? x.now : mix(x.hero, x.hink, 0.14)}"`,
          ),
        )
        .join(''),
  );
};
const calendar: Art = (c, w, h) => {
  const { v } = c,
    x = c.t.v,
    top = Math.max(1, ...v.days.map(d => Math.min(d, v.limit * 4 || d))),
    // One row holds this week only.
    week = h < 76 || w < 84,
    from = week ? v.now - weekday(v.now) : v.start,
    count = week ? 7 : v.days.length,
    lead = week ? 0 : weekday(v.start),
    rows = Math.ceil((lead + count) / 7),
    cw = w / 7,
    ch = Math.min(week ? cw * 1.7 : cw * 1.15, h / rows),
    gap = Math.max(1.5, Math.min(4, cw * 0.1)),
    f = Math.min(16, ch * 0.42, cw * 0.44);
  const body = range(0, count - 1)
    .map(i => {
      const d = from + i,
        at = d - v.start,
        now = d === v.now,
        soon = d > v.now || at < 0 || at >= v.days.length,
        a = soon ? 0 : v.days[at],
        bg = mix(x.hero, x.now, a ? 0.18 + 0.82 * Math.min(1, a / top) : 0.05),
        k = lead + i,
        X = (k % 7) * cw + gap / 2,
        Y = Math.floor(k / 7) * ch + gap / 2;
      return `<rect x="${f1(X)}" y="${f1(Y)}" width="${f1(cw - gap)}" height="${f1(ch - gap)}" rx="${f1(Math.min(8, c.t.look.rs, cw * 0.24))}" fill="${now ? x.hink : soon ? x.hero : bg}" ${soon ? `stroke="${mix(x.hero, x.hink, 0.25)}" stroke-width="1.2"` : ''}/>${
        f < 8
          ? ''
          : `<text x="${f1(X + (cw - gap) / 2)}" y="${f1(Y + (ch - gap) / 2 + f * 0.36)}" text-anchor="middle" font-size="${f1(f)}" font-family="sans-serif" font-weight="${now ? 700 : 400}" fill="${now ? x.hero : soon ? x.hink : best(bg, 0)}">${utc(d).getUTCDate()}</text>`
      }`;
    })
    .join('');
  return svg(Math.round(w), Math.round(ch * rows), body);
};
const moon: Art = (c, w, h) => {
  const x = c.t.v,
    k = c.v.left,
    S = Math.min(w, h),
    X = 84 * Math.abs(2 * k - 1);
  const pic = `<circle r="84" fill="${x.hink}" opacity=".12"/>${
    k > 0.004 ? `<path d="M0 -84A84 84 0 0 1 0 84A${f1(X)} 84 0 0 ${k > 0.5 ? 1 : 0} 0 -84Z" fill="${x.now}"/>` : ''
  }${k > 0.3 ? `<g fill="${x.hero}" opacity=".13"><circle cx="34" cy="-26" r="15"/><circle cx="50" cy="22" r="9"/><circle cx="22" cy="44" r="12"/></g>` : ''}`;
  // Stars fill the rest of the room.
  const stars = [
    [0.05, 0.16, 1.6],
    [0.13, 0.62, 1.2],
    [0.05, 0.9, 1.9],
    [0.22, 0.1, 1.1],
    [0.94, 0.12, 1.7],
    [0.86, 0.46, 1.2],
    [0.95, 0.8, 1.5],
    [0.76, 0.95, 1.1],
  ]
    .filter(([a, b]) => Math.hypot(a * w - w / 2, b * h - h / 2) > S / 2 + 3)
    .map(([a, b, r]) => `<circle cx="${f1(a * w)}" cy="${f1(b * h)}" r="${r}" fill="${x.hink}" opacity=".75"/>`)
    .join('');
  return svg(
    Math.round(w),
    Math.round(h),
    `${stars}<g transform="translate(${f1(w / 2)} ${f1(h / 2)}) scale(${(S / 172).toFixed(3)}) rotate(-18)">${pic}</g>`,
  );
};
const trail: Art = (c, w, h) => {
  const { v } = c,
    x = c.t.v,
    n = v.days.length,
    pool = Math.max(0, v.pool),
    top = Math.max(
      1,
      pool,
      sum(v.days, a => a),
    ),
    lw = Math.max(2.5, Math.min(5, h * 0.045)),
    me = Math.max(4, Math.min(9, h * 0.08)),
    pole = Math.max(8, Math.min(24, h * 0.2)),
    r = w - 3,
    X = (i: number) => me + (i / n) * (r - me),
    Y = (a: number) => h - me - (a / top) * (h - me - pole - 2);
  let t = 0;
  const pts = [[X(0), Y(0)], ...v.days.slice(0, v.index + 1).map((a, i) => [X(i + 1), Y((t += a))])],
    e = pts[pts.length - 1],
    d = 'M' + pts.map(q => q.map(f1).join(' ')).join('L');
  return svg(
    Math.round(w),
    Math.round(h),
    `<path d="${d}L${f1(e[0])} ${h}L${f1(X(0))} ${h}Z" fill="${x.now}" opacity=".28"/><path d="M${f1(X(0))} ${f1(Y(0))}L${f1(r)} ${f1(Y(pool))}" stroke="${x.hink}" stroke-width="${f1(lw * 0.5)}" stroke-dasharray="2 7" stroke-linecap="round" opacity=".75"/><path d="${d}" fill="none" stroke="${x.now}" stroke-width="${f1(lw)}" stroke-linejoin="round" stroke-linecap="round"/><path d="M${f1(r)} ${f1(Y(pool))}v${f1(-pole)}l${f1(-pole)} ${f1(pole * 0.34)}l${f1(pole)} ${f1(pole * 0.34)}" fill="${x.hink}" stroke="${x.hink}" stroke-width="2" stroke-linejoin="round"/><circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="${f1(me)}" fill="${x.hink}" stroke="${x.hero}" stroke-width="2.5"/>`,
  );
};
const coins: Art = (c, w, h) => {
  const x = c.t.v,
    n = Math.ceil(c.v.left * 18 - 0.001),
    k = Math.min(w / 328, h / 142);
  const side = 'M1 14v13a46 14 0 0 0 92 0v-13z',
    body =
      [0, 1, 2]
        .map(
          s =>
            `<ellipse cx="${64 + s * 115}" cy="158" rx="46" ry="14" fill="none" stroke="${x.soon}" stroke-width="2.5" stroke-dasharray="5 6"/>`,
        )
        .join('') +
      range(0, n - 1)
        .map(
          i =>
            `<g transform="translate(${17 + Math.floor(i / 6) * 115} ${136 - (i % 6) * 19})"><path d="${side}" fill="${x.now}"/><path d="${side}" fill="#000000" opacity=".24"/><ellipse cx="47" cy="14" rx="46" ry="13.5" fill="${x.now}"/><ellipse cx="47" cy="14" rx="34" ry="9" fill="none" stroke="#000000" stroke-opacity=".28" stroke-width="2.5"/></g>`,
        )
        .join('');
  return view(328 * k, 142 * k, '15 38 328 142', body);
};
const garden: Art = (c, w, h) => {
  const { v } = c,
    x = c.t.v,
    n = v.days.length,
    // A narrow vine shows the days around today, so its leaves stay large enough to see.
    m = Math.max(5, Math.min(n, Math.floor(w / 9.5))),
    from = Math.max(0, Math.min(n - m, v.index - m + 1 + Math.min(3, Math.floor(m / 4)))),
    len = Math.min(h * 0.42, (w / m) * 3.4, 46),
    k = (w - len * 0.9) / (m - 1 || 1),
    X = (i: number) => len * 0.4 + i * k,
    Y = (i: number) => h / 2 + Math.sin(i / 2.6) * h * 0.09;
  const vine =
    'M' +
    range(0, (m - 1) * 2)
      .map(i => `${f1(X(i / 2))} ${f1(Y(i / 2))}`)
      .join('L');
  const leaves = range(0, m - 1)
    .map(i => {
      const d = from + i,
        up = d % 2 ? 1 : -1,
        ok = v.days[d] <= v.limitOn(v.start + d),
        s = (len / 40) * (ok ? 1 : 0.66);
      return d > v.index
        ? `<circle cx="${f1(X(i))}" cy="${f1(Y(i) + up * len * 0.24)}" r="${f1(Math.max(2, len * 0.09))}" fill="none" stroke="${x.soon}" stroke-width="1.8"/>`
        : `<path transform="translate(${f1(X(i))} ${f1(Y(i))}) rotate(${up < 0 ? -62 : 62}) scale(${s.toFixed(3)})" d="M0 0C10 -13 30 -13 40 0C30 13 10 13 0 0Z" fill="${ok ? x.leaf : x.now}"${d === v.index ? ` stroke="${x.hink}" stroke-width="${f1(2 / s)}"` : ''}/>`;
    })
    .join('');
  return svg(
    Math.round(w),
    Math.round(h),
    `<path d="${vine}" fill="none" stroke="${x.leaf}" stroke-width="${f1(Math.max(2, len * 0.1))}" stroke-linecap="round" stroke-linejoin="round"/>${leaves}`,
  );
};
// A real picture of the tree, greener when you have spent less. The paper trees stand on ground that fills the whole width.
export const STAGES = 8;
const GROUNDS = [1, 1.3, 1.6, 2, 2.6];
const tree =
  (id: string): Art =>
  (c, w, h, form) => {
    const { v } = c,
      stage = v.rest < 0 ? STAGES - 1 : Math.min(STAGES - 2, Math.ceil((1 - v.left) * (STAGES - 2) - 0.001)),
      S = Math.round(Math.min(w, h));
    if (id === 'soft' || id === 'glossy') return { k: 'image', name: `${id}-${stage}`, w: S, h: S };
    const H = Math.round(Math.min(h, w)),
      W = Math.round(Math.min(w, H * 2.75)),
      near = GROUNDS.reduce((a, b) => (Math.abs(Math.log((b * H) / W)) < Math.abs(Math.log((a * H) / W)) ? b : a)),
      full = c.w < 230 && (form === 'stacked' || form === 'tiny');
    return { k: 'image', name: `${id}${near === 1 ? '' : near * 10}-${stage}`, w: W, h: H, r: full ? 0 : Math.min(16, c.t.look.r, H / 4) };
  };

// ---------- two designs whose picture is the whole widget
function sunset(c: C): Node {
  const { v, w, h } = c,
    x = c.t.v,
    n = big(v),
    small = w < 112,
    flat = h < 100 && !small,
    quick = !flat && !small && w >= 190 && h >= 128,
    sun = x.sun,
    R = Math.max(11, Math.min(40, Math.min(w, h) * 0.15)),
    foot = quick ? 50 : Math.max(10, h * 0.16),
    ground = h - foot,
    cx = w * (small ? 0.68 : 0.76),
    y = (small ? h * 0.5 : h * 0.24) + (ground - h * (small ? 0.42 : 0.2)) * (1 - v.left),
    k = Math.min(1, h / 156);
  const sky = svg(
    w,
    h,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${x.s1}"/><stop offset=".7" stop-color="${x.s3}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${f1(cx)}" cy="${f1(y)}" r="${f1(R * 1.42)}" fill="${sun}" opacity=".3"/><circle cx="${f1(cx)}" cy="${f1(y)}" r="${f1(R)}" fill="${sun}"/><path d="M0 ${ground - 12 * k}Q${w * 0.2} ${ground - 40 * k} ${w * 0.45} ${ground - 14 * k}T${w} ${ground - 24 * k}V${h}H0Z" fill="${x.h1}"/><path d="M0 ${ground}Q${w * 0.3} ${ground - 24 * k} ${w * 0.6} ${ground - 4 * k}T${w} ${ground - 8 * k}V${h}H0Z" fill="${x.h2}"/><path d="M0 ${ground + 10 * k}Q${w * 0.35} ${ground - 8 * k} ${w * 0.7} ${ground + 6 * k}T${w} ${ground + 2 * k}V${h}H0Z" fill="${x.h3}"/>`,
  );
  const add = flat && w >= 230,
    size = small ? fit(n, w - 14, 20, 11) : fit(n, w * (flat ? 0.4 : 0.62), flat ? 26 : h >= 260 ? 46 : 34),
    words = [
      text(n, size, x.hink, { bold: true }),
      (small ? h >= 90 : h >= 56) && text(w < 200 || flat ? word(v) : `${word(v)} of ${rs(v.limit)}`, small ? 11 : 13, x.hink),
    ];
  return stack(
    { w: 'fill', h: 'fill', bg: x.h3, r: Math.min(round(c), h / 2) },
    [
      sky,
      flat
        ? row({ w: 'fill', h: 'fill', px: 16, align: 'center' }, [
            col({ flex: 1 }, words, add ? HOME : ADD),
            add && plus(c, Math.min(46, h - 16), sun, best(sun, 0)),
          ])
        : col({ w: 'fill', h: 'fill', px: small ? 7 : 16, pt: small ? 6 : 10, pb: 10, justify: 'between' }, [
            col({ w: 'fill' }, words, quick ? HOME : ADD),
            quick &&
              row({ w: 'fill', gap: 8, align: 'center' }, [
                ...(habits(c.s, v.now, 1).length
                  ? [row({ flex: 1 }, [chips(c, w - 78, 36, mix(x.h3, x.low, 0.2), x.low)])]
                  : [row({ flex: 1 }, [])]),
                plus(c, 38, sun, best(sun, 0)),
              ]),
          ]),
    ],
    quick || add ? undefined : ADD,
    spoken(c),
  );
}
function poster(c: C): Node {
  const { v, w, h } = c,
    x = c.t.v,
    n = big(v),
    p = w < 112 ? 7 : 14,
    W = w - 2 * p,
    flat = h < 100 || (h < 134 && w >= 200),
    add = w >= 200,
    B = flat ? Math.min(46, h - 16) : 44,
    bar = Math.round(Math.max(6, Math.min(30, h * 0.09))),
    gauge = svg(
      W,
      bar,
      `<rect width="${W}" height="${bar}" fill="${mix(x.hero, x.hink, 0.16)}"/><rect width="${f1(W * v.left)}" height="${bar}" fill="${x.now}"/>`,
    ),
    room = W - (flat && add ? B + 12 : 0),
    s = fit(n, room, (h - 2 * p - bar) * (flat ? 0.6 : 0.48), 11);
  if (flat)
    return col({ w: 'fill', h: 'fill', bg: x.hero, px: p, justify: 'center', gap: 5 }, [
      row({ w: 'fill', align: 'center', justify: 'between' }, [
        row(
          { flex: 1, align: 'center', gap: 10 },
          [text(n, s, x.hink, { bold: true }), w >= 150 && text(word(v), 13, x.hink)],
          add ? HOME : ADD,
        ),
        add && plus(c, Math.min(B, h - bar - 20), x.now, best(x.now, 0)),
      ]),
      gauge,
    ]);
  const words =
    w < 112
      ? [text(word(v), 11, x.hink)]
      : [text(`${word(v)},`, 16, x.hink, { bold: true }), text(`of ${rs(v.limit)}`, 16, x.hink, { bold: true })];
  return col(
    { w: 'fill', h: 'fill', bg: x.hero, px: p, py: p - 2, justify: 'between' },
    [
      text(n, s, x.hink, { bold: true }),
      row({ w: 'fill', align: 'end' }, [
        col({ flex: 1 }, words.slice(0, h < 130 ? 1 : 2), add ? HOME : undefined),
        add && plus(c, B, x.now, best(x.now, 0)),
      ]),
      gauge,
    ],
    add ? undefined : ADD,
    spoken(c),
  );
}

const make = (
  id: string,
  look: string,
  name: string,
  about: string,
  cells: [number, number],
  draw: (c: C) => Node,
  size: [number, number] = [cells[0] === 4 ? 330 : 156, cells[1] === 3 ? 240 : cells[1] === 2 ? 156 : 72],
): Design => ({ id, look, name, about, cells, least: [1, 1], size, draw });
const simple = (p: Plan) => (c: C) => plan(c, p);
export const LOOK_WIDGETS: Design[] = [
  make('Sunset', 'sunset', 'Sunset', 'The sun goes down as you spend', [4, 2], sunset),
  make('Dial', 'dial', 'Dial', 'The needle climbs as you spend', [2, 2], simple({ art: dial, on: 'end' })),
  make('MonthRing', 'ring', 'Month ring', 'A dot for each day, larger when it cost more', [2, 2], c =>
    c.w < 230 && c.h < c.w * 1.35 && c.h >= 100 && !(c.h < 134 && c.w >= c.h * 1.25)
      ? plan(c, { art: ring, bg: c.t.v.bg, ink: c.t.v.hink, on: 'center' })
      : plan(c, { art: ring, bg: c.t.v.bg, ink: c.t.v.gink }),
  ),
  make('ChaiGlass', 'chai', 'Chai glass', 'You drink the tea as you spend', [2, 2], simple({ art: chai, wide: 0.7 })),
  make('Metro', 'metro', 'Metro line', 'The train reaches payday, one station a day', [4, 2], simple({ art: metro, wide: 2.6 })),
  make('Battery', 'battery', 'Battery', 'Ten cells for the day', [2, 2], simple({ art: battery, wide: 2.2 })),
  make('Month', 'calendar', 'Calendar', 'A stronger square is a costlier day', [4, 3], simple({ art: calendar, wide: 3.4 })),
  make('Moon', 'moon', 'Moon', 'A full moon when nothing is spent', [2, 2], simple({ art: moon, wide: 1.5 })),
  make('Trail', 'trail', 'Trail', 'Your month as a climb to the flag', [4, 2], simple({ art: trail, wide: 2.4 })),
  make('Coins', 'coins', 'Coin stacks', 'Eighteen coins for the day', [4, 2], simple({ art: coins, wide: 2.3 })),
  make('Poster', 'poster', 'Poster', 'The number as large as it goes', [2, 2], poster),
  make('Garden', 'garden', 'Garden', 'A green leaf for each day within its amount', [4, 2], simple({ art: garden, wide: 2.6 })),
  make('Tree', 'soft', 'Soft 3D tree', 'Leaves dry through the day as you spend', [2, 3], simple({ art: tree('soft'), ground: true })),
  make(
    'GlossyTree',
    'glossy',
    'Glossy garden tree',
    'Leaves dry through the day as you spend',
    [2, 3],
    simple({ art: tree('glossy'), ground: true }),
  ),
  make(
    'PaperTree',
    'paper',
    'Paper craft tree',
    'Leaves dry through the day as you spend',
    [2, 3],
    simple({ art: tree('paper'), ground: true, wide: 1.6, bg: '#ffb91d', ink: best('#ffb91d') }),
  ),
  make(
    'LayeredTree',
    'layered',
    'Layered paper tree',
    'Leaves dry through the day as you spend',
    [2, 3],
    simple({ art: tree('layered'), ground: true, wide: 1.6, bg: '#afdab1', ink: best('#afdab1') }),
  ),
];

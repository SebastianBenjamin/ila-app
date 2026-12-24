// A look is a design (fonts, corners, icons, Today picture). A palette is three colours, and the rest is worked out here so text always stays readable.
import type { Design } from '../core/model';
import data from './looks.json';
export type Vars = {
  bg: string;
  gink: string;
  gdim: string;
  card: string;
  hi: string;
  ink: string;
  dim: string;
  acc: string;
  on: string;
  link: string;
  line: string;
  field: string;
  hero: string;
  hink: string;
  bar: string;
  soon: string;
  now: string;
  nav: string;
  undo: string;
  leaf: string;
  open: string;
  low: string;
  foot: string;
  s1: string;
  s2: string;
  s3: string;
  sun: string;
  h1: string;
  h2: string;
  h3: string;
  dark: boolean;
};
export type Palette = { id: string; name: string; colors: string[]; vars?: Partial<Vars> };
export type Look = {
  id: string;
  name: string;
  about: string;
  font: string;
  weight: number;
  r: number;
  rs: number;
  pill: number;
  icons: string;
  nav: string;
  enter: [string, number, number];
  drift: string;
  seeds: string[];
  palettes: Palette[];
};
export const LOOKS = data as unknown as Look[];
export const TREES = ['soft', 'glossy', 'paper', 'layered'];
export const isTree = (id: string) => TREES.includes(id);

const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = (v: number[]) =>
  '#' +
  v
    .map(x =>
      Math.max(0, Math.min(255, Math.round(x)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const mix = (a: string, b: string, t: number) => {
  const p = rgb(a),
    q = rgb(b);
  return hex(p.map((x, i) => x + (q[i] - x) * t));
};
export const lum = (h: string) => {
  const v = rgb(h).map(x => ((x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
export const contrast = (a: string, b: string) => {
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
// The better of black and white, softened towards the ground only while it stays readable.
export const best = (g: string, soft = 0.1) => {
  const e = contrast('#ffffff', g) > contrast('#0c0c0e', g) ? '#ffffff' : '#0c0c0e',
    s = mix(e, g, soft);
  return contrast(s, g) >= 7 ? s : e;
};
// A colour moved towards another one until it reads on its ground.
export const reads = (c: string, g: string, to: string, n: number) => {
  for (let i = 0; i <= 20; i++) {
    const x = mix(c, to, i / 20);
    if (contrast(x, g) >= n) return x;
  }
  return to;
};
export const alpha = (h: string, a: number) => {
  const [r, g, b] = rgb(h);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

function derive(id: string, [bg, hero, acc]: string[], first: boolean): Vars {
  const gink = best(bg),
    dark = lum(gink) > 0.5;
  const card = dark
    ? mix(bg, lum(bg) > 0.14 ? '#000000' : '#ffffff', lum(bg) > 0.14 ? 0.14 : 0.08)
    : lum(bg) > 0.9
      ? lum(bg) > 0.97
        ? mix(bg, '#0c0c0e', 0.05)
        : '#ffffff'
      : mix(bg, '#ffffff', 0.75);
  const ink = best(card),
    hi = (() => {
      for (const w of [0.13, 0.1, 0.07]) {
        const x = mix(mix(card, hero, dark ? 0 : 0.06), ink, w);
        if (contrast(ink, x) >= 4.6) return x;
      }
      return mix(card, lum(ink) > 0.5 ? '#0c0c0e' : '#ffffff', 0.14);
    })();
  const nav = dark ? mix(bg, '#ffffff', 0.04) : lum(card) > 0.8 ? '#ffffff' : card,
    dim = reads(reads(mix(ink, card, 0.35), hi, ink, 4.6), nav, ink, 4.6),
    hink = best(hero);
  const v: Vars = {
    bg,
    gink,
    gdim: reads(mix(gink, bg, 0.3), bg, gink, 4.6),
    card,
    hi,
    ink,
    dim,
    acc,
    on: best(acc, 0),
    link: reads(acc, card, ink, 4.6),
    line: mix(card, ink, 0.16),
    field: contrast(ink, dark ? bg : '#ffffff') >= 4.5 ? (dark ? bg : '#ffffff') : card,
    hero,
    hink,
    bar: mix(hero, hink, 0.5),
    soon: mix(hero, hink, 0.4),
    now: reads(acc, hero, hink, 3),
    nav,
    undo: reads(acc, ink, card, 4.6),
    leaf: reads('#4fa866', hero, best(hero), 2.6),
    open: card,
    low: hink,
    foot: hink,
    s1: hero,
    s2: hero,
    s3: hero,
    sun: acc,
    h1: hero,
    h2: hero,
    h3: hero,
    dark,
  };
  if (id === 'ring')
    Object.assign(v, { bar: reads(mix(hero, gink, 0.25), bg, gink, 3.2), soon: mix(bg, gink, 0.4), now: reads(acc, bg, gink, 3) });
  if (id === 'sunset') {
    const k = best(hero, 0);
    let w = 0.5;
    while (w > 0 && contrast(k, mix(hero, acc, w)) < 4.6) w -= 0.05;
    const s2 = mix(hero, acc, Math.max(0, w)),
      h3 = mix(hero, '#0a0a12', 0.68),
      low = best(h3, 0.05);
    Object.assign(v, {
      s1: mix(hero, '#0a0a12', lum(k) > 0.5 ? 0.25 : 0),
      s2,
      s3: mix(hero, acc, 0.75),
      sun: lum(acc) < 0.25 ? acc : mix(acc, '#ffffff', 0.3),
      h1: mix(s2, h3, 0.35),
      h2: mix(s2, h3, 0.68),
      h3,
      low,
      hero: s2,
      hink: k,
      bar: reads(mix(acc, h3, 0.3), h3, low, 3),
      soon: mix(low, h3, 0.5),
      now: reads(acc, h3, low, 4.5),
    });
  }
  if (id === 'paper') v.foot = best(first ? '#a9c560' : mix(hero, acc, lum(hero) < 0.15 ? 0.25 : 0.38), 0);
  if (id === 'layered') v.foot = best(first ? '#4f9a64' : mix(hero, acc, 0.68), 0);
  return v;
}
export type Theme = { look: Look; v: Vars; palette: string; colors: string[]; first: boolean };
export function themeOf(d: Design, id = d.look): Theme {
  const look = LOOKS.find(l => l.id === id) ?? LOOKS[0],
    key = d.palettes[look.id] ?? look.palettes[0].id,
    own = key === 'own' ? d.own[look.id] : undefined;
  const p = look.palettes.find(x => x.id === key) ?? look.palettes[0],
    colors = own ?? p.colors,
    first = !own && p === look.palettes[0];
  let v = derive(look.id, colors, first);
  if (!own && p.vars) v = { ...v, ...p.vars, ...(look.id === 'sunset' ? { hero: p.vars.s2! } : {}), foot: p.vars.hink! };
  return { look, v, palette: own ? 'own' : p.id, colors, first };
}

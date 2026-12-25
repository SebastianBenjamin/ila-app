// A widget is described once with these few parts, then drawn by Android (android.tsx) or as a web preview (html.ts).
import type { Category } from '../core/model';
export type Tap =
  | { do: 'add'; name: string; amount: number; category: Category }
  | { do: 'pick'; category: Category }
  | { do: 'undo'; id: string }
  | { do: 'open'; path: string };
export type Size = number | 'fill';
export type Style = {
  w?: Size;
  h?: Size;
  flex?: number;
  bg?: string;
  r?: number;
  p?: number;
  px?: number;
  py?: number;
  pt?: number;
  pb?: number;
  pl?: number;
  pr?: number;
  mt?: number;
  gap?: number;
  align?: 'start' | 'center' | 'end';
  justify?: 'start' | 'center' | 'end' | 'between';
  border?: string;
};
export type Node =
  | { k: 'row' | 'col' | 'stack'; s: Style; c: Node[]; tap?: Tap; label?: string }
  | {
      k: 'text';
      t: string;
      size: number;
      color: string;
      bold?: boolean;
      align?: 'left' | 'center' | 'right';
      s?: Style;
      lines?: number;
      tap?: Tap;
    }
  | { k: 'svg'; svg: string; w: number; h: number }
  | { k: 'image'; name: string; w: number; h: number; r?: number };
type Kids = (Node | null | false | undefined)[];
const box =
  (k: 'row' | 'col' | 'stack') =>
  (s: Style, c: Kids, tap?: Tap, label?: string): Node => ({ k, s, c: c.filter(Boolean) as Node[], tap, label });
export const row = box('row'),
  col = box('col'),
  stack = box('stack');
export const text = (t: string, size: number, color: string, more: Partial<Extract<Node, { k: 'text' }>> = {}): Node => ({
  k: 'text',
  t,
  size,
  color,
  lines: 1,
  ...more,
});
export const svg = (w: number, h: number, body: string): Node => ({
  k: 'svg',
  w,
  h,
  svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`,
});

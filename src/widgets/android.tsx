// Draws a widget with the parts Android gives home screen widgets, and answers taps on it.
import React from 'react';
import {
  FlexWidget,
  ImageWidget,
  OverlapWidget,
  requestWidgetUpdate,
  SvgWidget,
  TextWidget,
  WidgetInfo,
  WidgetTaskHandlerProps,
} from 'react-native-android-widget';
import { dropSpend, quickSpend } from '../core/actions';
import { today } from '../core/dates';
import type { State } from '../core/model';
import { load, quiet } from '../store';
import { FONTS } from '../theme/fonts';
import { TREE_PICTURES } from '../ui/tree-pictures';
import { DESIGNS, drawWidget, themeFor } from './designs';
import type { Node, Size, Style, Tap } from './node';
const size = (n?: Size): 'match_parent' | number | undefined => (n === 'fill' ? 'match_parent' : n),
  place = { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' } as const,
  clean = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
const common = (s: Style = {}) =>
  clean({
    width: size(s.w),
    height: size(s.h),
    flex: s.flex,
    backgroundColor: s.bg as `#${string}` | undefined,
    borderRadius: s.r,
    borderWidth: s.border ? 1.5 : undefined,
    borderColor: s.border as `#${string}` | undefined,
    marginTop: s.mt,
    paddingTop: s.pt ?? s.py ?? s.p,
    paddingBottom: s.pb ?? s.py ?? s.p,
    paddingLeft: s.pl ?? s.px ?? s.p,
    paddingRight: s.pr ?? s.px ?? s.p,
  });
// "add" opens the small quick add window. It has its own address, so the full app does not come up.
const click = (t?: Tap): object =>
  !t
    ? {}
    : t.do === 'open'
      ? { clickAction: 'OPEN_URI', clickActionData: { uri: t.path === 'add' ? 'moneyapp-quick://add' : `moneyapp://${t.path}` } }
      : { clickAction: t.do.toUpperCase(), clickActionData: { ...t } };
function draw(n: Node, font: { regular: string; bold: string }, key: number, inRow: boolean): React.JSX.Element {
  if (n.k === 'text' && n.s?.flex)
    return (
      <FlexWidget key={key} style={{ flex: n.s.flex, width: 0, flexDirection: 'column' }}>
        {draw({ ...n, s: { ...n.s, flex: undefined, w: 'fill' } }, font, 0, false)}
      </FlexWidget>
    );
  if (n.k === 'text')
    return (
      <TextWidget
        key={key}
        text={n.t}
        maxLines={n.lines ?? 1}
        truncate="END"
        allowFontScaling={false}
        {...click(n.tap)}
        style={{
          ...common(n.s),
          fontSize: n.size,
          color: n.color as `#${string}`,
          fontFamily: n.bold ? font.bold : font.regular,
          textAlign: n.align ?? 'left',
        }}
      />
    );
  if (n.k === 'svg') return <SvgWidget key={key} svg={n.svg} style={{ width: n.w, height: n.h }} />;
  if (n.k === 'image')
    return (
      <ImageWidget
        key={key}
        image={TREE_PICTURES[n.name] as number}
        imageWidth={Math.round(n.w)}
        imageHeight={Math.round(n.h)}
        radius={n.r}
      />
    );
  const kids = n.c.map((c, i) => draw(c, font, i, n.k === 'row')),
    base = common(n.s),
    label = n.label ? { accessibilityLabel: n.label } : {};
  if (n.k === 'stack')
    return (
      <OverlapWidget key={key} {...click(n.tap)} {...label} style={base}>
        {n.c.map((c, i) => (
          <FlexWidget key={i} style={{ width: 'match_parent', height: 'match_parent', alignItems: 'center', justifyContent: 'center' }}>
            {draw(c, font, 0, false)}
          </FlexWidget>
        ))}
      </OverlapWidget>
    );
  // Android needs the shared side of a flexible part spelled out.
  if (n.s.flex) {
    if (inRow) base.width ??= 0;
    else base.height ??= 0;
  }
  return (
    <FlexWidget
      key={key}
      {...click(n.tap)}
      {...label}
      style={{
        ...base,
        flexDirection: n.k === 'row' ? 'row' : 'column',
        overflow: 'hidden',
        ...(n.s.gap ? { flexGap: n.s.gap } : {}),
        ...(n.s.align ? { alignItems: place[n.s.align] } : {}),
        ...(n.s.justify ? { justifyContent: place[n.s.justify] } : {}),
      }}
    >
      {kids}
    </FlexWidget>
  );
}
export function widget(s: State, info: Pick<WidgetInfo, 'widgetName' | 'width' | 'height'>) {
  const t = themeFor(info.widgetName, s),
    w = info.width,
    h = info.height;
  const body = s.ready
    ? drawWidget(info.widgetName, s, today(), t, w, h)
    : ({
        k: 'col',
        s: { w: 'fill', h: 'fill', bg: t.v.card, r: 24, align: 'center', justify: 'center', p: w < 112 ? 6 : 12 },
        c: [{ k: 'text', t: 'Open Ila to start', size: w < 112 ? 11 : 14, lines: 2, align: 'center', color: t.v.ink }],
        tap: { do: 'open', path: '' },
      } as Node);
  return draw(body, FONTS[t.look.id], 0, false);
}
export async function onWidget({ widgetInfo, widgetAction, clickAction, clickActionData: d, renderWidget }: WidgetTaskHandlerProps) {
  if (widgetAction === 'WIDGET_DELETED') return;
  if (widgetAction === 'WIDGET_CLICK') {
    if (clickAction === 'ADD' && d) quiet(s => quickSpend(s, today(), String(d.name), Number(d.amount), d.category as never));
    if (clickAction === 'UNDO' && d) quiet(s => dropSpend(s, String(d.id)));
    if (clickAction === 'PICK' && d) quiet(s => ({ ...s, widget: { ...s.widget, category: d.category as never } }));
  }
  renderWidget(widget(load(), widgetInfo));
  if (widgetAction === 'WIDGET_CLICK') await refresh();
}
// Every widget on the home screen shows the same day, so all of them are drawn again after a change.
export const refresh = async () => {
  for (const d of DESIGNS)
    await requestWidgetUpdate({ widgetName: d.id, renderWidget: info => widget(load(), info), widgetNotFound: () => {} }).catch(() => {});
};

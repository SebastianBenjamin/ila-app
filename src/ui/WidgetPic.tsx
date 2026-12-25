// A picture of a widget inside the app, drawn from the same description as the real one.
import React from 'react';
import { Image, Text, View, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { DESIGNS, drawWidget, themeFor } from '../widgets/designs';
import { FONTS } from '../theme/fonts';
import type { Node, Style } from '../widgets/node';
import { TREE_PICTURES } from './tree-pictures';
import { useApp } from './use';
const place = { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' } as const;
const box = (s: Style = {}): ViewStyle => ({
  width: s.w === 'fill' ? '100%' : s.w,
  height: s.h === 'fill' ? '100%' : s.h,
  ...(s.flex ? { flex: s.flex } : {}),
  backgroundColor: s.bg,
  borderRadius: s.r,
  borderWidth: s.border ? 1.5 : 0,
  borderColor: s.border,
  gap: s.gap,
  alignItems: s.align && (place[s.align] as 'center'),
  justifyContent: s.justify && place[s.justify],
  paddingTop: s.pt ?? s.py ?? s.p,
  paddingBottom: s.pb ?? s.py ?? s.p,
  paddingLeft: s.pl ?? s.px ?? s.p,
  paddingRight: s.pr ?? s.px ?? s.p,
});
function draw(n: Node, f: { regular: string; bold: string }, k: number, over = false): React.ReactNode {
  if (n.k === 'text')
    return (
      <Text
        key={k}
        numberOfLines={n.lines ?? 1}
        style={[
          { fontFamily: n.bold ? f.bold : f.regular, fontSize: n.size, lineHeight: n.size * 1.25, color: n.color, textAlign: n.align },
          n.s && box(n.s),
        ]}
      >
        {n.t}
      </Text>
    );
  const abs = over ? ({ position: 'absolute', alignSelf: 'center' } as const) : null;
  if (n.k === 'svg')
    return (
      <View key={k} style={abs}>
        <SvgXml xml={n.svg} width={n.w} height={n.h} />
      </View>
    );
  if (n.k === 'image')
    return <Image key={k} source={TREE_PICTURES[n.name] as number} style={{ width: n.w, height: n.h, borderRadius: n.r }} />;
  return (
    <View
      key={k}
      style={[
        box(n.s),
        { flexDirection: n.k === 'row' ? 'row' : 'column', overflow: 'hidden' },
        over && { position: 'absolute', left: 0, top: 0 },
      ]}
    >
      {n.c.map((c, i) => draw(c, f, i, n.k === 'stack'))}
    </View>
  );
}
export function WidgetPic({ id, width }: { id: string; width: number }) {
  const { s, now } = useApp(),
    t = themeFor(id, s),
    d = DESIGNS.find(x => x.id === id)!,
    w = Math.min(width, d.size[0]);
  return (
    <View pointerEvents="none" style={{ width: w, height: d.size[1] }}>
      {draw(drawWidget(id, s, now, t, w, d.size[1]), FONTS[t.look.id], 0)}
    </View>
  );
}

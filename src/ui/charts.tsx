import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { rs } from '../core/calc';
import { Card, css, T, Tap } from './kit';
import { useFollow } from './motion';
import { useApp } from './use';
import { mix } from '../theme/theme';

export type Col = { x: string; v: number; w?: number; on?: boolean; soon?: boolean; tip: string };
const AnimatedPath = Animated.createAnimatedComponent(Path);
export function Chart({
  title,
  sub,
  i,
  table,
  children,
}: {
  title: string;
  sub: string;
  i: number;
  table: string[][];
  children: (tip: (t: string) => void) => React.ReactNode;
}) {
  const [tip, setTip] = useState(''),
    [open, setOpen] = useState(false),
    { c } = useApp();
  return (
    <Card i={i}>
      <T b size={18} accessibilityRole="header">
        {title}
      </T>
      <T size={14} dim style={{ marginBottom: 10 }} accessibilityLiveRegion="polite">
        {tip || sub}
      </T>
      {children(setTip)}
      <Tap onPress={() => setOpen(!open)} style={{ marginTop: 6 }}>
        <T size={14} color={c.link}>
          {open ? 'Hide the table' : 'Show as a table'}
        </T>
      </Tap>
      {open &&
        table.map((r, k) => (
          <View key={k} style={[css.row, { gap: 8, paddingVertical: 6, borderTopWidth: 1, borderColor: c.line }]}>
            {r.map((x, j) => (
              <T key={j} size={14} b={!k} style={{ flex: j ? 1 : 1.3, textAlign: j ? 'right' : 'left' }}>
                {x}
              </T>
            ))}
          </View>
        ))}
    </Card>
  );
}
function Column({ h, color, dashed }: { h: number; color: string; dashed?: string }) {
  const y = useFollow(h, 0, 700),
    a = useAnimatedStyle(() => ({ height: `${y.value * 100}%` }));
  return (
    <Animated.View
      style={[
        {
          flex: 1,
          maxWidth: 24,
          minHeight: 2,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
          backgroundColor: dashed ? 'transparent' : color,
        },
        dashed ? { borderWidth: 1.5, borderBottomWidth: 0, borderColor: dashed, borderStyle: 'dashed' } : null,
        a,
      ]}
    />
  );
}
// One series, or two side by side. The chosen or most important column is stronger.
export function Columns({ data, tip, every = 1 }: { data: Col[]; tip: (t: string) => void; every?: number }) {
  const { c } = useApp(),
    top = Math.max(1, ...data.flatMap(d => [d.v, d.w ?? 0])) * 1.05,
    soft = mix(c.link, c.card, 0.5),
    pair = data[0]?.w !== undefined,
    [sel, setSel] = useState(-1);
  return (
    <View>
      <View style={{ flexDirection: 'row', height: 150, gap: 2, borderBottomWidth: 1, borderColor: c.line }}>
        {data.map((d, i) => (
          <Tap
            key={i}
            label={d.tip}
            onPress={() => {
              setSel(i);
              tip(d.tip);
            }}
            style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}
          >
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, paddingHorizontal: 1 }}>
              <Column h={d.v / top} color={pair || d.on || sel === i ? c.link : soft} dashed={d.soon ? c.dim : undefined} />
              {pair && <Column h={(d.w ?? 0) / top} color={soft} />}
            </View>
          </Tap>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 2, marginTop: 6 }}>
        {data.map((d, i) => (
          <T key={i} size={13} b={d.on} dim={!d.on} lines={1} style={{ flex: 1, textAlign: 'center' }}>
            {i % every ? '' : d.x}
          </T>
        ))}
      </View>
    </View>
  );
}
export function Bars({ data, max }: { data: { x: string; v: number; before?: number; end?: string }[]; max?: number }) {
  const { c } = useApp(),
    top = max ?? Math.max(1, ...data.flatMap(d => [d.v, d.before ?? 0]));
  return (
    <View style={{ gap: 12 }}>
      {data.map(d => (
        <View key={d.x}>
          <View style={css.row}>
            <T size={15} style={{ flex: 1 }}>
              {d.x}
            </T>
            <T size={15} b>
              {d.end ?? rs(d.v)}
            </T>
          </View>
          <Track v={d.v / top} mark={d.before ? d.before / top : undefined} color={c.link} back={c.hi} ink={c.ink} />
        </View>
      ))}
    </View>
  );
}
function Track({ v, mark, color, back, ink }: { v: number; mark?: number; color: string; back: string; ink: string }) {
  const x = useFollow(Math.min(1, v), 0, 800),
    a = useAnimatedStyle(() => ({ width: `${x.value * 100}%` }));
  return (
    <View style={{ height: 12, borderRadius: 4, backgroundColor: back, marginTop: 5 }}>
      <Animated.View style={[{ height: 12, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: color }, a]} />
      {mark !== undefined && (
        <View
          style={{
            position: 'absolute',
            top: -4,
            width: 3,
            height: 20,
            borderRadius: 2,
            left: `${Math.min(99, mark * 100)}%`,
            backgroundColor: ink,
          }}
        />
      )}
    </View>
  );
}
export const Legend = ({ items }: { items: [string, string][] }) => (
  <View style={[css.wrap, { marginTop: 10, gap: 16 }]}>
    {items.map(([color, t]) => (
      <View key={t} style={[css.row, { gap: 6 }]}>
        <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: color }} />
        <T size={14} dim>
          {t}
        </T>
      </View>
    ))}
  </View>
);
// The running total of this month, against the month before. Slide a finger along it to read a day.
export function RunLine({ now, before, tip }: { now: (number | null)[]; before: number[] | null; tip: (t: string) => void }) {
  const { c } = useApp(),
    [w, setW] = useState(320),
    [at, setAt] = useState<number | null>(null),
    n = Math.max(now.length, before?.length ?? 0),
    top = Math.max(1, ...now.map(x => x ?? 0), ...(before ?? [])) * 1.08,
    soft = mix(c.link, c.card, 0.5);
  const X = (i: number) => 5 + (i / Math.max(1, n - 1)) * (w - 10),
    Y = (v: number) => 146 - (v / top) * 138,
    path = (l: (number | null)[]) =>
      l
        .flatMap((v, i) => (v === null ? [] : [`${X(i).toFixed(1)} ${Y(v).toFixed(1)}`]))
        .map((p, i) => (i ? 'L' : 'M') + p)
        .join(''),
    last = now.filter(v => v !== null).length - 1;
  const p = useFollow(1, 0, 1200),
    len = w * 1.7,
    line = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }), [len]);
  const read = (x: number) => {
    const i = Math.max(0, Math.min(n - 1, Math.round(((x - 5) / (w - 10)) * (n - 1))));
    setAt(i);
    tip(`Day ${i + 1}: ${now[i] == null ? 'still to come' : rs(now[i]!)}${before?.[i] == null ? '' : `, month before ${rs(before[i])}`}`);
  };
  return (
    <View
      onLayout={e => setW(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => true}
      onResponderGrant={e => read(e.nativeEvent.locationX)}
      onResponderMove={e => read(e.nativeEvent.locationX)}
    >
      <Svg width={w} height={152} pointerEvents="none">
        <Path d={`M0 146H${w}`} stroke={c.line} />
        {before && <Path d={path(before)} fill="none" stroke={soft} strokeWidth={2.5} strokeLinejoin="round" />}
        {last >= 0 && (
          <>
            <AnimatedPath
              animatedProps={line}
              strokeDasharray={[len, len]}
              d={path(now)}
              fill="none"
              stroke={c.link}
              strokeWidth={3}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <Circle cx={X(last)} cy={Y(now[last]!)} r={5} fill={c.link} stroke={c.card} strokeWidth={2} />
          </>
        )}
        {at !== null && <Path d={`M${X(at)} 4V146`} stroke={c.ink} strokeOpacity={0.5} />}
      </Svg>
      <View style={css.row}>
        <T size={13} dim style={{ flex: 1 }}>
          Day 1
        </T>
        <T size={13} dim>
          Day {n}
        </T>
      </View>
      {before && (
        <Legend
          items={[
            [c.link, 'This month'],
            [soft, 'Month before'],
          ]}
        />
      )}
    </View>
  );
}

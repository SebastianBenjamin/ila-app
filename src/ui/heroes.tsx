// The Today picture of each look. All of them carry the same numbers.
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, Keyboard, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedProps, useAnimatedStyle, SharedValue } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { rs, sum } from '../core/calc';
import { long, periodStart, range, short, utc, WEEK, weekday } from '../core/dates';
import { isTree, mix } from '../theme/theme';
import { Count, css, T, Tap } from './kit';
import { Enter, useFollow, useMotion, useSlow, useStage } from './motion';
import { TreeFrame } from './TreeFrame';
import { TREE_PICTURES } from './tree-pictures';
import { App, useApp } from './use';

const APath = Animated.createAnimatedComponent(Path),
  ACircle = Animated.createAnimatedComponent(Circle),
  ARect = Animated.createAnimatedComponent(Rect),
  AG = Animated.createAnimatedComponent(G);
type P = { a: App; pick: number; onPick: (d: number) => void; left: SharedValue<number> };
const word = (a: App) => (a.v.rest < 0 ? 'Over today' : 'Left today');
const Set = ({ color }: { color: string }) => (
  <Tap onPress={() => router.push('/budgets')} style={{ marginVertical: -10 }}>
    <T size={14} color={color} style={{ textDecorationLine: 'underline' }}>
      Set daily amount
    </T>
  </Tap>
);
const Top = ({ text, color }: { text: string; color: string }) => (
  <View style={css.row}>
    <T color={color} style={{ flex: 1 }}>
      {text}
    </T>
    <Set color={color} />
  </View>
);
const Big = ({ a, size = 68, color }: { a: App; size?: number; color?: string }) => (
  <Count n={Math.abs(a.v.rest)} size={size} color={color ?? a.c.hink} />
);
const spare = (a: App) =>
  !a.v.own
    ? `${rs(a.v.free)} until ${short(a.v.end + 1)}`
    : `${rs(Math.abs(a.v.spare))} ${a.v.spare < 0 ? 'short this month' : 'spare for bigger buys'}`;
const told = (a: App, d: number) =>
  d > a.v.index
    ? `${short(a.v.start + d)}: up to ${rs(a.v.limitOn(a.v.start + d))}`
    : `${d === a.v.index ? 'Today' : short(a.v.start + d)}: ${rs(a.v.days[d])} spent`;
const pathOf = (l: number[][]) => 'M' + l.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L');

function DayBars({ a, pick, onPick, color }: P & { color: string }) {
  const { c, v } = a;
  return (
    <View style={{ marginTop: 14 }}>
      <View style={{ flexDirection: 'row', height: 72, gap: 3 }}>
        {v.days.map((x, d) => {
          const soon = d > v.index;
          return (
            <Tap
              key={d}
              label={told(a, d)}
              onPress={() => onPick(d)}
              style={{ flex: 1, minHeight: 0, height: 72, justifyContent: 'flex-end' }}
            >
              <Grown i={d}>
                <View
                  style={{
                    height: Math.max(3, ((soon ? v.limitOn(v.start + d) : x) / v.max) * 70),
                    borderRadius: 3,
                    backgroundColor: soon ? 'transparent' : d === v.index ? c.now : c.bar,
                    borderWidth: soon || d === pick ? 1 : 0,
                    borderStyle: soon ? 'dashed' : 'solid',
                    borderColor: d === pick ? c.now : c.soon,
                  }}
                />
              </Grown>
            </Tap>
          );
        })}
      </View>
      <View style={[css.row, { marginTop: 8, justifyContent: 'space-between' }]}>
        <T size={13} color={color}>
          {short(v.start)}
        </T>
        <T size={13} b color={color}>
          {told(a, pick)}
        </T>
        <T size={13} color={color}>
          {short(v.end)}
        </T>
      </View>
    </View>
  );
}
function Grown({ i, children }: { i: number; children: React.ReactNode }) {
  const { run } = useStage(),
    s = useAnimatedStyle(() => ({
      transform: [{ scaleY: interpolate(run.value, [200 + i * 16, 620 + i * 16], [0.01, 1], Extrapolation.CLAMP) }],
    }));
  return <Animated.View style={[{ transformOrigin: 'bottom' }, s]}>{children}</Animated.View>;
}

function Sunset(p: P) {
  const { c } = p.a,
    [w, setW] = useState(358),
    slow = useSlow(3500),
    y = (l: number, s: number) => {
      'worklet';
      return 118 + (1 - l) * 118 - 5 * s;
    };
  const sun = useAnimatedProps(() => ({ cy: y(p.left.value, slow.value) })),
    glow = useAnimatedProps(() => ({ cy: y(p.left.value, slow.value), opacity: 0.16 + 0.14 * slow.value }));
  return (
    <View style={{ backgroundColor: c.h3 }} onLayout={e => setW(e.nativeEvent.layout.width)}>
      <Svg width={w} height={(w * 262) / 358} viewBox="0 0 358 262">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.s1} />
            <Stop offset="0.55" stopColor={c.s2} />
            <Stop offset="1" stopColor={c.s3} />
          </LinearGradient>
        </Defs>
        <Rect width={358} height={262} fill="url(#sky)" />
        <ACircle animatedProps={glow} cx={276} r={58} fill={c.sun} />
        <ACircle animatedProps={sun} cx={276} r={38} fill={c.sun} />
        <Path d="M0 196C50 168 96 176 140 192S240 176 292 186S344 178 358 172V262H0Z" fill={c.h1} />
        <Path d="M0 214C60 196 110 214 170 208S290 196 358 212V262H0Z" fill={c.h2} />
        <Path d="M0 238C70 220 130 238 200 232S310 224 358 236V263H0Z" fill={c.h3} />
      </Svg>
      <View style={{ position: 'absolute', left: 18, right: 18, top: 18 }}>
        <Top text={long(p.a.now)} color={c.hink} />
        <Big a={p.a} />
        <T color={c.hink}>
          {word(p.a).toLowerCase()} of {rs(p.a.v.limit)}
        </T>
      </View>
      <View style={{ paddingHorizontal: 18, paddingBottom: 16, paddingTop: 4 }}>
        <T color={c.low}>{spare(p.a)}</T>
        <DayBars {...p} color={c.low} />
      </View>
    </View>
  );
}
function Dial(p: P) {
  const { c, v } = p.a,
    slow = useSlow(2200),
    P2 = (d: number, q: number) => {
      const t = ((d - 90) * Math.PI) / 180;
      return [160 + q * Math.cos(t), 150 + q * Math.sin(t)];
    },
    arc = (x: number, y: number, q: number) => `M${P2(x, q)}A${q} ${q} 0 ${y - x > 180 ? 1 : 0} 1 ${P2(y, q)}`;
  const over = v.limit && v.rest < 0 ? 0.06 : 0,
    needle = useAnimatedProps(() => {
      const t = ((-120 + Math.min(1.06, 1 - p.left.value + over) * 240 + (slow.value - 0.5) * 2.4 - 90) * Math.PI) / 180,
        x = Math.cos(t),
        y = Math.sin(t);
      return {
        d: `M${160 - 18 * x - 5 * y} ${150 - 18 * y + 5 * x}L${160 + 104 * x - 1.5 * y} ${150 + 104 * y + 1.5 * x}L${160 + 104 * x + 1.5 * y} ${150 + 104 * y - 1.5 * x}L${160 - 18 * x + 5 * y} ${150 - 18 * y - 5 * x}Z`,
      };
    }, [over]);
  return (
    <View style={css2.pad}>
      <View style={css.row}>
        <T color={c.hink} style={{ flex: 1 }}>
          Spent today, in rupees
        </T>
        <Set color={c.hink} />
      </View>
      <Svg width="100%" height={236} viewBox="0 0 320 240">
        <Path d={arc(-120, 120, 140)} fill="none" stroke={c.hink} strokeWidth={3} />
        <Path d={arc(72, 120, 134)} fill="none" stroke={c.now} strokeWidth={8} />
        {range(0, 20).map(i => {
          const m = i % 5 === 0,
            g = -120 + i * 12,
            [x, y] = P2(g, 91);
          return (
            <G key={i}>
              <Path d={`M${P2(g, 128)}L${P2(g, m ? 110 : 118)}`} stroke={i >= 16 ? c.now : c.hink} strokeWidth={m ? 4 : 2} />
              {m && (
                <SvgText x={x} y={y + 5} textAnchor="middle" fontSize={15} fontWeight="600" fill={c.hink}>
                  {Math.round((v.limit * i) / 20)}
                </SvgText>
              )}
            </G>
          );
        })}
        <APath animatedProps={needle} fill={c.now} />
        <Circle cx={160} cy={150} r={15} fill={c.hink} />
        <Circle cx={160} cy={150} r={5} fill={c.hero} />
      </Svg>
      <View style={{ alignItems: 'center', marginTop: -58 }}>
        <Big a={p.a} size={54} />
        <T color={c.hink}>
          {word(p.a).toLowerCase()}. {spare(p.a)}.
        </T>
      </View>
      <DayBars {...p} color={c.hink} />
    </View>
  );
}
function Ring(p: P) {
  const { c, v } = p.a,
    slow = useSlow(1800),
    turn = useSlow(24000, false),
    { run } = useStage(),
    n = v.days.length,
    [w, setW] = useState(340);
  const badge = useAnimatedStyle(() => ({
      transform: [{ rotate: `${30 * turn.value}deg` }, { scale: interpolate(run.value, [0, 700], [0.7, 1], Extrapolation.CLAMP) }],
    })),
    now = useAnimatedProps(() => ({ r: 11 + 2.5 * slow.value }));
  let s = '';
  for (let i = 0; i <= 144; i++) {
    const t = (i / 144) * 2 * Math.PI,
      q = 118 + 7 * Math.cos(12 * t);
    s += (i ? 'L' : 'M') + (175 + q * Math.sin(t)).toFixed(1) + ' ' + (175 - q * Math.cos(t)).toFixed(1);
  }
  const at = (d: number) => {
    const t = ((d / n) * 360 - 90) * (Math.PI / 180);
    return [175 + 154 * Math.cos(t), 175 + 154 * Math.sin(t)];
  };
  return (
    <View style={{ alignItems: 'center' }} onLayout={e => setW(Math.min(350, e.nativeEvent.layout.width))}>
      <View style={{ width: w, height: w }}>
        <Animated.View style={[{ position: 'absolute', width: w, height: w }, badge]}>
          <Svg width={w} height={w} viewBox="0 0 350 350">
            <Path d={s + 'Z'} fill={c.hero} />
          </Svg>
        </Animated.View>
        <Svg style={{ position: 'absolute' }} width={w} height={w} viewBox="0 0 350 350">
          {v.days.map((x, d) => {
            const [X, Y] = at(d);
            return (
              <Dot key={d} d={d} onPress={() => p.onPick(d)} x={X} y={Y}>
                {d === p.pick && <Circle cx={X} cy={Y} r={16} fill="none" stroke={c.gink} strokeWidth={2} />}
                {d === v.index ? (
                  <ACircle animatedProps={now} cx={X} cy={Y} fill={c.now} stroke={c.gink} strokeWidth={3} />
                ) : d > v.index ? (
                  <Circle cx={X} cy={Y} r={5} fill={c.open} stroke={c.soon} strokeWidth={2} />
                ) : (
                  <Circle cx={X} cy={Y} r={4 + 9 * Math.sqrt(x / v.max)} fill={c.bar} />
                )}
              </Dot>
            );
          })}
        </Svg>
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <T color={c.hink}>{word(p.a)}</T>
          <Big a={p.a} size={58} />
          <T color={c.hink}>of {rs(v.limit)}</T>
        </View>
      </View>
      <T b color={c.gink} style={{ marginTop: 10 }}>
        {p.pick === v.index ? `${v.daysLeft} days to payday, counting today` : told(p.a, p.pick)}
      </T>
      <T color={c.gink}>{spare(p.a)}</T>
      <View style={{ marginTop: 14 }}>
        <Set color={c.gink} />
      </View>
    </View>
  );
}
function Dot({ d, x, y, onPress, children }: { d: number; x: number; y: number; onPress: () => void; children: React.ReactNode }) {
  const { run } = useStage(),
    a = useAnimatedProps(() => ({ opacity: interpolate(run.value, [d * 32, d * 32 + 260], [0, 1], Extrapolation.CLAMP) }));
  return (
    <AG animatedProps={a} onPress={onPress}>
      <Circle cx={x} cy={y} r={16} fill="transparent" />
      {children}
    </AG>
  );
}
function Chai(p: P) {
  const { c } = p.a,
    flow = useSlow(6000, false),
    warm = useSlow(2600, false),
    top = (l: number, f: number) => {
      'worklet';
      const y = 196 - l * 150;
      let d = `M${-104 + 52 * f} ${y}q13 -3.5 26 0`;
      for (let i = 0; i < 9; i++) d += 't26 0';
      return d + 'V260H-104Z';
    };
  const tea = useAnimatedProps(() => ({ d: top(p.left.value, flow.value) })),
    steam = useAnimatedProps(() => ({ opacity: p.left.value > 0.05 ? 0.5 * Math.sin(Math.PI * warm.value) : 0 })),
    glass = 'M14 40H116L102 200Q101 206 95 206H35Q29 206 28 200Z';
  return (
    <View style={css2.pad}>
      <Top text={long(p.a.now)} color={c.hink} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <T color={c.hink}>{word(p.a)}</T>
          <Big a={p.a} size={58} />
          <T color={c.hink}>of {rs(p.a.v.limit)}</T>
          <T color={c.hink} style={{ marginTop: 10 }}>
            {spare(p.a)}
          </T>
        </View>
        <Svg width={128} height={211} viewBox="0 0 130 214">
          <Defs>
            <ClipPath id="glass">
              <Path d={glass} />
            </ClipPath>
          </Defs>
          <APath
            animatedProps={steam}
            d="M48 30c-8-9 8-14 0-26M66 30c-8-9 8-14 0-26M84 30c-8-9 8-14 0-26"
            fill="none"
            stroke={c.hink}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <G clipPath="url(#glass)">
            <Rect width={130} height={214} fill={c.hink} opacity={0.12} />
            <APath animatedProps={tea} fill={c.now} />
            <Path d="M34 40L45 206M50 40L56 206M80 40L74 206M96 40L85 206" stroke={c.hero} strokeWidth={2.5} opacity={0.3} />
          </G>
          <Path d={glass} fill="none" stroke={c.hink} strokeWidth={4} strokeLinejoin="round" />
        </Svg>
      </View>
      <DayBars {...p} color={c.hink} />
    </View>
  );
}
function Metro(p: P) {
  const { c, v } = p.a,
    n = v.days.length,
    X = (i: number) => {
      const q = Math.floor(i / 8),
        k = i % 8;
      return 22 + (q % 2 ? 7 - k : k) * 45;
    },
    Y = (i: number) => 24 + Math.floor(i / 8) * 44,
    rows = Math.floor(n / 8);
  let all = `M${X(0)} ${Y(0)}`,
    done = all;
  for (let i = 1; i <= n; i++) {
    const o = X(i) > 180 ? 22 : -22;
    all += Y(i) !== Y(i - 1) ? `C${X(i) + o} ${Y(i - 1)} ${X(i) + o} ${Y(i)} ${X(i)} ${Y(i)}` : `L${X(i)} ${Y(i)}`;
    if (i === v.index) done = all;
  }
  const stops = range(0, n),
    xs = stops.map(X),
    ys = stops.map(Y),
    go = useFollow(v.index, 0, 1200),
    slow = useSlow(2000);
  // The moving values are handed in, so that Reanimated sees that the train depends on them.
  const block = (at: number, sway: number, dx: number, dy: number, w: number, h: number, r: number) => {
    'worklet';
    const x = interpolate(at, stops, xs) + dx + 4 * sway,
      y = interpolate(at, stops, ys) + dy;
    return {
      d: `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`,
    };
  };
  const body = useAnimatedProps(() => block(go.value, slow.value, -15, -12, 30, 24, 7)),
    w1 = useAnimatedProps(() => block(go.value, slow.value, -10, -7, 8, 8, 2)),
    w2 = useAnimatedProps(() => block(go.value, slow.value, 2, -7, 8, 8, 2));
  return (
    <View style={css2.pad}>
      <Top text={word(p.a)} color={c.hink} />
      <Big a={p.a} />
      <T color={c.hink}>
        of {rs(v.limit)}. {v.daysLeft} days to payday.
      </T>
      <Svg width="100%" height={44 * rows + 48} viewBox={`0 0 360 ${44 * rows + 48}`} style={{ marginTop: 12 }}>
        <Path d={all} fill="none" stroke={c.soon} strokeWidth={7} strokeLinecap="round" />
        <Path d={done} fill="none" stroke={c.now} strokeWidth={7} strokeLinecap="round" />
        {v.days.map((x, i) => {
          const over = i < v.index && x > v.limitOn(v.start + i);
          return (
            <G key={i} onPress={() => p.onPick(i)}>
              <Circle cx={X(i)} cy={Y(i)} r={20} fill="transparent" />
              <Circle
                cx={X(i)}
                cy={Y(i)}
                r={i === p.pick ? 9 : over ? 8 : 6}
                fill={over ? c.hink : c.hero}
                stroke={i < v.index ? c.now : c.soon}
                strokeWidth={3.5}
              />
            </G>
          );
        })}
        <APath animatedProps={body} fill={c.hink} />
        <APath animatedProps={w1} fill={c.hero} />
        <APath animatedProps={w2} fill={c.hero} />
        <Rect x={X(n) - 13} y={Y(n) - 13} width={26} height={26} rx={6} fill={c.now} />
        <Path d={`M${X(n) - 5} ${Y(n)}l4 4l7-8`} stroke={c.hero} strokeWidth={3} fill="none" />
      </Svg>
      <View style={[css.row, { justifyContent: 'space-between', gap: 10 }]}>
        <T size={14} b color={c.hink}>
          {told(p.a, p.pick)}
        </T>
        <T size={13} color={c.hink} style={{ flexShrink: 1, textAlign: 'right' }}>
          Filled: over that day’s amount
        </T>
      </View>
    </View>
  );
}
function Battery(p: P) {
  const { c, v } = p.a;
  return (
    <View style={css2.pad}>
      <Top text={word(p.a)} color={c.hink} />
      <Svg width="100%" height={116} viewBox="0 0 342 120" style={{ marginVertical: 10 }}>
        <Rect x={3} y={3} width={320} height={114} rx={14} fill="none" stroke={c.hink} strokeWidth={5} />
        <Rect x={328} y={40} width={11} height={40} rx={5} fill={c.hink} />
        {range(0, 9).map(i => (
          <Cell key={i} i={i} left={p.left} on={c.now} off={c.hink} />
        ))}
      </Svg>
      <View style={[css.row, { alignItems: 'flex-end' }]}>
        <View style={{ flex: 1 }}>
          <Big a={p.a} />
        </View>
        <T b size={24} color={c.hink} style={{ marginBottom: 12 }}>
          {Math.round(v.left * 100)}%
        </T>
      </View>
      <T color={c.hink}>
        of {rs(v.limit)}. {spare(p.a)}
      </T>
      <DayBars {...p} color={c.hink} />
    </View>
  );
}
function Cell({ i, left, on, off }: { i: number; left: SharedValue<number>; on: string; off: string }) {
  const slow = useSlow(2500, true, i * 180),
    a = useAnimatedProps(() => ({ opacity: Math.max(0, Math.min(1, left.value * 10 - i)) > 0.02 ? 1 - 0.35 * slow.value : 0 }));
  return (
    <G>
      <Rect x={14 + i * 30.4} y={14} width={25} height={92} rx={5} fill={off} opacity={0.13} />
      <ARect animatedProps={a} x={14 + i * 30.4} y={14} width={25} height={92} rx={5} fill={on} />
    </G>
  );
}
function Calendar(p: P) {
  const { c, v, t } = p.a,
    slow = useSlow(1800),
    a = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.09 * slow.value }] }));
  return (
    <View style={css2.pad}>
      <Top text={`${word(p.a)}, of ${rs(v.limit)}`} color={c.hink} />
      <Big a={p.a} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2 }}>
        {WEEK.map(x => (
          <T key={x} size={13} color={c.hink} style={css2.day}>
            {x}
          </T>
        ))}
        {range(0, weekday(v.start) - 1).map(i => (
          <View key={'e' + i} style={css2.day} />
        ))}
        {v.days.map((x, d) => {
          const q = d < v.index ? Math.min(1, 0.12 + (x / v.max) * 0.88) : 0,
            now = d === v.index;
          return (
            <Animated.View key={d} style={[css2.day, now && a]}>
              <Tap
                label={told(p.a, d)}
                onPress={() => p.onPick(d)}
                style={{
                  minHeight: 38,
                  alignItems: 'center',
                  borderRadius: Math.min(10, t.look.r),
                  backgroundColor: now ? c.hink : mix(c.hero, c.now, q),
                  borderWidth: d === p.pick ? 2.5 : d > v.index ? 1 : 0,
                  borderColor: d === p.pick ? c.hink : mix(c.hero, c.hink, 0.22),
                }}
              >
                <T size={15} b={d <= v.index} color={now || q > 0.55 ? c.hero : c.hink}>
                  {utc(v.start + d).getUTCDate()}
                </T>
              </Tap>
            </Animated.View>
          );
        })}
      </View>
      <View style={[css.row, { justifyContent: 'space-between', marginTop: 10 }]}>
        <T size={14} b color={c.hink}>
          {told(p.a, p.pick)}
        </T>
        <T size={14} color={c.hink}>
          {v.own ? `${rs(Math.abs(v.spare))} ${v.spare < 0 ? 'short' : 'spare'}` : `${rs(v.free)} left`}
        </T>
      </View>
    </View>
  );
}
const STARS = [
  [24, 40, 2],
  [64, 118, 1.5],
  [40, 190, 2.2],
  [92, 30, 1.4],
  [300, 34, 2],
  [326, 96, 1.5],
  [290, 176, 1.6],
  [334, 206, 2.2],
  [110, 214, 1.4],
  [258, 20, 1.3],
];
function Moon(p: P) {
  const { c } = p.a,
    slow = useSlow(5500),
    lit = useAnimatedProps(() => {
      const k = p.left.value,
        R = 84,
        x = R * Math.abs(2 * k - 1);
      return { d: k <= 0.004 ? 'M0 0' : `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${x} ${R} 0 0 ${k > 0.5 ? 1 : 0} 0 ${-R}Z` };
    }),
    tilt = useAnimatedStyle(() => ({ transform: [{ rotate: `${-18 + 5 * slow.value}deg` }, { scale: 1 + 0.025 * slow.value }] })),
    one = useAnimatedProps(() => ({ opacity: 0.2 + 0.6 * slow.value })),
    two = useAnimatedProps(() => ({ opacity: 0.8 - 0.6 * slow.value }));
  return (
    <View style={css2.pad}>
      <Top text={long(p.a.now)} color={c.hink} />
      <View style={{ height: 222, alignItems: 'center', justifyContent: 'center' }}>
        <Svg style={{ position: 'absolute' }} width="100%" height={222} viewBox="0 0 358 226">
          {STARS.map(([x, y, r], i) => (
            <ACircle key={i} animatedProps={i % 2 ? one : two} cx={x} cy={y} r={r} fill={c.hink} />
          ))}
        </Svg>
        <Animated.View style={tilt}>
          <Svg width={180} height={180} viewBox="-90 -90 180 180">
            <Circle r={84} fill={c.hink} opacity={0.1} />
            <APath animatedProps={lit} fill={c.now} />
            {p.a.v.left > 0.3 && (
              <G fill={c.hero} opacity={0.13}>
                <Circle cx={34} cy={-26} r={15} />
                <Circle cx={50} cy={22} r={9} />
                <Circle cx={22} cy={44} r={12} />
              </G>
            )}
          </Svg>
        </Animated.View>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Big a={p.a} />
        <T color={c.hink}>
          {word(p.a).toLowerCase()} of {rs(p.a.v.limit)}
        </T>
        <T color={c.hink}>{spare(p.a)}</T>
      </View>
      <DayBars {...p} color={c.hink} />
    </View>
  );
}
function Trail(p: P) {
  const { c, v } = p.a,
    n = v.days.length,
    spent = sum(v.days, x => x),
    pool = Math.max(0, v.pool),
    top = Math.max(1, pool, spent),
    X = (i: number) => 8 + (i / n) * 342,
    Y = (x: number) => 176 - (x / top) * 142;
  let t = 0;
  const pts = [[X(0), Y(0)], ...v.days.slice(0, v.index + 1).map((x, i) => [X(i + 1), Y((t += x))])],
    e = pts[pts.length - 1],
    d = pathOf(pts),
    plan = (pool * (v.index + 1)) / n,
    dif = plan - t,
    k = pts.map((_, i) => i / (pts.length - 1)),
    xs = pts.map(q => q[0]),
    ys = pts.map(q => q[1]);
  const go = useFollow(1, 0, 1300),
    slow = useSlow(1800),
    len = 900,
    line = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - go.value) })),
    me = useAnimatedProps(() => ({ cx: interpolate(go.value, k, xs), cy: interpolate(go.value, k, ys), r: 8 + 2 * slow.value })),
    flag = useAnimatedProps(() => ({ d: `M350 6L${322 + 5 * slow.value} ${14 + 2 * slow.value}L350 22Z` }));
  return (
    <View style={css2.pad}>
      <Top text={word(p.a)} color={c.hink} />
      <Big a={p.a} />
      <T color={c.hink}>of {rs(v.limit)}</T>
      <Svg width="100%" height={192} viewBox="0 0 358 196">
        <Path d={`${d}L${e[0]} 196L8 196Z`} fill={c.now} opacity={0.28} />
        <Path
          d={`M8 ${Y(0)}L350 ${Y(pool)}`}
          stroke={c.hink}
          strokeWidth={2.5}
          strokeDasharray={[2, 8]}
          strokeLinecap="round"
          opacity={0.75}
        />
        <APath
          animatedProps={line}
          strokeDasharray={[len, len]}
          d={d}
          fill="none"
          stroke={c.now}
          strokeWidth={5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Path d={`M350 ${Y(pool)}V6`} stroke={c.hink} strokeWidth={2.5} />
        <APath animatedProps={flag} fill={c.hink} stroke={c.hink} strokeWidth={2.5} strokeLinejoin="round" />
        <ACircle animatedProps={me} fill={c.hink} stroke={c.hero} strokeWidth={3} />
      </Svg>
      <View style={[css.row, { justifyContent: 'space-between', marginTop: 8 }]}>
        <T size={13} color={c.hink}>
          {short(v.start)}
        </T>
        <T size={13} b color={c.hink}>
          {rs(Math.abs(dif))} {dif >= 0 ? 'under' : 'over'} the plan
        </T>
        <T size={13} color={c.hink}>
          {short(v.end)}
        </T>
      </View>
      <T color={c.hink} style={{ marginTop: 10 }}>
        {spare(p.a)}
      </T>
    </View>
  );
}
function Coins(p: P) {
  const { c, v } = p.a;
  return (
    <View style={css2.pad}>
      <Top text={word(p.a)} color={c.hink} />
      <Big a={p.a} />
      <T color={c.hink}>of {rs(v.limit)}</T>
      <View style={{ aspectRatio: 358 / 184, marginVertical: 4 }}>
        <Svg width="100%" height="100%" viewBox="0 0 358 184">
          {[0, 1, 2].map(s => (
            <Ellipse
              key={s}
              cx={64 + s * 115}
              cy={158}
              rx={46}
              ry={14}
              fill="none"
              stroke={c.soon}
              strokeWidth={1.5}
              strokeDasharray={[4, 5]}
            />
          ))}
        </Svg>
        {range(0, 17).map(i => (
          <Coin key={i} i={i} left={p.left} color={c.now} />
        ))}
      </View>
      <T size={14} color={c.hink}>
        Each coin is about {rs(v.limit / 18)}
      </T>
      <T color={c.hink} style={{ marginTop: 6 }}>
        {spare(p.a)}
      </T>
      <DayBars {...p} color={c.hink} />
    </View>
  );
}
function Coin({ i, left, color }: { i: number; left: SharedValue<number>; color: string }) {
  const slow = useSlow(2000),
    side = 'M1 14v13a46 14 0 0 0 92 0v-13z',
    a = useAnimatedStyle(() => {
      const n = left.value * 18,
        k = Math.max(0, Math.min(1, n - i)),
        last = i + 1 >= n - 0.01 && k > 0;
      return { opacity: k > 0.01 ? 1 : 0, transform: [{ translateY: -40 * (1 - k) - (last ? 6 * slow.value : 0) }] };
    });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: `${(94 / 358) * 100}%`,
          aspectRatio: 94 / 42,
          left: `${((17 + Math.floor(i / 6) * 115) / 358) * 100}%`,
          top: `${((136 - (i % 6) * 19) / 184) * 100}%`,
        },
        a,
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 94 42">
        <Path d={side} fill={color} />
        <Path d={side} fill="#000" opacity={0.22} />
        <Ellipse cx={47} cy={14} rx={46} ry={13.5} fill={color} />
        <Ellipse cx={47} cy={14} rx={34} ry={9} fill="none" stroke="#000" strokeOpacity={0.28} strokeWidth={2} />
      </Svg>
    </Animated.View>
  );
}
function Poster(p: P) {
  const { c, v } = p.a,
    [w, setW] = useState(320),
    text = rs(Math.abs(v.rest)),
    slow = useSlow(5200, false),
    bar = useAnimatedStyle(() => ({ width: `${p.left.value * 100}%` })),
    shine = useAnimatedStyle(() => ({ transform: [{ translateX: -120 + 560 * slow.value }] }));
  return (
    <View style={css2.pad} onLayout={e => setW(e.nativeEvent.layout.width - 36)}>
      <Top text={long(p.a.now)} color={c.hink} />
      <View style={{ marginVertical: 8, marginLeft: -4 }}>
        <Big a={p.a} size={Math.min(180, w / (text.length * 0.62))} />
      </View>
      <T b size={26} color={c.hink} style={{ lineHeight: 30 }}>
        {word(p.a)},{'\n'}of {rs(v.limit)}
      </T>
      <View style={{ height: 26, backgroundColor: mix(c.hero, c.hink, 0.16), marginTop: 20, marginBottom: 10 }}>
        <Animated.View style={[{ height: 26, backgroundColor: c.now, overflow: 'hidden' }, bar]}>
          <Animated.View style={[{ width: 60, height: 26, backgroundColor: c.hero, opacity: 0.35 }, shine]} />
        </Animated.View>
      </View>
      <View style={[css.row, { justifyContent: 'space-between' }]}>
        <T b size={15} color={c.hink}>
          {v.own ? `${rs(Math.abs(v.spare))} ${v.spare < 0 ? 'short' : 'spare'}` : `${rs(v.free)} left`}
        </T>
        <T b size={15} color={c.hink}>
          {v.daysLeft} days to payday
        </T>
      </View>
    </View>
  );
}
function Garden(p: P) {
  const { c, v } = p.a,
    n = v.days.length,
    k = 338 / n,
    X = (i: number) => 12 + i * k,
    Y = (i: number) => 88 + Math.sin(i / 3.2) * 16,
    good = v.days.filter((x, i) => i <= v.index && x <= v.limitOn(v.start + i)).length;
  return (
    <View style={css2.pad}>
      <Top text={word(p.a)} color={c.hink} />
      <Big a={p.a} />
      <T color={c.hink}>of {rs(v.limit)}</T>
      <Svg width="100%" height={168} viewBox="0 0 358 172">
        <Path
          d={pathOf(range(0, n * 2).map(i => [X(i / 2), Y(i / 2)]))}
          fill="none"
          stroke={c.leaf}
          strokeWidth={4}
          strokeLinecap="round"
        />
        {v.days.map((x, i) => {
          const up = i % 2 ? 1 : -1,
            ok = x <= v.limitOn(v.start + i);
          return (
            <G key={i} onPress={() => p.onPick(i)}>
              <Rect x={X(i) - k / 2} y={20} width={k} height={136} fill="transparent" />
              {i > v.index ? (
                <Circle cx={X(i)} cy={Y(i) + up * 9} r={3.5} fill="none" stroke={c.soon} strokeWidth={1.8} />
              ) : (
                <Leaf
                  i={i}
                  x={X(i)}
                  y={Y(i)}
                  turn={up < 0 ? -62 : 62}
                  size={ok ? 1.15 : 0.72}
                  color={ok ? c.leaf : c.now}
                  edge={i === p.pick ? c.hink : undefined}
                />
              )}
            </G>
          );
        })}
      </Svg>
      <View style={[css.row, { justifyContent: 'space-between' }]}>
        <T size={14} b color={c.hink}>
          {told(p.a, p.pick)}
        </T>
        <T size={14} color={c.hink}>
          {good} good days of {v.index + 1}
        </T>
      </View>
      <T color={c.hink} style={{ marginTop: 8 }}>
        {spare(p.a)}
      </T>
    </View>
  );
}
function Leaf({
  i,
  x,
  y,
  turn,
  size,
  color,
  edge,
}: {
  i: number;
  x: number;
  y: number;
  turn: number;
  size: number;
  color: string;
  edge?: string;
}) {
  const { run } = useStage(),
    slow = useSlow(2500, true, (i * 170) % 1500);
  const a = useAnimatedProps(() => {
    const k = size * interpolate(run.value, [i * 32, i * 32 + 300], [0.01, 1], Extrapolation.CLAMP),
      t = ((turn + 9 * slow.value) * Math.PI) / 180,
      C = Math.cos(t) * k,
      S = Math.sin(t) * k,
      P = (u: number, w: number) => `${x + u * C - w * S} ${y + u * S + w * C}`;
    return { d: `M${P(0, 0)}C${P(10, -13)} ${P(30, -13)} ${P(40, 0)}C${P(30, 13)} ${P(10, 13)} ${P(0, 0)}Z` };
  }, [size, turn, x, y]);
  return <APath animatedProps={a} fill={color} stroke={edge} strokeWidth={edge ? 2.5 : 0} />;
}

// ---------- 3D trees
function bunches(a: App) {
  const { s, v } = a;
  if (s.design.tree === 'month')
    return { list: [...v.spends].sort((x, y) => x.day - y.day).map(e => `${e.name} ${rs(e.amount)}, ${short(e.day)}`), over: false };
  if (v.rest < 0 || v.limit <= 0) return { list: Array(60).fill('Over today’s amount') as string[], over: true };
  const list: string[] = [];
  let c = 0;
  for (const e of v.counted) {
    c += e.amount;
    while (list.length < Math.min(60, Math.round((c / v.limit) * 60))) list.push(`${e.name} ${rs(e.amount)}, today`);
  }
  return { list, over: false };
}
function Tree({ a }: P) {
  const { c, v, t, s } = a,
    { open, focused, away } = useStage(),
    [typing, setTyping] = useState(false),
    [say, setSay] = useState(''),
    [failed, setFailed] = useState(false),
    still = !useMotion(),
    b = bunches(a),
    month = s.design.tree === 'month';
  // The tree rests while the keyboard is up or it is scrolled out of view. That keeps typing quick and saves battery.
  useEffect(() => {
    const l = [
      Keyboard.addListener('keyboardDidShow', () => setTyping(true)),
      Keyboard.addListener('keyboardDidHide', () => setTyping(false)),
    ];
    return () => l.forEach(x => x.remove());
  }, []);
  const n = v.spends.length,
    note =
      say ||
      (month
        ? `${n} spend${n === 1 ? '' : 's'} this month`
        : v.rest < 0
          ? 'All the leaves fell'
          : `${Math.round(v.left * 100)}% of leaves left`);
  return (
    <View style={{ aspectRatio: 358 / 474 }}>
      <View style={{ position: 'absolute', inset: 0 }}>
        {failed ? (
          <Image
            source={TREE_PICTURES[`${t.look.id}-3`] as number}
            style={{ width: '100%', height: '78%', marginTop: '20%' }}
            resizeMode="contain"
          />
        ) : (
          <TreeFrame
            message={{
              id: t.look.id,
              colors: t.colors,
              first: t.first,
              list: b.list,
              over: b.over,
              month,
              still,
              shown: focused && !away && !typing,
              open,
            }}
            onMessage={m => {
              if (m.failed) setFailed(true);
              if (m.tell !== undefined) {
                setSay(m.tell || 'Still green, not spent');
                setTimeout(() => setSay(''), 4000);
              }
            }}
          />
        )}
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 18, right: 18, top: 16 }}>
        <Top text={word(a)} color={c.hink} />
        <Big a={a} size={54} />
        <T color={c.hink}>of {rs(v.limit)}</T>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 18, right: 18, bottom: 14 }}>
        <View style={[css.row, { justifyContent: 'space-between' }]}>
          <T size={14} b color={c.foot}>
            {note}
          </T>
          <T size={14} color={c.foot}>
            New tree {month ? short(periodStart(v.period + 1, s.payday)) : 'tomorrow'}
          </T>
        </View>
        <T size={14} color={c.foot}>
          {spare(a)}
        </T>
      </View>
    </View>
  );
}
const ALL: Record<string, (p: P) => React.ReactNode> = {
  sunset: Sunset,
  dial: Dial,
  ring: Ring,
  chai: Chai,
  metro: Metro,
  battery: Battery,
  calendar: Calendar,
  moon: Moon,
  trail: Trail,
  coins: Coins,
  poster: Poster,
  garden: Garden,
};
export function Hero() {
  const a = useApp(),
    [day, setDay] = useState<number | null>(null),
    left = useFollow(a.v.left, 1, 1100),
    id = a.t.look.id,
    Picture = isTree(id) ? Tree : ALL[id],
    bare = id === 'ring';
  return (
    <Enter
      style={{
        backgroundColor: bare ? 'transparent' : a.c.hero,
        borderRadius: bare ? 0 : a.t.look.r,
        overflow: 'hidden',
        marginBottom: 14,
      }}
    >
      <Picture key={id} a={a} pick={day === null ? a.v.index : Math.min(day, a.v.days.length - 1)} onPick={setDay} left={left} />
    </Enter>
  );
}
const css2 = { pad: { padding: 18 }, day: { width: `${100 / 7}%`, padding: 2, textAlign: 'center' } } as const;

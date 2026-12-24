// Filled as far as its target. The lighter layer on top is what the jar has earned. Tree looks get a pot with a plant.
import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path, Rect, SvgXml } from 'react-native-svg';
import type { Jar } from '../core/model';
import { isTree } from '../theme/theme';
import { Tap } from './kit';
import { shapeXml, useFollow, useMotion, useSlow } from './motion';
import { useApp } from './use';
const Wave = Animated.createAnimatedComponent(Path);
const surface = (y: number, shift: number, h: number) => {
  'worklet';
  let d = `M${-84 + shift} ${y}q10.5 ${-h} 21 0`;
  for (let i = 0; i < 10; i++) d += 't21 0';
  return d + 'V240H-84Z';
};
export function JarPic({ jar }: { jar: Jar }) {
  const { t, c } = useApp(),
    tree = isTree(t.look.id),
    full = jar.target ? Math.min(1, jar.value / jar.target) : jar.value > 0 ? 1 : 0,
    own = jar.value > 0 ? Math.min(1, jar.put / jar.value) : 0;
  const level = useFollow(26 + 78 * (1 - full), 112, 1200),
    a = useSlow(4200, false),
    b = useSlow(6400, false),
    slosh = useSharedValue(0),
    lean = useSharedValue(0),
    on = useMotion(),
    gap = 78 * full * (1 - own),
    id = 'j' + jar.id;
  const top = useAnimatedProps(() => ({ d: surface(level.value, 42 * a.value, 5 + 5 * slosh.value) })),
    under = useAnimatedProps(() => ({ d: surface(level.value + gap, 42 * (1 - b.value), 5 + 5 * slosh.value) }), [gap]);
  const shake = () => {
    if (!on) return;
    slosh.value = withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 2200 }));
    lean.value = withSequence(
      withTiming(-7, { duration: 110 }),
      withTiming(6, { duration: 140 }),
      withTiming(-3, { duration: 140 }),
      withTiming(0, { duration: 160 }),
    );
  };
  // Money in: shapes fall in from above. Money out: they rise.
  const before = useRef(jar.value),
    fall = useSharedValue(0),
    way = useSharedValue(1);
  useEffect(() => {
    const d = jar.value - before.current;
    before.current = jar.value;
    if (!d || !on) return;
    way.value = d > 0 ? 1 : -1;
    fall.value = 0;
    fall.value = withDelay(60, withTiming(1, { duration: 900 }));
    shake();
  }, [jar.value]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${lean.value}deg` }] })),
    glass =
      t.look.id === 'paper'
        ? 'M12 22H72L64 104H20Z'
        : t.look.id === 'layered'
          ? 'M10 22H74V88a16 16 0 01-16 16H26a16 16 0 01-16-16Z'
          : 'M20 22h44c0 7 12 8 12 20v52a12 12 0 01-12 12H20a12 12 0 01-12-12V42c0-12 12-13 12-20z';
  const jarSvg = (
    <Svg width={tree ? 62 : 84} height={tree ? 83 : 112} viewBox="0 0 84 112">
      <Defs>
        <ClipPath id={id}>
          <Path d={glass} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id})`}>
        <Rect width={84} height={112} fill={c.hi} />
        {jar.value > 0 && (
          <>
            <Wave animatedProps={top} fill={c.acc} opacity={0.5} />
            <Wave animatedProps={under} fill={c.acc} />
          </>
        )}
        <Path d="M17 46v40" stroke={c.card} strokeWidth={4} strokeLinecap="round" opacity={0.45} />
      </G>
      {tree ? (
        <Path
          d={t.look.id === 'paper' ? 'M9 22H75' : 'M15 22H69'}
          stroke={c.dim}
          strokeWidth={6}
          strokeLinecap={t.look.id === 'paper' ? 'butt' : 'round'}
        />
      ) : (
        <Rect x={16} y={6} width={52} height={13} rx={4} fill={c.dim} />
      )}
    </Svg>
  );
  return (
    <Tap
      onPress={shake}
      label={`${jar.name}, ${jar.target ? Math.round(full * 100) + '% of the target' : 'no target'}`}
      style={{ width: 84, height: 116 }}
    >
      <Animated.View style={[{ alignItems: 'center', transformOrigin: 'bottom' }, style]}>
        {tree && <Plant full={full} grown={jar.value > 0} />}
        <View style={tree ? { marginTop: -17 } : null}>{jarSvg}</View>
        {[0, 1, 2].map(i => (
          <Falling key={i} i={i} p={fall} way={way} xml={shapeXml(t.look.id, c.acc, c.on)} />
        ))}
      </Animated.View>
    </Tap>
  );
}
function Falling({ i, p, way, xml }: { i: number; p: { value: number }; way: { value: number }; xml: string }) {
  const a = useAnimatedStyle(() => {
    const q = Math.max(0, Math.min(1, p.value * 1.5 - i * 0.22)),
      y = way.value > 0 ? q * q : 1 - q * q;
    return { opacity: q <= 0 || q >= 1 ? 0 : 1, transform: [{ translateY: -30 + 100 * y }, { rotate: `${200 * q + i * 50}deg` }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 18 + i * 15, width: 20, height: 20 }, a]}>
      <SvgXml xml={xml} width={20} height={20} />
    </Animated.View>
  );
}
const LEAF: Record<string, string> = {
  soft: 'M0 0C5-11 19-11 24 0C19 11 5 11 0 0Z',
  glossy: 'M0 0C8-7 18-6 29 0C18 6 8 7 0 0Z',
  paper: 'M0 0L12-8L26 0L12 8Z',
  layered: 'M0 0C1-12 24-13 26-1C23 5 19 4 17 1C14 6 10 6 8 2C5 5 2 4 0 0Z',
};
function Plant({ full, grown }: { full: number; grown: boolean }) {
  const { t, c } = useApp(),
    n = grown ? 2 + Math.round(full * 6) : 0,
    h = 14 + full * 34,
    sway = useSlow(3800),
    grow = useFollow(1, 0, 900),
    a = useAnimatedStyle(() => ({ transform: [{ rotate: `${-3 + 6 * sway.value}deg` }, { scale: 0.2 + 0.8 * grow.value }] }));
  return (
    <Animated.View style={[{ width: 84, height: 50, transformOrigin: 'bottom' }, a]}>
      <Svg width={84} height={50} viewBox="0 -36 84 64">
        <Path d={`M42 28V${16 - h}`} stroke={c.dim} strokeWidth={4} strokeLinecap="round" />
        {Array.from({ length: n }, (_, i) => {
          const top = i === n - 1,
            s = i % 2 ? 1 : -1,
            q = top ? 1 : (i + 1) / n;
          return (
            <G
              key={i}
              transform={`translate(42 ${16 - h * q}) rotate(${top ? -90 : s > 0 ? -28 : -152}) scale(${0.62 + 0.28 * (1 - q * 0.4)})`}
            >
              <Path d={LEAF[t.look.id]} fill={c.leaf} />
            </G>
          );
        })}
      </Svg>
    </Animated.View>
  );
}

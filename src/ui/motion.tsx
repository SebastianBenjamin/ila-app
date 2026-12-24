// Opening movement for every page, then a slow one that stays on. Each look opens in its own way.
import { useIsFocused } from 'expo-router';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import { useApp } from './use';

export const useMotion = () => {
  const { s } = useApp(),
    less = useReducedMotion();
  return s.design.motion && !less;
};
const LONG = 2400;
type Stage = { run: SharedValue<number>; open: number; focused: boolean; away: boolean; setAway: (x: boolean) => void };
// Brings a part of the page to the top, so the keyboard does not cover what belongs to it.
export const RevealCtx = createContext<((v: React.ComponentRef<typeof View> | null) => void) | null>(null);
const StageCtx = createContext<Stage | null>(null);
export function StageProvider({ children }: { children: React.ReactNode }) {
  const focused = useIsFocused(),
    on = useMotion(),
    { t } = useApp(),
    run = useSharedValue(on ? 0 : LONG),
    [open, setOpen] = useState(0),
    [away, setAway] = useState(false);
  useEffect(() => {
    if (!focused) return;
    setOpen(o => o + 1);
    cancelAnimation(run);
    if (on) {
      run.value = 0;
      run.value = withTiming(LONG, { duration: LONG, easing: Easing.linear });
    } else run.value = LONG;
  }, [focused, on, t.look.id]);
  return <StageCtx.Provider value={{ run, open, focused, away, setAway }}>{children}</StageCtx.Provider>;
}
export const useStage = () => useContext(StageCtx)!;
const clamp = (x: number) => {
  'worklet';
  return Math.max(0, Math.min(1, x));
};
export const easeOut = (x: number) => {
  'worklet';
  return 1 - (1 - x) ** 3;
};
const bounce = (x: number) => {
  'worklet';
  const c = 1.7;
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};

function pose(name: string, p: number, odd: boolean): ViewStyle {
  'worklet';
  if (p >= 1) return { opacity: 1, transform: [{ translateX: 0 }] };
  const e = easeOut(p),
    q = 1 - e,
    b = bounce(p),
    o = Math.min(1, p * 2.5);
  switch (name) {
    case 'sweep':
      return { opacity: o, transform: [{ translateX: -46 * q }] };
    case 'pop':
      return { opacity: o, transform: [{ scale: 0.6 + 0.4 * b }] };
    case 'pour':
      return { opacity: o, transform: [{ translateY: -30 * (1 - b) }, { scaleY: 0.86 + 0.14 * b }] };
    case 'arrive':
      return { opacity: o, transform: [{ translateX: 90 * (1 - b) }] };
    case 'charge':
      return { opacity: p < 0.3 ? p : p < 0.45 ? 1 : p < 0.6 ? 0.5 : 1, transform: [{ translateX: -14 * q }] };
    case 'page':
      return { opacity: o, transform: [{ perspective: 900 }, { rotateX: `${-60 * q}deg` }] };
    case 'glowin':
      return { opacity: e, transform: [{ scale: 0.97 + 0.03 * e }] };
    case 'climb':
      return { opacity: o, transform: [{ translateX: -24 * q }, { translateY: 30 * q }] };
    case 'drop':
      return { opacity: o, transform: [{ translateY: -70 * (1 - b) }] };
    case 'wipe':
      return { opacity: o, transform: [{ translateX: -120 * q }] };
    case 'grow':
      return { opacity: o, transform: [{ translateY: 40 * (1 - b) }, { scaleY: 0.5 + 0.5 * b }, { scaleX: 0.92 + 0.08 * b }] };
    case 'sprout':
      return { opacity: o, transform: [{ translateY: 40 * (1 - b) }, { rotate: `${-5 * (1 - b)}deg` }] };
    case 'unfold':
      return { opacity: o, transform: [{ perspective: 900 }, { rotateY: `${-70 * (1 - b)}deg` }] };
    case 'layin':
      return { opacity: o, transform: [{ translateX: (odd ? 60 : -60) * q }] };
    default:
      return { opacity: o, transform: [{ translateY: 34 * q }] };
  }
}
export function Enter({ i = 0, style, children }: { i?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const { run } = useStage(),
    { t } = useApp(),
    [name, ms, gap] = t.look.enter,
    k = Math.min(i, 7);
  const a = useAnimatedStyle(() => pose(name, clamp((run.value - k * gap) / ms), i % 2 === 1), [name, ms, gap, k, i]);
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}
// 0 to 1 and back, for as long as the page is open.
export function useSlow(ms: number, back = true, delay = 0) {
  const { focused } = useStage(),
    on = useMotion(),
    x = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(x);
    x.value = 0;
    if (focused && on)
      x.value = withDelay(
        delay,
        withRepeat(withTiming(1, { duration: ms, easing: back ? Easing.inOut(Easing.sin) : Easing.linear }), -1, back),
      );
    return () => cancelAnimation(x);
  }, [focused, on, ms]);
  return x;
}
// Follows a number: from a start value when the page opens, and from the old value when it changes.
export function useFollow(to: number, from = 0, ms = 1000) {
  const { open } = useStage(),
    on = useMotion(),
    x = useSharedValue(on ? from : to);
  useEffect(() => {
    if (on) x.value = from;
  }, [open]);
  useEffect(() => {
    x.value = on ? withTiming(to, { duration: ms, easing: Easing.out(Easing.cubic) }) : to;
  }, [open, to, on]);
  return x;
}

const SHAPES: Record<string, (a: string, b: string) => string> = {
  sunset: a =>
    `<circle r="7" fill="${a}"/><path d="M0-12V-9.500M0 12V9.500M-12 0H-9.500M12 0H9.500M-8.5-8.500L-6.7-6.700M8.5 8.500L6.7 6.700M8.5-8.500L6.7-6.700M-8.5 8.500L-6.7 6.7" stroke="${a}" stroke-width="2.5" stroke-linecap="round"/>`,
  dial: (a, b) => `<path d="M-9 0L-4.5-8.500H4.500L9 0L4.5 8.500H-4.500Z" fill="${a}"/><circle r="3.5" fill="${b}"/>`,
  ring: a => `<circle r="8" fill="${a}"/>`,
  chai: a => `<path d="M0-11C5-4 7 0 7 3A7 7 0 01-7 3C-7 0-5-4 0-11Z" fill="${a}"/>`,
  metro: a => `<path d="M-11-7H11V-2A2.5 2.5 0 0011 3V8H-11V3A2.5 2.5 0 00-11-2Z" fill="${a}"/>`,
  battery: a => `<path d="M3-11L-7 2H-1L-3 11L7-2H1Z" fill="${a}"/>`,
  calendar: (a, b) =>
    `<rect x="-9" y="-9" width="18" height="18" rx="4" fill="${a}"/><path d="M-4 0L-1 3L4-3" fill="none" stroke="${b}" stroke-width="2.5"/>`,
  moon: a => `<path d="M0-11L3-3L11 0L3 3L0 11L-3 3L-11 0L-3-3Z" fill="${a}"/>`,
  trail: a => `<path d="M-6 11V-11L9-5L-6 1" fill="${a}" stroke="${a}" stroke-width="2.5" stroke-linejoin="round"/>`,
  coins: (a, b) => `<circle r="10" fill="${a}"/><circle r="6.5" fill="none" stroke="${b}" stroke-opacity=".5" stroke-width="1.5"/>`,
  poster: a => `<rect x="-9" y="-9" width="18" height="18" fill="${a}"/>`,
  garden: (a, b) =>
    `<path d="M0-11C9-5 9 5 0 11C-9 5-9-5 0-11Z" fill="${a}"/><path d="M0-8V8" stroke="${b}" stroke-opacity=".4" stroke-width="1.5"/>`,
  soft: (a, b) => SHAPES.garden(a, b),
  glossy: (a, b) =>
    `<path d="M0-13C6-4 5 5 0 13C-5 5-6-4 0-13Z" fill="${a}"/><path d="M0-9V10" stroke="${b}" stroke-opacity=".45" stroke-width="1.3"/>`,
  paper: a => `<path d="M0-12L8 1L0 12Z" fill="${a}"/><path d="M0-12L-8 1L0 12Z" fill="${a}" opacity=".6"/>`,
  layered: a => `<path d="M-13 0C-11-9 11-9 13 0C10 5 6 5 4.5 1C2 6-2 6-4.5 1C-6 5-10 5-13 0Z" fill="${a}"/>`,
};
export const shapeXml = (look: string, a: string, b: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-15 -15 30 30">${SHAPES[look](a, b)}</svg>`;
function Drift({ x, y, size, ms, xml, kind }: { x: number; y: number; size: number; ms: number; xml: string; kind: string }) {
  const p = useSlow(ms, kind !== 'fall' && kind !== 'rise');
  const a = useAnimatedStyle(() => {
    const q = p.value,
      wave = Math.sin(q * Math.PI);
    if (kind === 'fall')
      return { opacity: wave, transform: [{ translateY: -40 + 90 * q }, { translateX: 18 * wave }, { rotate: `${220 * q}deg` }] };
    if (kind === 'rise') return { opacity: wave, transform: [{ translateY: 40 - 90 * q }] };
    if (kind === 'blink') return { opacity: 0.25 + 0.75 * q, transform: [{ scale: 0.85 + 0.25 * q }] };
    if (kind === 'turn') return { opacity: 1, transform: [{ rotate: `${180 * q}deg` }] };
    if (kind === 'flip') return { opacity: 1, transform: [{ scaleX: 1 - 1.8 * q }] };
    return { opacity: 1, transform: [{ translateX: 30 * q }, { translateY: -10 * q }, { rotate: `${20 * q}deg` }] };
  }, [kind]);
  return (
    <Animated.View style={[{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: size, height: size }, a]}>
      <SvgXml xml={xml} width={size} height={size} />
    </Animated.View>
  );
}
// Small shapes of the look's own world, behind a title or inside the big card.
export function Ambient({ color, opacity, hero }: { color?: string; opacity: number; hero?: boolean }) {
  const { t, c } = useApp(),
    on = useMotion(),
    xml = shapeXml(t.look.id, color ?? c.acc, c.on);
  if (!on) return null;
  const l = hero
    ? [
        [84, 8, 42, 7000],
        [72, 4, 27, 8500],
        [90, 48, 27, 6400],
        [78, 74, 33, 7800],
      ]
    : [
        [6, 14, 24, 6500],
        [47, 8, 30, 7600],
        [64, 58, 21, 8800],
        [90, 30, 27, 7000],
      ];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity, overflow: 'hidden' }]}>
      {l.map(([x, y, size, ms], i) => (
        <Drift key={i} {...{ x, y, size, ms, xml }} kind={t.look.drift} />
      ))}
    </View>
  );
}

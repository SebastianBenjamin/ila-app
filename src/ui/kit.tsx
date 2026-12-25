import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { rs } from '../core/calc';
import { addMonths, Day, daysIn, dayOf, periodName, short, today, utc, WEEK, weekday } from '../core/dates';
import { canUndo, hideToast, takeBack, useToast } from '../store';
import { iconSvg, IconName } from '../theme/icon-svg';
import { Ambient, Enter, RevealCtx, StageProvider, useFollow, useMotion, useStage } from './motion';
import { useApp } from './use';

export type Kids = { children?: React.ReactNode };
export function T({
  size = 16,
  b,
  dim,
  color,
  style,
  children,
  lines,
  ...a
}: Kids & {
  size?: number;
  b?: boolean;
  dim?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
  lines?: number;
  accessibilityRole?: 'header';
  accessibilityLiveRegion?: 'polite';
}) {
  const { c, font } = useApp();
  return (
    <Text
      {...a}
      numberOfLines={lines}
      style={[
        {
          fontFamily: b ? font.bold : font.regular,
          fontSize: size,
          lineHeight: size * (size > 30 ? 1.15 : 1.4),
          color: color ?? (dim ? c.dim : c.ink),
          fontVariant: ['tabular-nums'],
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const { t, c } = useApp();
  return <SvgXml xml={iconSvg(name, color ?? c.ink, t.look.icons)} width={size} height={size} />;
}
// Every button gives a little under the finger.
const Press = Animated.createAnimatedComponent(Pressable);
export function Tap({
  onPress,
  style,
  label,
  on,
  disabled,
  role = 'button',
  children,
}: Kids & {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  label?: string;
  on?: boolean;
  disabled?: boolean;
  role?: 'button' | 'switch' | 'checkbox';
}) {
  const k = useSharedValue(1),
    a = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] })),
    move = useMotion();
  const state = role === 'button' ? { selected: on, disabled } : { checked: on, disabled };
  return (
    <Press
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={state}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        if (move) k.value = withSpring(0.95, { damping: 20, stiffness: 400 });
      }}
      onPressOut={() => {
        k.value = withSpring(1, { damping: 14, stiffness: 300 });
      }}
      style={[{ minHeight: 44, justifyContent: 'center' }, style, disabled && { opacity: 0.45 }, a]}
    >
      {children}
    </Press>
  );
}
export function Btn({
  text,
  onPress,
  style,
  disabled,
}: {
  text: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const { c, t } = useApp();
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      style={[{ backgroundColor: c.acc, borderRadius: t.look.rs, minHeight: 48, paddingHorizontal: 18, alignItems: 'center' }, style]}
    >
      <T b color={c.on}>
        {text}
      </T>
    </Tap>
  );
}
export function Chip({
  text,
  onPress,
  on,
  icon,
  style,
  label,
  disabled,
}: {
  text?: string;
  onPress: () => void;
  on?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  label?: string;
  disabled?: boolean;
}) {
  const { c, t } = useApp(),
    ink = on ? c.on : c.ink;
  return (
    <Tap
      onPress={onPress}
      on={on}
      label={label}
      disabled={disabled}
      style={[{ backgroundColor: on ? c.acc : c.hi, borderRadius: t.look.pill, paddingHorizontal: text ? 14 : 11 }, style]}
    >
      <View style={[css.row, { gap: 6, justifyContent: 'center' }]}>
        {icon && <Icon name={icon} size={text ? 18 : 22} color={ink} />}
        {!!text && (
          <T size={15} b={on} color={ink} lines={1}>
            {text}
          </T>
        )}
      </View>
    </Tap>
  );
}
export function Seg<K extends string>({ items, value, onChange }: { items: [K, string][]; value: K; onChange: (k: K) => void }) {
  const { c, t } = useApp();
  return (
    <View style={{ flexDirection: 'row', gap: 4, padding: 4, backgroundColor: c.hi, borderRadius: t.look.pill }}>
      {items.map(([k, n]) => (
        <Tap
          key={k}
          on={k === value}
          onPress={() => onChange(k)}
          style={{
            flex: 1,
            alignItems: 'center',
            borderRadius: Math.max(0, t.look.pill - 3),
            backgroundColor: k === value ? c.acc : 'transparent',
          }}
        >
          <T size={15} b={k === value} color={k === value ? c.on : c.ink} lines={1}>
            {n}
          </T>
        </Tap>
      ))}
    </View>
  );
}
export function Switch({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  const { c } = useApp(),
    x = useFollowValue(on ? 1 : 0),
    a = useAnimatedStyle(() => ({ transform: [{ translateX: 20 * x.value }] }));
  return (
    <Tap role="switch" on={on} label={label} onPress={onPress}>
      <View
        style={{
          width: 52,
          height: 32,
          borderRadius: 16,
          padding: 5,
          backgroundColor: on ? c.acc : c.hi,
          borderWidth: on ? 0 : 1.5,
          borderColor: c.dim,
          justifyContent: 'center',
        }}
      >
        <Animated.View
          style={[{ width: 22, height: 22, borderRadius: 11, marginLeft: on ? 0 : -1.5, backgroundColor: on ? c.on : c.dim }, a]}
        />
      </View>
    </Tap>
  );
}
function useFollowValue(to: number) {
  const x = useSharedValue(to),
    on = useMotion();
  useEffect(() => {
    x.value = on ? withSpring(to, { damping: 18, stiffness: 260 }) : to;
  }, [to]);
  return x;
}
export function Check({ on, onPress, text }: { on: boolean; onPress: () => void; text: string }) {
  const { c } = useApp();
  return (
    <Tap role="checkbox" on={on} onPress={onPress} label={text}>
      <View style={[css.row, { gap: 10 }]}>
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: on ? c.acc : c.dim,
            backgroundColor: on ? c.acc : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {on && <Icon name="ok" size={18} color={c.on} />}
        </View>
        <T style={{ flex: 1 }}>{text}</T>
      </View>
    </Tap>
  );
}

// ---------- fields
const useBox = () => {
  const { c, t, font } = useApp();
  return {
    backgroundColor: c.field,
    borderColor: c.line,
    borderWidth: 1,
    borderRadius: t.look.rs,
    paddingHorizontal: 14,
    height: 48,
    color: c.ink,
    fontFamily: font.regular,
    fontSize: 16,
  } as const;
};
export const Label = ({ text, children, style }: Kids & { text?: string; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ gap: 3 }, style]}>
    {!!text && (
      <T size={14} dim>
        {text}
      </T>
    )}
    {children}
  </View>
);
export function Field({
  label,
  style,
  money,
  box,
  ...a
}: React.ComponentProps<typeof TextInput> & { label?: string; money?: boolean; box?: StyleProp<ViewStyle> }) {
  const b = useBox(),
    { c } = useApp();
  return (
    <Label text={label} style={box}>
      <TextInput
        accessibilityLabel={label ?? a.placeholder}
        placeholderTextColor={c.dim}
        keyboardType={money ? 'decimal-pad' : 'default'}
        {...a}
        style={[b, style]}
      />
    </Label>
  );
}
export const num = (t: string) => {
  const n = +t.replace(/[₹,%\s]/g, '');
  return Number.isFinite(n) ? n : NaN;
};
export function Select<K extends string>({
  label,
  value,
  items,
  onChange,
  box,
  placeholder,
}: {
  label?: string;
  value: K | '';
  items: [K, string][];
  onChange: (k: K) => void;
  box?: StyleProp<ViewStyle>;
  placeholder?: string;
}) {
  const b = useBox(),
    [open, setOpen] = useState(false),
    { c } = useApp(),
    name = items.find(i => i[0] === value)?.[1];
  return (
    <Label text={label} style={box}>
      <Tap
        label={`${label ?? ''} ${name ?? placeholder ?? 'choose'}`}
        onPress={() => setOpen(true)}
        style={[b, { flexDirection: 'row', alignItems: 'center' }]}
      >
        <T lines={1} style={{ flex: 1 }} dim={!name}>
          {name ?? placeholder ?? 'Choose'}
        </T>
        <SvgXml
          width={14}
          height={14}
          xml={`<svg viewBox="0 0 14 14"><path d="M3 5L7 9L11 5" fill="none" stroke="${c.dim}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
        />
      </Tap>
      <Sheet open={open} onClose={() => setOpen(false)} title={label ?? placeholder ?? 'Choose'}>
        {items.map(([k, n], i) => (
          <Tap
            key={k}
            on={k === value}
            onPress={() => {
              setOpen(false);
              onChange(k);
            }}
            style={{ borderTopWidth: i ? 1 : 0, borderColor: c.line, minHeight: 50 }}
          >
            <View style={css.row}>
              <T style={{ flex: 1 }} b={k === value}>
                {n}
              </T>
              {k === value && <Icon name="ok" color={c.link} />}
            </View>
          </Tap>
        ))}
      </Sheet>
    </Label>
  );
}
export function DateField({
  label,
  value,
  onChange,
  optional,
  min,
  max,
  box,
}: {
  label?: string;
  value: Day | null;
  onChange: (d: Day | null) => void;
  optional?: boolean;
  min?: Day;
  max?: Day;
  box?: StyleProp<ViewStyle>;
}) {
  const b = useBox(),
    { c, t } = useApp(),
    [open, setOpen] = useState(false),
    now = today(),
    [m, setM] = useState(value ?? now);
  const d = utc(m),
    y = d.getUTCFullYear(),
    mo = d.getUTCMonth(),
    first = dayOf(y, mo, 1),
    lead = weekday(first),
    n = daysIn(y, mo);
  return (
    <Label text={label} style={box}>
      <Tap
        label={`${label ?? 'Date'} ${value === null ? 'none' : short(value)}`}
        onPress={() => {
          setM(value ?? now);
          setOpen(true);
        }}
        style={[b, { justifyContent: 'center' }]}
      >
        <T lines={1} dim={value === null}>
          {value === null ? (optional ? 'Optional' : 'Choose') : `${short(value)} ${utc(value).getUTCFullYear()}`}
        </T>
      </Tap>
      <Sheet open={open} onClose={() => setOpen(false)} title={label ?? 'Date'}>
        <View style={[css.row, { marginBottom: 8 }]}>
          <Chip text="Earlier" onPress={() => setM(addMonths(first, -1))} />
          <T b style={{ flex: 1, textAlign: 'center' }}>
            {periodName(y * 12 + mo, true)}
          </T>
          <Chip text="Later" onPress={() => setM(addMonths(first, 1))} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {WEEK.map(w => (
            <T key={w} size={13} dim style={css.cell}>
              {w}
            </T>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <View key={'x' + i} style={css.cell} />
          ))}
          {Array.from({ length: n }, (_, i) => {
            const q = first + i,
              on = q === value,
              off = (min !== undefined && q < min) || (max !== undefined && q > max);
            return (
              <Tap
                key={q}
                label={short(q)}
                on={on}
                disabled={off}
                onPress={() => {
                  onChange(q);
                  setOpen(false);
                }}
                style={[
                  css.cell,
                  { alignItems: 'center', borderRadius: t.look.rs, backgroundColor: on ? c.acc : q === now ? c.hi : 'transparent' },
                ]}
              >
                <T b={on || q === now} color={on ? c.on : c.ink}>
                  {i + 1}
                </T>
              </Tap>
            );
          })}
        </View>
        {optional && (
          <Chip
            text="No date"
            onPress={() => {
              onChange(null);
              setOpen(false);
            }}
            style={{ marginTop: 10 }}
          />
        )}
      </Sheet>
    </Label>
  );
}
export function Sheet({ open, onClose, title, children }: Kids & { open: boolean; onClose: () => void; title: string }) {
  const { c, t } = useApp(),
    on = useMotion();
  return (
    <Modal
      visible={open}
      transparent
      animationType={on ? 'slide' : 'none'}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: '#0009' }]} />
        <SafeAreaView
          edges={['bottom']}
          style={{
            backgroundColor: c.card,
            borderTopLeftRadius: Math.max(16, t.look.r),
            borderTopRightRadius: Math.max(16, t.look.r),
            maxHeight: '88%',
            width: '100%',
            maxWidth: 560,
            alignSelf: 'center',
          }}
        >
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingBottom: 22 }}>
            <T b size={19} accessibilityRole="header" style={{ marginBottom: 12 }}>
              {title}
            </T>
            {children}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------- pages
export function Page({ title, right, children, tab }: Kids & { title?: string; right?: React.ReactNode; tab?: boolean }) {
  return (
    <StageProvider>
      <Body {...{ title, right, tab }}>{children}</Body>
    </StageProvider>
  );
}
function Body({ title, right, children, tab }: Kids & { title?: string; right?: React.ReactNode; tab?: boolean }) {
  const { c } = useApp(),
    i = useSafeAreaInsets(),
    { setAway } = useStage(),
    list = useRef<React.ComponentRef<typeof ScrollView>>(null),
    y = useRef(0);
  const reveal = useCallback(
    (v: React.ComponentRef<typeof View> | null) =>
      v?.measureInWindow((_x, top) => list.current?.scrollTo({ y: Math.max(0, y.current + top - i.top - 12), animated: true })),
    [i.top],
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {title && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: i.top, height: 180 }}>
          <Ambient opacity={0.26} />
        </View>
      )}
      <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={{ flex: 1 }}>
        <ScrollView
          ref={list}
          scrollEventThrottle={64}
          onScroll={e => {
            y.current = e.nativeEvent.contentOffset.y;
            setAway(y.current > 440);
          }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingTop: i.top + 14,
            paddingHorizontal: 16,
            paddingBottom: (tab ? 120 : 40) + i.bottom,
            width: '100%',
            maxWidth: 560,
            alignSelf: 'center',
          }}
        >
          {title && (
            <View style={[css.row, { marginBottom: 14, minHeight: 44 }]}>
              {!tab && (
                <Tap
                  label="Back"
                  onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                  style={{ width: 40, marginLeft: -8, alignItems: 'center' }}
                >
                  <SvgXml
                    width={22}
                    height={22}
                    xml={`<svg viewBox="0 0 22 22"><path d="M13.500 4L6.500 11L13.500 18" fill="none" stroke="${c.gink}" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
                  />
                </Tap>
              )}
              <T b size={30} color={c.gink} accessibilityRole="header" style={{ flex: 1 }}>
                {title}
              </T>
              {right}
            </View>
          )}
          <RevealCtx.Provider value={reveal}>{children}</RevealCtx.Provider>
        </ScrollView>
      </KeyboardAvoidingView>
      {/* Keeps the clock readable when the page scrolls under it. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: i.top, backgroundColor: c.bg }} />
    </View>
  );
}
export function Card({
  i = 0,
  title,
  right,
  hero,
  children,
  style,
  pad = true,
}: Kids & { i?: number; title?: string; right?: React.ReactNode; hero?: boolean; style?: StyleProp<ViewStyle>; pad?: boolean }) {
  const { c, t } = useApp();
  return (
    <Enter
      i={i}
      style={[
        { backgroundColor: hero ? c.hero : c.card, borderRadius: t.look.r, padding: pad ? 16 : 0, marginBottom: 14, overflow: 'hidden' },
        style,
      ]}
    >
      {hero && <Ambient hero color={c.hink} opacity={0.17} />}
      {title && (
        <View style={[css.row, { marginBottom: 8 }]}>
          <T b size={18} color={hero ? c.hink : c.ink} accessibilityRole="header" style={{ flex: 1 }}>
            {title}
          </T>
          {right}
        </View>
      )}
      {children}
    </Enter>
  );
}
export function Link({ text, to }: { text: string; to: string }) {
  const { c } = useApp();
  return (
    <Tap onPress={() => router.push(to as never)} style={{ marginVertical: -10 }}>
      <T b color={c.link}>
        {text}
      </T>
    </Tap>
  );
}
export function Item({
  icon,
  letter,
  name,
  sub,
  end,
  onPress,
  first,
  children,
}: Kids & { icon?: IconName; letter?: string; name: string; sub?: string; end?: React.ReactNode; onPress?: () => void; first?: boolean }) {
  const { c, t } = useApp();
  const body = (
    <View style={[css.row, { gap: 12, flex: 1 }]}>
      {(icon || letter) && (
        <View
          style={{ width: 38, height: 38, borderRadius: t.look.rs, backgroundColor: c.hi, alignItems: 'center', justifyContent: 'center' }}
        >
          {icon ? <Icon name={icon} /> : <T b>{letter}</T>}
        </View>
      )}
      <View style={{ flex: 1 }}>
        <T>{name}</T>
        {!!sub && (
          <T size={14} dim>
            {sub}
          </T>
        )}
        {children}
      </View>
    </View>
  );
  return (
    <View style={[css.row, { gap: 10, paddingVertical: 9, borderTopWidth: first ? 0 : 1, borderColor: c.line }]}>
      {onPress ? (
        <Tap onPress={onPress} label={`${name}. ${sub ?? ''}`} style={{ flex: 1 }}>
          {body}
        </Tap>
      ) : (
        body
      )}
      {typeof end === 'string' ? <T b>{end}</T> : end}
    </View>
  );
}
export function Tick({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  const { c } = useApp();
  return (
    <Tap
      role="checkbox"
      on={on}
      label={label}
      onPress={onPress}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 2,
        borderColor: on ? c.acc : c.dim,
        backgroundColor: on ? c.acc : 'transparent',
        alignItems: 'center',
      }}
    >
      {on && <Icon name="ok" color={c.on} />}
    </Tap>
  );
}
export function Bar({ value, color, back }: { value: number; color?: string; back?: string }) {
  const { c } = useApp(),
    x = useFollow(Math.max(0, Math.min(1, value)), 0, 900),
    a = useAnimatedStyle(() => ({ width: `${x.value * 100}%` }));
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: back ?? c.hi, overflow: 'hidden', marginTop: 8 }}>
      <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: color ?? c.acc }, a]} />
    </View>
  );
}
// A total that counts up when its page opens and runs to its new value when it changes.
export function Count({
  n,
  size = 44,
  color,
  style,
  lines = 1,
}: {
  n: number;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
  lines?: number;
}) {
  const { open } = useStage(),
    on = useMotion(),
    [x, setX] = useState(on ? 0 : n),
    from = useRef(0),
    seen = useRef(0);
  useEffect(() => {
    if (!on) return setX(n);
    if (seen.current !== open) {
      seen.current = open;
      from.current = 0;
    }
    const a = from.current,
      t0 = Date.now();
    let f = 0;
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / 800),
        y = a + (n - a) * (1 - (1 - p) ** 3);
      from.current = y;
      setX(p < 1 ? y : n);
      if (p < 1) f = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(f);
  }, [n, open, on]);
  return (
    <T b size={size} color={color} lines={lines} style={[{ letterSpacing: -size * 0.03 }, style]}>
      {rs(x)}
    </T>
  );
}
export function Two({ children }: Kids) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
      {React.Children.toArray(children).map((x, i) => (
        <View key={i} style={{ flex: 1 }}>
          {x}
        </View>
      ))}
    </View>
  );
}
export function Toast({ bottom }: { bottom: number }) {
  const { c, t } = useApp(),
    x = useToast(),
    i = useSafeAreaInsets(),
    [keys, setKeys] = useState(() => Keyboard.metrics?.()?.height ?? 0);
  // The keyboard lies over the page, so the message moves above it.
  useEffect(() => {
    const a = [
      Keyboard.addListener('keyboardDidShow', e => setKeys(e.endCoordinates.height)),
      Keyboard.addListener('keyboardDidHide', () => setKeys(0)),
    ];
    return () => a.forEach(k => k.remove());
  }, []);
  useEffect(() => {
    if (!x) return;
    const f = setTimeout(() => hideToast(x.id), 7000);
    return () => clearTimeout(f);
  }, [x?.id]);
  if (!x) return null;
  return (
    <View
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: (keys ? keys + 12 : bottom) + i.bottom,
        maxWidth: 528,
        alignSelf: 'center',
        backgroundColor: c.ink,
        borderRadius: Math.min(22, t.look.rs),
        paddingLeft: 16,
        paddingRight: 6,
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 50,
      }}
    >
      <T color={c.card} style={{ flex: 1, paddingVertical: 8 }} accessibilityLiveRegion="polite">
        {x.text}
      </T>
      {canUndo() && (
        <Tap onPress={takeBack} style={{ paddingHorizontal: 12 }}>
          <T b color={c.undo}>
            Undo
          </T>
        </Tap>
      )}
    </View>
  );
}
export const css = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: `${100 / 7}%`, minHeight: 40, textAlign: 'center' },
});
// A minus or plus button beside a number.
export const Step = ({ icon, label, onPress }: { icon: 'plus' | 'minus'; label: string; onPress: () => void }) => {
  const { c, t } = useApp();
  return (
    <Tap label={label} onPress={onPress} style={{ width: 44, alignItems: 'center', backgroundColor: c.hi, borderRadius: t.look.rs }}>
      <Icon name={icon} />
    </Tap>
  );
};

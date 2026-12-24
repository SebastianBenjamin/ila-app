import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '../../theme/icon-svg';
import { Icon, T, Tap, Toast } from '../../ui/kit';
import { useApp } from '../../ui/use';
const TABS: [string, string, IconName][] = [
  ['index', 'Today', 'today'],
  ['plan', 'Plan', 'plan'],
  ['jars', 'Jars', 'jars'],
  ['accounts', 'Accounts', 'accounts'],
];
function Bar({ at }: { at: string }) {
  const { c, t } = useApp(),
    i = useSafeAreaInsets(),
    n = t.look.nav,
    dock = n === 'dock',
    round = n === 'round',
    turned = t.look.id === 'ring';
  const tab = ([key, name, icon]: (typeof TABS)[number]) => {
    const on = key === at,
      ink = on ? (n === 'line' || n === 'flat' ? c.ink : c.link) : c.dim;
    return (
      <Tap
        key={key}
        on={on}
        label={name}
        onPress={() => router.navigate((key === 'index' ? '/' : `/${key}`) as never)}
        style={{
          flex: 1,
          alignItems: 'center',
          paddingVertical: 9,
          borderTopWidth: n === 'line' ? 3 : 0,
          borderColor: on ? c.acc : 'transparent',
        }}
      >
        <Icon name={icon} size={24} color={ink} />
        <T size={12} b={on} color={ink} lines={1}>
          {name}
        </T>
      </Tap>
    );
  };
  return (
    <View
      style={{
        position: 'absolute',
        left: dock ? 14 : 0,
        right: dock ? 14 : 0,
        bottom: dock ? 10 + i.bottom : 0,
        paddingBottom: dock ? 0 : i.bottom,
        backgroundColor: c.nav,
        borderTopLeftRadius: dock || round ? 26 : 0,
        borderTopRightRadius: dock || round ? 26 : 0,
        borderBottomLeftRadius: dock ? 26 : 0,
        borderBottomRightRadius: dock ? 26 : 0,
        borderTopWidth: n === 'line' || n === 'flat' ? 1 : 0,
        borderColor: c.line,
        boxShadow: '0 -4px 18px #00000026',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        {TABS.slice(0, 2).map(tab)}
        <Tap
          label="Add spending"
          onPress={() => router.navigate({ pathname: '/', params: { add: String(Date.now()) } } as never)}
          style={{
            width: 52,
            height: 52,
            marginHorizontal: 6,
            alignItems: 'center',
            borderRadius: dock || n === 'glow' ? 26 : turned ? 18 : t.look.rs,
            backgroundColor: c.acc,
          }}
        >
          <Icon name="plus" size={26} color={c.on} />
        </Tap>
        {TABS.slice(2).map(tab)}
      </View>
    </View>
  );
}
export default function Layout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(p: { state: { index: number; routes: { name: string }[] } }) => <Bar at={p.state.routes[p.state.index].name} />}
      >
        {TABS.map(([name]) => (
          <Tabs.Screen key={name} name={name} />
        ))}
      </Tabs>
      <Toast bottom={90} />
    </View>
  );
}

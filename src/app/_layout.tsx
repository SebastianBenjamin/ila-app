import { loadAsync } from 'expo-font';
import { Redirect, router, SplashScreen, Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { onOpen, schedule } from '../core/notify';
import { load, onSave } from '../store';
import { FONTS } from '../theme/fonts';
import { contrast } from '../theme/theme';
import { Toast } from '../ui/kit';
import { AppProvider, useApp } from '../ui/use';
import { refreshWidgets } from '../widgets/bridge';
void SplashScreen.preventAutoHideAsync();
export default function Root() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
const TABS = ['/', '/plan', '/jars', '/accounts'];
function Shell() {
  const { s, t, c } = useApp(),
    [ready, setReady] = useState<string[]>([]),
    path = usePathname(),
    look = t.look.id;
  // The chosen look's font comes first, then the others for the small pictures in Settings.
  useEffect(() => {
    let on = true;
    void loadAsync(FONTS[look].files)
      .catch(() => {})
      .then(() => {
        if (on) setReady(r => [...r, look]);
        void SplashScreen.hideAsync();
        void loadAsync(Object.assign({}, ...Object.values(FONTS).map(f => f.files))).catch(() => {});
      });
    return () => {
      on = false;
    };
  }, [look]);
  useEffect(() => {
    schedule(load());
    refreshWidgets();
    const off = onSave(x => {
        schedule(x);
        refreshWidgets();
      }),
      stop = onOpen(to => router.push(to as never));
    return () => {
      off();
      stop();
    };
  }, []);
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);
  if (!ready.length) return null;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={contrast('#ffffff', c.bg) > 4 ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'fade' }} />
      {!s.ready && path !== '/start' && <Redirect href="/start" />}
      {!TABS.includes(path) && <Toast bottom={16} />}
    </View>
  );
}

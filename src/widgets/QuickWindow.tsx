// What a widget opens for typing: the app's quick add in a small window over the home screen. It closes itself after Add.
import { loadAsync } from 'expo-font';
import React, { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { rs } from '../core/calc';
import { schedule } from '../core/notify';
import { load } from '../store';
import { FONTS } from '../theme/fonts';
import { Btn, css, T, Tap } from '../ui/kit';
import { QuickAdd } from '../ui/QuickAdd';
import { AppProvider, useApp } from '../ui/use';
import { refresh } from './android';
const close = () => BackHandler.exitApp();
export function QuickWindow() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Window />
      </AppProvider>
    </SafeAreaProvider>
  );
}
function Window() {
  const { s, v, c, t } = useApp(),
    [ready, setReady] = useState(false);
  useEffect(() => {
    void loadAsync(FONTS[t.look.id].files)
      .catch(() => {})
      .then(() => setReady(true));
  }, []);
  const done = () => {
    schedule(load());
    void refresh().finally(close);
  };
  if (!ready) return null;
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={close} />
      <SafeAreaView
        edges={['bottom']}
        style={{ margin: 12, backgroundColor: c.card, borderRadius: Math.max(18, t.look.r), width: 'auto', maxWidth: 520 }}
      >
        <View style={{ padding: 16 }}>
          <View style={[css.row, { marginBottom: 10 }]}>
            <T b size={20} style={{ flex: 1 }}>
              {rs(Math.abs(v.rest))} {v.rest < 0 ? 'over today' : 'left today'}
            </T>
            <Tap onPress={close} style={{ paddingHorizontal: 8 }}>
              <T color={c.link}>Close</T>
            </Tap>
          </View>
          {s.ready ? (
            <QuickAdd focus="window" small onDone={done} />
          ) : (
            <>
              <T style={{ marginBottom: 12 }}>Open Ila once to set it up.</T>
              <Btn text="Close" onPress={close} />
            </>
          )}
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

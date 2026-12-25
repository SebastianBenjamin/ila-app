import { loadAsync } from 'expo-font';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { say } from '../store';
import { FONTS } from '../theme/fonts';
import { Btn, Card, Page, T } from '../ui/kit';
import { useApp } from '../ui/use';
import { WidgetPic } from '../ui/WidgetPic';
import { pin } from '../widgets/bridge';
import { type Design, TOOLS } from '../widgets/designs';
import { LOOK_WIDGETS } from '../widgets/looks';
export default function Widgets() {
  const { c, t } = useApp(),
    [w, setW] = useState(0);
  // Each design's widget has its own letters.
  useEffect(() => void loadAsync(Object.assign({}, ...Object.values(FONTS).map(f => f.files))).catch(() => {}), []);
  // The widget of the design in use comes first, or the one a link asked for: widgets?first=Moon
  const { first } = useLocalSearchParams<{ first?: string }>(),
    asked = [...TOOLS, ...LOOK_WIDGETS].find(d => d.id === first),
    mine = (d: Design) => d !== asked && d.look === t.look.id,
    looks = [...LOOK_WIDGETS.filter(mine), ...LOOK_WIDGETS.filter(d => !mine(d) && d !== asked)];
  const add = async (id: string) => {
    try {
      if (!(await pin(id))) say('Touch and hold your home screen, then choose Widgets, Ila.');
    } catch {
      say('Touch and hold your home screen, then choose Widgets, Ila.');
    }
  };
  const show = (d: Design, i: number) => (
    <Card
      key={d.id}
      i={i}
      title={d.name}
      right={
        <T size={14} dim>
          starts {d.cells[0]} by {d.cells[1]}
        </T>
      }
    >
      <T size={14} dim style={{ marginTop: -6, marginBottom: 12 }}>
        {d.about}
      </T>
      <View style={{ alignItems: 'center', backgroundColor: '#3f7a80', borderRadius: 18, paddingVertical: 18 }}>
        {w > 0 && <WidgetPic id={d.id} width={w - 32 - 20} />}
      </View>
      <Btn style={{ marginTop: 12 }} text="Add to home screen" onPress={() => void add(d.id)} />
    </Card>
  );
  return (
    <Page title="Widgets">
      <T color={c.gink} style={{ marginBottom: 14 }}>
        To resize one on your home screen, touch and hold it, let go, then drag its edges. It changes its layout to fit. Every plus opens a
        small quick add window.
      </T>
      <View onLayout={e => setW(e.nativeEvent.layout.width)}>
        {asked && show(asked, 0)}
        <Group title="One for each design" about="Each keeps its own look and the colours you chose for it." />
        {looks.map(show)}
        <Group title="For every day" about="These wear the design the app uses now." />
        {TOOLS.filter(d => d !== asked).map(show)}
      </View>
    </Page>
  );
}
function Group({ title, about }: { title: string; about: string }) {
  const { c } = useApp();
  return (
    <View style={{ marginTop: 8, marginBottom: 12 }}>
      <T b size={20} color={c.gink}>
        {title}
      </T>
      <T size={14} color={c.gdim}>
        {about}
      </T>
    </View>
  );
}

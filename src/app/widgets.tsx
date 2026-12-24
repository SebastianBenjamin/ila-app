import React, { useState } from 'react';
import { View } from 'react-native';
import { say } from '../store';
import { Btn, Card, Page, T } from '../ui/kit';
import { useApp } from '../ui/use';
import { WidgetPic } from '../ui/WidgetPic';
import { pin } from '../widgets/bridge';
import { DESIGNS } from '../widgets/designs';
export default function Widgets() {
  const { c } = useApp(),
    [w, setW] = useState(0);
  const add = async (id: string) => {
    try {
      if (!(await pin(id))) say('Touch and hold your home screen, then choose Widgets, Ila.');
    } catch {
      say('Touch and hold your home screen, then choose Widgets, Ila.');
    }
  };
  return (
    <Page title="Widgets">
      <T color={c.gink} style={{ marginBottom: 14 }}>
        They follow your design and colours. “Type chai 20” and every plus open a small quick add window over your home screen.
      </T>
      <View onLayout={e => setW(e.nativeEvent.layout.width)}>
        {DESIGNS.map((d, i) => (
          <Card
            key={d.id}
            i={i}
            title={d.name}
            right={
              <T size={14} dim>
                {d.cells[0]} by {d.cells[1]}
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
        ))}
      </View>
    </Page>
  );
}

import { router } from 'expo-router';
import React from 'react';
import { alerts } from '../core/alerts';
import { quiet } from '../store';
import { Card, Chip, Icon, Item, Page, T, Tap } from '../ui/kit';
import { useApp } from '../ui/use';
export default function Alerts() {
  const { s, now, c } = useApp(),
    l = alerts(s, now);
  return (
    <Page title="Notifications" right={<Chip text="Choose" onPress={() => router.push('/settings')} />}>
      <Card>
        {l.map((a, i) => (
          <Item
            key={a.id}
            first={!i}
            name={a.title}
            sub={a.text}
            onPress={() => router.push(a.to as never)}
            end={
              <Tap
                label={`Dismiss ${a.title}`}
                onPress={() => quiet(x => ({ ...x, hidden: [...x.hidden.slice(-80), a.id] }))}
                style={{ width: 40, alignItems: 'center' }}
              >
                <Icon name="x" size={20} color={c.dim} />
              </Tap>
            }
          />
        ))}
        {!l.length && <T dim>You are all caught up.</T>}
      </Card>
    </Page>
  );
}

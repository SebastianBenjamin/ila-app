import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { quickSpend } from '../src/core/actions';
import { fromIso } from '../src/core/dates';
import { empty, sample } from '../src/core/model';
import { LOOKS } from '../src/theme/theme';
import { DESIGNS, drawWidget, themeFor } from '../src/widgets/designs';
import type { Node } from '../src/widgets/node';
const NOW = fromIso('2026-12-24')!;
test('every design of the app has a widget, and the build knows all of them', () => {
  assert.deepEqual(DESIGNS.flatMap(d => d.look ?? []).sort(), LOOKS.map(l => l.id).sort());
  const names = [...readFileSync('app.config.ts', 'utf8').matchAll(/^ {4}widget\('(\w+)'.*, (\d), (\d)\),$/gm)].map(
    m => `${m[1]} ${m[2]} ${m[3]}`,
  );
  assert.deepEqual(names.sort(), DESIGNS.map(d => `${d.id} ${d.cells.join(' ')}`).sort());
});
test('widgets draw at any size without broken numbers', () => {
  const base = sample(NOW),
    states = [base, quickSpend(base, NOW, 'Headphones', 123456, 'Shopping'), { ...empty(), ready: true }];
  const look = (n: Node, at: string) => {
    if (n.k === 'svg') assert.ok(!/NaN|Infinity|undefined/.test(n.svg) && !/(width|height|r|rx)="-/.test(n.svg), at + n.svg);
    if (n.k === 'svg' || n.k === 'image') assert.ok(n.w >= 1 && n.h >= 1, at);
    if ('c' in n) n.c.forEach(x => look(x, at));
  };
  for (const s of states)
    for (const d of DESIGNS)
      for (const w of [57, 72, 110, 130, 156, 200, 229, 230, 300, 360, 420])
        for (const h of [48, 57, 72, 99, 103, 112, 156, 200, 229, 230, 300, 420, 560])
          look(drawWidget(d.id, s, NOW, themeFor(d.id, s), w, h), `${d.id} ${w}x${h} `);
});

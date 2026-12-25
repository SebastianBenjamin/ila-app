// One store for the app and the widgets. They can run in the same process, so both go through here.
import { useSyncExternalStore } from 'react';
import { tidy } from './core/kinds';
import { empty, KINDS, sample, State } from './core/model';
import { today } from './core/dates';
import * as disk from './core/storage';

let state: State | null = null,
  raw = '',
  undo: State | null = null,
  toast: { id: number; text: string } | null = null,
  n = 0;
const subs = new Set<() => void>(),
  saved = new Set<(s: State) => void>();
const tell = () => subs.forEach(f => f());
const merge = (d: Partial<State>): State => {
  const e = empty();
  return {
    ...e,
    ...d,
    daily: { ...e.daily, ...d.daily },
    kinds: tidy(d.kinds, KINDS),
    budgets: { ...e.budgets, ...d.budgets },
    alerts: { ...e.alerts, ...d.alerts },
    design: { ...e.design, ...d.design },
    widget: { ...e.widget, ...d.widget },
  };
};
export function load(): State {
  if (!state) {
    raw = disk.read() ?? '';
    try {
      state = raw ? merge(JSON.parse(raw)) : empty();
    } catch {
      state = empty();
    }
  }
  return state;
}
// Called when the app comes back to the front, in case a widget saved something meanwhile.
export function reload() {
  const r = disk.read() ?? '';
  if (r !== raw) {
    state = null;
    load();
    tell();
  }
}
export function save(next: State) {
  state = next;
  raw = JSON.stringify(next);
  disk.write(raw);
  tell();
  saved.forEach(f => f(next));
}
export const onSave = (f: (s: State) => void) => {
  saved.add(f);
  return () => {
    saved.delete(f);
  };
};
// A change the person made. It can be undone from the message at the bottom.
export function act(text: string, change: (s: State) => State) {
  const before = load();
  undo = before;
  toast = { id: ++n, text };
  save(change(before));
}
export const quiet = (change: (s: State) => State) => save(change(load()));
export function takeBack() {
  if (undo) {
    const u = undo;
    undo = null;
    toast = null;
    save(u);
  }
}
export function hideToast(id: number) {
  if (toast?.id === id) {
    toast = null;
    tell();
  }
}
export const say = (text: string) => {
  undo = null;
  toast = { id: ++n, text };
  tell();
};
const sub = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useState_ = () => useSyncExternalStore(sub, load, load);
export const useToast = () =>
  useSyncExternalStore(
    sub,
    () => toast,
    () => toast,
  );
export const canUndo = () => !!undo;
export const loadSample = () => {
  undo = null;
  toast = null;
  save(sample(today(), load().design));
};
export const startFresh = () => {
  undo = null;
  toast = null;
  save({ ...empty(), design: load().design });
};
export function restore(text: string) {
  const d = JSON.parse(text);
  if (d?.version !== 1 || !Array.isArray(d.spends) || !Array.isArray(d.accounts) || !d.accounts.length) throw new Error('not a backup');
  act('Backup restored', () => merge(d));
}

// Reminders are planned ahead on the phone itself, and planned again after every change.
import * as N from 'expo-notifications';
import { alerts, nextDate } from './alerts';
import { balance, billsBetween, calc, incomeBetween, owed, rs, sum } from './calc';
import { Day, inDays, periodStart, today, utc } from './dates';
import type { State } from './model';
N.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});
export type Note = { day: Day; hour: number; minute: number; title: string; body: string; to: string };
export function plan(s: State, now: Day): Note[] {
  const o: Note[] = [],
    add = (day: Day, title: string, body: string, to: string, hour = 9, minute = 0) => o.push({ day, hour, minute, title, body, to }),
    v = calc(s, now),
    until = now + 40;
  if (s.alerts.bill)
    for (const d of billsBetween(s, now, until))
      if (!d.paid)
        for (const k of [1, 0])
          add(d.day - k, `${d.bill.name} is due ${inDays(k)}`, `${rs(d.bill.amount)}. Tap to mark it paid.`, '/bills');
  if (s.alerts.inc)
    for (const d of incomeBetween(s, now, until))
      if (!d.got && d.source.remind >= 0)
        add(
          d.day - d.source.remind,
          d.source.remind ? `${d.source.name} comes ${inDays(d.source.remind)}` : `Did ${d.source.name} arrive?`,
          `${rs(d.source.amount)}. Tap to add it.`,
          '/income',
          10,
        );
  if (s.alerts.owe)
    for (const l of s.loans)
      if (owed(l) > 0 && l.due !== null && l.due >= now && l.due <= until)
        add(l.due, l.kind === 'lent' ? `${l.who} should pay you back today` : `Pay ${l.who} back today`, rs(owed(l)), '/owe');
  if (s.alerts.card)
    for (const a of s.accounts)
      if (a.type === 'card' && a.dueDate && balance(s, a) < 0) {
        const d = nextDate(now, a.dueDate);
        add(
          Math.max(now, d - 5),
          `${a.name} bill is due ${inDays(Math.min(5, d - now))}`,
          `${rs(-balance(s, a))} is owed now.`,
          '/accounts',
        );
      }
  if (s.alerts.jar && s.jars.some(j => j.monthly))
    add(periodStart(v.period + 1, s.payday), 'Fill your jars', `${rs(sum(s.jars, j => j.monthly))} is set aside for them.`, '/jars', 10);
  if (s.alerts.morn && s.daily.own)
    for (let d = now; d < now + 7; d++)
      add(d, `${rs(Math.max(0, Math.min(v.limitOn(d), v.free)))} for today`, 'Your amount for the day.', '/', 8);
  // The evening reminder skips today once something is logged. It is planned a week ahead, and stays quiet if the app is not opened for longer.
  if (s.alerts.eve) {
    const [h, m] = s.eveningAt.split(':').map(Number);
    for (let d = v.today.length ? now + 1 : now; d < now + 7; d++) add(d, 'Log today’s spending', 'It takes a few seconds.', '/add', h, m);
  }
  return o
    .filter(x => x.day >= now)
    .sort((a, b) => a.day - b.day || a.hour - b.hour)
    .slice(0, 60);
}
const at = (n: Note) => {
  const t = utc(n.day);
  return new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), n.hour, n.minute);
};
let timer: ReturnType<typeof setTimeout> | undefined,
  over = '';
export function schedule(s: State) {
  clearTimeout(timer);
  timer = setTimeout(() => void run(s).catch(() => {}), 1500);
}
async function run(s: State) {
  if (!(await N.getPermissionsAsync()).granted || !s.ready) return;
  await N.setNotificationChannelAsync('money', { name: 'Reminders', importance: N.AndroidImportance.DEFAULT });
  await N.cancelAllScheduledNotificationsAsync();
  for (const n of plan(s, today()))
    if (at(n).getTime() > Date.now() + 5000)
      await N.scheduleNotificationAsync({
        content: { title: n.title, body: n.body, data: { to: n.to } },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at(n), channelId: 'money' },
      });
  // Overspending is told once, at the moment it happens.
  const a = alerts(s, today()).find(x => x.kind === 'over');
  if (a && over && a.id !== over)
    await N.scheduleNotificationAsync({ content: { title: a.title, body: a.text, data: { to: a.to } }, trigger: null });
  over = a?.id ?? 'none';
}
export const allowed = async () => (await N.getPermissionsAsync()).granted;
export const ask = async () => (await N.requestPermissionsAsync()).granted;
export const onOpen = (go: (to: string) => void) => {
  const last = N.getLastNotificationResponse(),
    to = last?.notification.request.content.data?.to;
  if (typeof to === 'string') {
    N.clearLastNotificationResponse();
    go(to);
  }
  const l = N.addNotificationResponseReceivedListener(r => {
    const x = r.notification.request.content.data?.to;
    if (typeof x === 'string') go(x);
  });
  return () => l.remove();
};

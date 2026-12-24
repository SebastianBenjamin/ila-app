// Runs inside the small web view that shows the 3D trees. The app sends it what to draw.
import { trees } from './trees.js';
const post = m => {
  const t = JSON.stringify(m);
  window.ReactNativeWebView ? window.ReactNativeWebView.postMessage(t) : parent.postMessage(t, '*');
};
let still = false,
  shown = true,
  engine = null,
  last = null;
function show(m) {
  last = m;
  try {
    engine ??= make();
  } catch {
    return post({ failed: true });
  }
  still = m.still;
  shown = m.shown;
  const fresh = engine.show(m.id, m.colors, m.first);
  const green = engine.set(m.list, m.month, m.over);
  if (m.open || fresh) engine.open();
  post({ green });
}
function make() {
  const e = trees({ still: () => still, active: () => shown, tell: text => post({ tell: text || '' }) });
  document.body.append(e.canvas);
  return e;
}
window.tree = show;
addEventListener('message', e => {
  try {
    const m = JSON.parse(e.data);
    if (m.id) show(m);
  } catch {}
});
addEventListener('resize', () => last && show({ ...last, open: false }));
post({ ready: true });

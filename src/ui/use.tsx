import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { calc, View } from '../core/calc';
import { Day, today } from '../core/dates';
import { State } from '../core/model';
import { reload, useState_ } from '../store';
import { FONTS } from '../theme/fonts';
import { Theme, themeOf, Vars } from '../theme/theme';
export type App = { s: State; now: Day; v: View; t: Theme; c: Vars; font: { regular: string; bold: string } };
const Ctx = createContext<App>(null as never);
export const useApp = () => useContext(Ctx);
export function AppProvider({ children }: { children: React.ReactNode }) {
  const s = useState_(),
    [now, setNow] = useState(today);
  // A new day can start while the app is open, or while it is in the background.
  useEffect(() => {
    const f = () => {
        setNow(today());
        reload();
      },
      a = AppState.addEventListener('change', x => x === 'active' && f()),
      i = setInterval(() => setNow(today()), 30000);
    return () => {
      a.remove();
      clearInterval(i);
    };
  }, []);
  const v = useMemo(() => calc(s, now), [s, now]),
    t = useMemo(() => themeOf(s.design), [s.design]);
  const app = useMemo(() => ({ s, now, v, t, c: t.v, font: FONTS[t.look.id] }), [s, now, v, t]);
  return <Ctx.Provider value={app}>{children}</Ctx.Provider>;
}

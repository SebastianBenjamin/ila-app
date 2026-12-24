import type { State } from './model';
export const schedule = (_: State) => {};
export const allowed = async () => false;
export const ask = async () => false;
export const onOpen = (_: (to: string) => void) => () => {};

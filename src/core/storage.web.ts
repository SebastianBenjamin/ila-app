// Only for trying the app in a browser while developing.
const box = () => (typeof localStorage === 'undefined' ? null : localStorage);
export const read = () => box()?.getItem('money') ?? null;
export const write = (v: string) => box()?.setItem('money', v);

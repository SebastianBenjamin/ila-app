import icons from './icons.json';
export type IconName =
  | 'Food'
  | 'Transport'
  | 'Shopping'
  | 'Home'
  | 'Fun'
  | 'today'
  | 'plan'
  | 'jars'
  | 'accounts'
  | 'spending'
  | 'bills'
  | 'budgets'
  | 'plus'
  | 'minus'
  | 'ok'
  | 'bag'
  | 'x'
  | 'card'
  | 'theme'
  | 'bell'
  | 'people';
const all = icons as unknown as Record<string, Record<string, [string, string]>>;
export const iconSvg = (name: IconName, color: string, set: string) => {
  const [box, body] = all[set][name];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="24" height="24">${body.replaceAll('currentColor', color)}</svg>`;
};

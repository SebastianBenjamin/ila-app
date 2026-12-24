import * as X from 'xlsx';
import { book, fileName } from './book';
import { Day, iso, today } from './dates';
import type { State } from './model';
const save = (name: string, b: Blob) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = name;
  a.click();
};
export const exportExcel = async (s: State, a: Day, z: Day) =>
  save(fileName(a, z), new Blob([X.write(book(s, a, z), { type: 'array', bookType: 'xlsx' })]));
export const exportBackup = async (s: State) => save(`money backup ${iso(today())}.json`, new Blob([JSON.stringify(s)]));
export const pickBackup = () =>
  new Promise<string | null>(ok => {
    const i = document.createElement('input');
    i.type = 'file';
    i.onchange = () => (i.files?.[0] ? i.files[0].text().then(ok) : ok(null));
    i.click();
  });

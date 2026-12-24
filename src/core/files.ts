import * as Picker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as X from 'xlsx';
import { book, fileName } from './book';
import { Day, iso, today } from './dates';
import type { State } from './model';
async function share(name: string, data: string | Uint8Array, mimeType: string) {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  await f.write(data);
  await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: name });
}
export const exportExcel = (s: State, a: Day, z: Day) =>
  share(
    fileName(a, z),
    new Uint8Array(X.write(book(s, a, z), { type: 'array', bookType: 'xlsx' }) as ArrayBuffer),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
export const exportBackup = (s: State) => share(`money backup ${iso(today())}.json`, JSON.stringify(s), 'application/json');
export async function pickBackup(): Promise<string | null> {
  const r = await Picker.getDocumentAsync({
    type: ['application/json', 'application/octet-stream', 'text/plain'],
    copyToCacheDirectory: true,
  });
  return r.canceled ? null : new File(r.assets[0].uri).text();
}

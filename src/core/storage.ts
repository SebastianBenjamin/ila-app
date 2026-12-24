import Storage from 'expo-sqlite/kv-store';
export const read = () => Storage.getItemSync('money');
export const write = (v: string) => Storage.setItemSync('money', v);

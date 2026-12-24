import { requestPinWidget } from 'react-native-android-widget';
import { refresh } from './android';
let timer: ReturnType<typeof setTimeout> | undefined;
export const refreshWidgets = () => {
  clearTimeout(timer);
  timer = setTimeout(() => void refresh(), 400);
};
export const pin = (widgetName: string) => requestPinWidget({ widgetName });

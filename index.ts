import 'expo-router/entry';
import { AppRegistry } from 'react-native';
import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { onWidget } from './src/widgets/android';
import { QuickWindow } from './src/widgets/QuickWindow';
registerWidgetTaskHandler(onWidget);
AppRegistry.registerComponent('QuickAdd', () => QuickWindow);

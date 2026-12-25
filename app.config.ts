import type { ConfigContext, ExpoConfig } from 'expo/config';
import type { WithAndroidWidgetsParams } from 'react-native-android-widget';

// Change this to your own before you put the app on a store. It cannot change afterwards.
const id = 'com.benjaminsebastian.ila';

// The app icon. To change it, use another name from this list, then build again.
const ICONS = { 'paper-cut': '#063d23', 'budget-ring': '#0d2119', 'ring-and-leaf': '#073b25', 'leaf-ring': '#073b25' };
const icon: keyof typeof ICONS = 'paper-cut';
const art = (kind = '') => `./assets/icons/${icon}${kind}.png`;

const cell = (n: number) => `${n * 73 - 16}dp` as const;
const widget = (name: string, label: string, description: string, w: number, h: number): WithAndroidWidgetsParams['widgets'][number] => ({
  name,
  label,
  description,
  minWidth: cell(w),
  minHeight: cell(h),
  targetCellWidth: w,
  targetCellHeight: h,
  previewImage: `./assets/widgets/${name}.png`,
  resizeMode: 'horizontal|vertical',
  widgetCategory: 'home_screen',
  updatePeriodMillis: 1800000,
});
const widgets: WithAndroidWidgetsParams = {
  // Widgets find fonts by file name.
  fonts: [
    './node_modules/@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf',
    './node_modules/@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf',
    './node_modules/@expo-google-fonts/saira-semi-condensed/400Regular/SairaSemiCondensed_400Regular.ttf',
    './node_modules/@expo-google-fonts/saira-semi-condensed/600SemiBold/SairaSemiCondensed_600SemiBold.ttf',
    './node_modules/@expo-google-fonts/lexend/400Regular/Lexend_400Regular.ttf',
    './node_modules/@expo-google-fonts/lexend/600SemiBold/Lexend_600SemiBold.ttf',
    './node_modules/@expo-google-fonts/baloo-2/400Regular/Baloo2_400Regular.ttf',
    './node_modules/@expo-google-fonts/baloo-2/700Bold/Baloo2_700Bold.ttf',
    './node_modules/@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf',
    './node_modules/@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf',
    './node_modules/@expo-google-fonts/space-grotesk/400Regular/SpaceGrotesk_400Regular.ttf',
    './node_modules/@expo-google-fonts/space-grotesk/600SemiBold/SpaceGrotesk_600SemiBold.ttf',
    './node_modules/@expo-google-fonts/nunito/400Regular/Nunito_400Regular.ttf',
    './node_modules/@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf',
    './node_modules/@expo-google-fonts/fraunces/400Regular/Fraunces_400Regular.ttf',
    './node_modules/@expo-google-fonts/fraunces/600SemiBold/Fraunces_600SemiBold.ttf',
    './node_modules/@expo-google-fonts/bitter/400Regular/Bitter_400Regular.ttf',
    './node_modules/@expo-google-fonts/bitter/700Bold/Bitter_700Bold.ttf',
    './node_modules/@expo-google-fonts/rubik/400Regular/Rubik_400Regular.ttf',
    './node_modules/@expo-google-fonts/rubik/700Bold/Rubik_700Bold.ttf',
    './node_modules/@expo-google-fonts/archivo/400Regular/Archivo_400Regular.ttf',
    './node_modules/@expo-google-fonts/archivo/800ExtraBold/Archivo_800ExtraBold.ttf',
    './node_modules/@expo-google-fonts/quicksand/500Medium/Quicksand_500Medium.ttf',
    './node_modules/@expo-google-fonts/quicksand/700Bold/Quicksand_700Bold.ttf',
    './node_modules/@expo-google-fonts/poppins/400Regular/Poppins_400Regular.ttf',
    './node_modules/@expo-google-fonts/poppins/600SemiBold/Poppins_600SemiBold.ttf',
    './node_modules/@expo-google-fonts/signika/400Regular/Signika_400Regular.ttf',
    './node_modules/@expo-google-fonts/signika/600SemiBold/Signika_600SemiBold.ttf',
    './node_modules/@expo-google-fonts/bricolage-grotesque/400Regular/BricolageGrotesque_400Regular.ttf',
    './node_modules/@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf',
    './node_modules/@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf',
    './node_modules/@expo-google-fonts/figtree/800ExtraBold/Figtree_800ExtraBold.ttf',
  ],
  // The same names as in src/widgets. `npm run check` compares the two lists.
  widgets: [
    widget('QuickAdd', 'Quick add', 'Type a name and amount, or tap one you buy often', 4, 2),
    widget('TwoTaps', 'Two taps', 'Pick a type, then an amount', 4, 3),
    widget('Week', 'Seven days', 'Each day against its amount', 4, 2),
    widget('TodayList', "Today's list", 'What you bought today', 4, 3),
    widget('Strip', 'Strip', 'One thin row with quick taps', 4, 1),
    widget('Sunset', 'Sunset', 'The sun goes down as you spend', 4, 2),
    widget('Dial', 'Dial', 'The needle climbs as you spend', 2, 2),
    widget('MonthRing', 'Month ring', 'A dot for each day of the month', 2, 2),
    widget('ChaiGlass', 'Chai glass', 'You drink the tea as you spend', 2, 2),
    widget('Metro', 'Metro line', 'The train reaches payday', 4, 2),
    widget('Battery', 'Battery', 'Ten cells for the day', 2, 2),
    widget('Month', 'Calendar', 'A stronger square is a costlier day', 4, 3),
    widget('Moon', 'Moon', 'A full moon when nothing is spent', 2, 2),
    widget('Trail', 'Trail', 'Your month as a climb to the flag', 4, 2),
    widget('Coins', 'Coin stacks', 'Eighteen coins for the day', 4, 2),
    widget('Poster', 'Poster', 'The number as large as it goes', 2, 2),
    widget('Garden', 'Garden', 'A green leaf for each good day', 4, 2),
    widget('Tree', 'Soft 3D tree', 'Leaves dry as you spend', 2, 3),
    widget('GlossyTree', 'Glossy garden tree', 'Leaves dry as you spend', 2, 3),
    widget('PaperTree', 'Paper craft tree', 'Leaves dry as you spend', 2, 3),
    widget('LayeredTree', 'Layered paper tree', 'Leaves dry as you spend', 2, 3),
  ],
};
// The smallest size of each widget in dp: one cell is about 40, two 110, three 180. Those not named here go down to one cell.
const least: Record<string, [number, number]> = {
  QuickAdd: [110, 40],
  TwoTaps: [180, 110],
  Week: [110, 40],
  TodayList: [110, 40],
  Strip: [110, 40],
};
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Ila',
  slug: 'ila',
  version: '1.1.2',
  scheme: 'moneyapp',
  orientation: 'portrait',
  icon: art(),
  userInterfaceStyle: 'automatic',
  android: {
    package: id,
    versionCode: 4,
    adaptiveIcon: { foregroundImage: art('-front'), backgroundColor: ICONS[icon], monochromeImage: art('-mono') },
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
    allowBackup: true,
  },
  ios: { bundleIdentifier: id },
  web: { bundler: 'metro', output: 'single' },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-sqlite',
    'expo-sharing',
    ['expo-splash-screen', { image: art('-front'), imageWidth: 160, backgroundColor: ICONS[icon] }],
    ['expo-notifications', { icon: art('-mono'), color: '#2ea153' }],
    ['./plugins/widget-sizes', Object.fromEntries(widgets.widgets.map(w => [w.name, least[w.name] ?? [40, 40]]))],
    ['react-native-android-widget', widgets],
    './plugins/quick-window',
  ],
  experiments: { typedRoutes: false },
});

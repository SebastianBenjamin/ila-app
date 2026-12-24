// Adds a second, see-through Android screen. Widgets open it over the home screen for typing a spend, so the whole app does not come up.
const { withAndroidManifest, withAndroidStyles, withDangerousMod, AndroidConfig } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');
const NAME = '.QuickAddActivity',
  THEME = 'Theme.QuickAdd';
const java = pkg => `package ${pkg};

import android.os.Bundle;

import com.facebook.react.ReactActivity;
import com.facebook.react.ReactActivityDelegate;
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint;
import com.facebook.react.defaults.DefaultReactActivityDelegate;

public class QuickAddActivity extends ReactActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(null);
    }

    @Override
    protected String getMainComponentName() {
        return "QuickAdd";
    }

    @Override
    protected ReactActivityDelegate createReactActivityDelegate() {
        return new DefaultReactActivityDelegate(this, getMainComponentName(), DefaultNewArchitectureEntryPoint.getFabricEnabled());
    }
}
`;
module.exports = config => {
  config = withAndroidManifest(config, c => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    app.activity = (app.activity ?? []).filter(a => a.$['android:name'] !== NAME);
    app.activity.push({
      $: {
        'android:name': NAME,
        'android:theme': `@style/${THEME}`,
        'android:exported': 'true',
        'android:taskAffinity': '',
        'android:excludeFromRecents': 'true',
        'android:launchMode': 'singleTask',
        'android:windowSoftInputMode': 'adjustResize|stateVisible',
        'android:configChanges': 'keyboard|keyboardHidden|orientation|screenSize|screenLayout|uiMode|smallestScreenSize',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
          category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
          data: [{ $: { 'android:scheme': 'moneyapp-quick' } }],
        },
      ],
    });
    return c;
  });
  config = withAndroidStyles(config, c => {
    const list = c.modResults.resources.style ?? [];
    c.modResults.resources.style = [
      ...list.filter(s => s.$.name !== THEME),
      {
        $: { name: THEME, parent: 'Theme.AppCompat.DayNight.NoActionBar' },
        item: [
          { $: { name: 'android:windowIsTranslucent' }, _: 'true' },
          { $: { name: 'android:windowBackground' }, _: '@android:color/transparent' },
          { $: { name: 'android:colorBackgroundCacheHint' }, _: '@null' },
          { $: { name: 'android:backgroundDimEnabled' }, _: 'true' },
          { $: { name: 'android:backgroundDimAmount' }, _: '0.5' },
        ],
      },
    ];
    return c;
  });
  return withDangerousMod(config, [
    'android',
    c => {
      const pkg = c.android.package,
        dir = path.join(c.modRequest.platformProjectRoot, 'app/src/main/java', ...pkg.split('.'));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'QuickAddActivity.java'), java(pkg));
      return c;
    },
  ]);
};

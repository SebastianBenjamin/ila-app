// Lets people make a widget smaller than it starts. Without this Android takes the starting size as the smallest one.
// Must stand before react-native-android-widget in the plugins list: the plugin named last writes its files first.
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');
module.exports = (config, least) =>
  withDangerousMod(config, [
    'android',
    c => {
      for (const [name, [w, h]] of Object.entries(least)) {
        const file = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml', `widgetprovider_${name.toLowerCase()}.xml`);
        const xml = fs.readFileSync(file, 'utf8').replace(/\n\s*android:minResize(Width|Height)="[^"]*"/g, '');
        fs.writeFileSync(
          file,
          xml.replace(/(android:minHeight="[^"]*")/, `$1\n    android:minResizeWidth="${w}dp"\n    android:minResizeHeight="${h}dp"`),
        );
      }
      return c;
    },
  ]);

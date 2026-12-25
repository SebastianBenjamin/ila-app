# Ila

Ila means "leaf" in Malayalam. It is a money planner for Android, made with Expo SDK 58 and React Native 0.88. All data stays on the phone, in SQLite.

## Put it on your phone

Expo Go will not work, because the widgets and the quick add window are native code. Use one of these.

**A. With Android Studio.** Install Android Studio (SDK and JDK 17), connect the phone with USB debugging on, then:

    npm install
    npx expo run:android --variant release

**B. With GitHub, nothing to install.** Put this folder in a private repository. Every push to `main` builds the APK. When it is done, open the repository's Releases page on the phone and tap `ila.apk`.

**C. With Expo's build service.** Needs a free Expo account.

    npm install
    npx eas-cli login
    npm run apk

These APKs are signed with a test key, which is fine for your own phone. For the Play Store, make your own key and change `id` in `app.config.ts` first.

## Day to day

    npm run web      # quick look in a browser (no widgets or notifications)
    npm run android  # development build on a phone
    npm run check    # types and money tests
    npm run trees    # packs tree-source/ into assets/tree.html again

## Where things are

- `src/core` all the money rules, with no screen code. `calc.ts` works out the daily amount, `actions.ts` holds every change, `quick.ts` reads what is typed, `book.ts` makes the Excel file, `notify.ts` plans reminders.
- `src/core/kinds.ts` spending categories and their weights for the auto split.
- `src/store.ts` the one store, shared by the app and the widgets.
- `src/theme` the 16 looks and their colours. `looks.json` has the palettes, `theme.ts` works out the rest from three colours.
- `src/app` the pages (Expo Router). `src/ui` shared parts, the Today pictures (`heroes.tsx`), jars and charts.
- `src/widgets/looks.ts` one widget for each design, `designs.ts` the five everyday ones, `parts.ts` what they share. `android.tsx` draws them on the phone, `html.ts` on the web.
- `assets/icons` four app icons. Pick one with `icon` in `app.config.ts`, then build again.
- `plugins/widget-sizes.js` how small each widget can be made.
- `plugins/quick-window.js` adds the small see-through screen a widget opens for typing.

## Good to know

- Android redraws widgets when something changes and about every 30 minutes, so just after midnight a widget can show yesterday for a while.
- The evening reminder is planned 7 days ahead. If the app and widgets are not touched for longer than that, it goes quiet.
- Removing the app removes its data. Settings has Save a backup and Restore.

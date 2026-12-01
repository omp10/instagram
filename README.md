# Picora

A photo and video sharing web app that looks and works like a modern social photo app, with original branding. It's frontend only for now: all data lives in your browser, behind a service layer that a real backend can replace later.

## Run it

```powershell
npm install
npm run dev
```

Then open http://localhost:5180.

**Demo login:** `demo@picora.app` (or username `alex.rivera`), password `picora123`. The login page also has a "Log in with the demo account" button. You can reset the demo data under Settings → Help.

## Renaming and wording
- **App name and logo colours:** `src/constants/brand.ts`. The script wordmark uses the `Grand Hotel` Google Font, which is loaded in `index.html`.
- **Vocabulary:** `src/constants/terms.ts`. Like is "Slay", follow is "Stan" / "Unstan", and Reels are "Vibes".
- **Logo:** `public/logo.svg` (favicon/app icon) and `src/components/ui/Logo.tsx`.

## Structure

```
src/
  constants/     brand + terms
  services/
    types.ts     data model + service interfaces (the backend contract)
    local/       localStorage + IndexedDB implementations
    index.ts     picks the implementations: swap these for API clients later
  data/seed.ts   demo accounts, posts, stories, vibes, messages (fictional people)
  store/         zustand: auth, settings (theme, mute), ui (panels, toasts)
  components/    ui kit, layout (sidebar, mobile header/tabs, panels), post, feed, ...
  pages/         one folder per area
scripts/fetch-media.mjs   downloads + resizes free-license demo media into public/demo
```

### Adding a backend later
Implement the interfaces in `src/services/types.ts` (for example `src/services/api/*`) and point `src/services/index.ts` at them. Services call `emit(topic)` from `src/lib/bus.ts` after changes so screens refresh. An API version can do the same after mutations, or after websocket events.

## Demo media
The photos come from Unsplash (Unsplash License) and the video clips from Mixkit (Mixkit Free License). See `CREDITS.md`. To fetch the media again, run `node scripts/fetch-media.mjs`.

## Not included yet
- A real server, real authentication and real-time messaging. Replies in Messages are simulated.

## Android APK
The app is wrapped with Capacitor (`capacitor.config.ts`, `android/`). To rebuild the debug APK:

```powershell
npm run build
npx cap sync android
cd android; .\gradlew.bat assembleDebug
```

The output is `android/app/build/outputs/apk/debug/app-debug.apk`. To regenerate the icons and splash from `public/logo.svg`, run `node scripts/android-assets.mjs`.

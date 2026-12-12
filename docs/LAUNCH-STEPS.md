# Path to the App Store and Google Play

Publisher: DayoLabs LLC. **App name is being changed** (the first name was taken). Pick the final name, and use a name-independent bundle ID such as `com.dayolabs.daily` for iOS and Android *before* creating store entries. The ID cannot change afterwards.

## What is built (in `mobile/`)
- Expo SDK 58 app: Today, Plan, Health, Profile, History, Insights, Wrap-up, Journal, Onboarding, Paywall.
- Local-first storage, with per-item sync to Firestore when signed in (`src/sync.ts`, unit-tested).
- Sign in with Apple and Google (hidden unless configured), account deletion, data export.
- RevenueCat subscriptions (entitlement `plus`). Until keys exist, nothing is locked.
- Local reminders and read-only calendar.

## What only you can do

### 1. Firebase (console.firebase.google.com, project `daily-tracker-9ddd5`)
1. Authentication > Sign-in method: enable **Apple** and **Google**.
2. Project settings > add an **iOS app** and an **Android app** with the final bundle ID/package.
3. Android: add the SHA-1 from `eas credentials` (Android) as a fingerprint.
4. Firestore > Rules: publish `firestore.rules` from this repo.
5. Authentication > Settings > Authorized domains: confirm `supadhyay11.github.io`.
6. Copy the Google **web client ID** and **iOS client ID** (Google Cloud > Credentials).

### 2. Apple
1. Developer account (DayoLabs LLC) must be active.
2. Identifiers: create the App ID with **Sign in with Apple** enabled.
3. App Store Connect: create the app, then the subscriptions (group "Plus"): monthly $3.99, yearly $29.99 with a 7-day free trial, and optional lifetime $59.99 (non-consumable).
4. Add the privacy policy URL: https://supadhyay11.github.io/daily-tracker/privacy.html

### 3. Google Play
1. Play Console: create the app, then subscriptions `plus_monthly`, `plus_yearly` (7-day trial) and in-app product `plus_lifetime`.
2. Complete Data safety (data is stored on device; optional account sync in Firebase; no ads, no tracking) and content rating.

### 4. RevenueCat (app.revenuecat.com)
1. Create a project with an iOS and an Android app; connect store credentials.
2. Entitlement named exactly `plus`; attach the products.
3. Offering "default" with monthly, annual and lifetime packages.
4. Copy the iOS and Android public SDK keys.

### 5. Environment values (put in `mobile/eas.json` `env`, or EAS secrets)
```
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
EXPO_PUBLIC_REVENUECAT_IOS_KEY
EXPO_PUBLIC_REVENUECAT_ANDROID_KEY
```
Also add `GoogleService-Info.plist` / `google-services.json` paths if the Google sign-in plugin asks.

### 6. Build and test (on your laptop)
1. `cd mobile && npm install`
2. `npx eas-cli login` then `npx eas-cli init`
3. `npx eas-cli build --profile development --platform all`; install, then test sign-in, a purchase (sandbox), reminders, calendar, delete account.
4. `npx eas-cli build --profile production --platform all`, then `npx eas-cli submit`.

### 7. Listing
Use `docs/STORE-LISTING.md`. Still needed: support email and URL, screenshots (can be generated from the preview).

## Known limitations in v1
- Not connected to the old web app's data.
- Facebook sign-in dropped; widgets not built; tasks do not roll over to other days.
- Real sign-in, sync, purchases, reminders and calendar have not run on a device yet; the first development build is the real test.
- Deleting an account removes cloud data and the Firebase user; Apple token revocation is a follow-up Apple may ask for.

# Antly: path to the App Store and Google Play

Bundle ID (iOS) and package (Android): `com.dayolabs.antly`. Publisher: DayoLabs LLC.

## Blockers before a store review will pass
1. **Sign-in is a stub.** The Apple, Google and Facebook buttons only show "coming soon". Apple rejects visible but non-working login, and requires Sign in with Apple when other social logins exist. Either wire real sign-in or hide the buttons for version 1.
2. **The paywall does not purchase.** Store review needs real in-app purchases (RevenueCat plus products in App Store Connect and Play Console), or ship version 1 free with the paywall hidden.
3. **Reminders and calendar are untested on a real phone.** Test with a development build first.
4. **Sync is not connected.** Data lives on the device only.

## Steps that need your accounts (run on your laptop)
1. Create a free Expo account at expo.dev (use admin@dayolabs.com).
2. In `mobile/`: `npm install`, `npx eas-cli login`, `npx eas-cli init`.
3. Test build: `npx eas-cli build --profile development --platform ios` (and android), install it, and try reminders and the calendar.
4. In App Store Connect: create the app (bundle ID `com.dayolabs.antly`). In Play Console: create the app.
5. Production builds: `npx eas-cli build --profile production --platform all`, then `npx eas-cli submit`.
6. Add screenshots, listing text (docs/STORE-LISTING.md), privacy answers, and submit for review.

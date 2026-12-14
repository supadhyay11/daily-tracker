# Turning on Apple and Facebook sign-in

The app code is ready. Each method also has to be switched on in Firebase, with a one-time setup at the provider. Google is already on.

All steps start in the Firebase console: project **daily-tracker-9ddd5** > Build > Authentication > Sign-in method.

Also add your own domain under Authentication > Settings > Authorized domains when you move off `supadhyay11.github.io`.

## Facebook
1. Go to developers.facebook.com > My Apps > Create App (type: Consumer or "Authenticate and request data from users").
2. Add the **Facebook Login** product (Web).
3. In Firebase, enable **Facebook** and note the "OAuth redirect URI" shown there.
4. In the Meta app: Facebook Login > Settings > paste that URI under "Valid OAuth Redirect URIs".
5. Copy the Meta **App ID** and **App Secret** (Settings > Basic) into the Firebase Facebook provider and save.
6. In Meta Settings > Basic add the Privacy Policy URL: `https://supadhyay11.github.io/daily-tracker/privacy.html` and a data-deletion method (the in-app "Delete all my data" button; describe it in the field).
7. The app works for you and added testers while in Development mode. Switch it to **Live** before inviting the public.

## Apple
Requires a paid Apple Developer account ($99/year).
1. developer.apple.com > Certificates, IDs & Profiles > Identifiers > register an **App ID** (later used by the native app) with "Sign in with Apple" enabled.
2. Register a **Services ID** (for web sign-in), enable Sign in with Apple, and configure it:
   - Domain: `daily-tracker-9ddd5.firebaseapp.com`
   - Return URL: `https://daily-tracker-9ddd5.firebaseapp.com/__/auth/handler`
3. Keys > create a key with Sign in with Apple enabled. Download the `.p8` file once and note the Key ID and your Team ID.
4. In Firebase enable **Apple** and enter the Services ID, Team ID, Key ID and the private key contents.

## After enabling
- Open the app > cloud icon > try each button. A user who signed up with one method and later uses another with the same email gets a message to use the original one.
- Apple may hide the user's email; that works normally.
- App Store rule: if the iPhone app offers Google or Facebook, it must also offer Sign in with Apple, and it must let people delete their account in the app (already built).

## Expo mobile builds

Use the same Firebase project and enable each provider there. The instructions above for web redirects do not configure the native SDKs. Register com.dayolabs.antwise for both platforms.

- Google — Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID for both platforms and EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID for iOS. Register the Android signing certificate fingerprints for each build.
- Apple — Enable Sign in with Apple on the iOS App ID and regenerate the provisioning profile with the entitlement.
- Facebook — Register both native platforms in Meta, including the Android signing key hashes and MainActivity. Set EXPO_PUBLIC_FACEBOOK_APP_ID and EXPO_PUBLIC_FACEBOOK_CLIENT_TOKEN in the Expo build environment. Use the client token, never the app secret. Keep the app secret in Firebase. iOS uses Limited Login with a hashed nonce. Android uses an access token.

Rebuild the native binary when values change. Test onboarding and Settings on signed devices with test accounts. Verify cancellation, successful login, restart, sign-out and cloud sync. Use separate clean installations per account until account switching is tested because local entries persist on sign-out. The web preview only demonstrates the buttons.

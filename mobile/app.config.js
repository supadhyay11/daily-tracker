// Provider identifiers are set per build.
const base = require('./app.json').expo;

module.exports = () => {
  const plugins = [...base.plugins, 'expo-apple-authentication'];
  plugins.push(
    [
      '@kingstinct/react-native-healthkit',
      {
        background: false,
        NSHealthShareUsageDescription:
          'Show today’s steps and walking or running distance in Antwise. Readings stay on this phone.',
        NSHealthUpdateUsageDescription:
          'Antwise displays your daily steps and distance from Apple Health. Antwise only reads these totals and does not add or change health records.',
      },
    ],
    ['expo-build-properties', { android: { minSdkVersion: 26 } }],
    './healthRationale.js',
  );
  plugins.push(
    ['expo-local-authentication', { faceIDPermission: 'Unlock your private Antwise entries with Face ID.' }],
    [
      'expo-image-picker',
      {
        cameraPermission: false,
        microphonePermission: false,
        photosPermission: 'Choose your Antwise profile picture.',
      },
    ],
  );
  const clients = require('./google-clients.json');
  const iosClient = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || clients.ios;
  const webClient = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || clients.web;
  const valid = (value) => /^521984800225-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(value);
  if (process.env.EAS_BUILD_PLATFORM === 'ios' && process.env.EAS_BUILD_PROFILE === 'production' &&
      (!valid(iosClient) || !valid(webClient) || iosClient === webClient)) {
    throw new Error('Set the distinct Google iOS and web client IDs for daily-tracker-9ddd5 before building for TestFlight.');
  }
  if (webClient && iosClient) {
    // iosUrlScheme is the reversed iOS client ID: com.googleusercontent.apps.<id>
    const id = iosClient.replace('.apps.googleusercontent.com', '');
    plugins.push([
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: `com.googleusercontent.apps.${id}` },
    ]);
  }
  const appID = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID;
  const clientToken = process.env.EXPO_PUBLIC_FACEBOOK_CLIENT_TOKEN;
  if (appID && clientToken) {
    plugins.push([
      'react-native-fbsdk-next',
      {
        appID,
        clientToken,
        displayName: base.name,
        scheme: 'fb' + appID,
        advertiserIDCollectionEnabled: false,
        autoLogAppEventsEnabled: false,
        isAutoInitEnabled: false,
        iosUserTrackingPermission: false,
      },
    ]);
  }
  return {
    ...base,
    ios: { ...base.ios, usesAppleSignIn: true },
    plugins,
  };
};

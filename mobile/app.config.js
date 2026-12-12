// Adds native sign-in configuration only when the Google client IDs are provided at build time.
const base = require('./app.json').expo;

module.exports = () => {
  const plugins = [...base.plugins, 'expo-apple-authentication'];
  const iosClient = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '';
  if (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID && iosClient) {
    // iosUrlScheme is the reversed iOS client ID: com.googleusercontent.apps.<id>
    const id = iosClient.replace('.apps.googleusercontent.com', '');
    plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme: `com.googleusercontent.apps.${id}` }]);
  }
  return {
    ...base,
    ios: { ...base.ios, usesAppleSignIn: true },
    plugins,
  };
};

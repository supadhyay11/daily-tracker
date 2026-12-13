// Avoid linking optional native SDKs on builds without provider credentials.
const platforms = (ios, android) => ({
  platforms: { ...(!ios && { ios: null }), ...(!android && { android: null }) },
});
const facebook = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID && process.env.EXPO_PUBLIC_FACEBOOK_CLIENT_TOKEN;
module.exports = {
  dependencies: {
    'react-native-purchases': platforms(process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY, process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY),
    'react-native-fbsdk-next': platforms(facebook, facebook),
  },
};

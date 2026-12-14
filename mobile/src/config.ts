import googleClients from '../google-clients.json';
// Values that differ per build come from EXPO_PUBLIC_* environment variables (set in eas.json or a local .env).
// The Firebase values below are public identifiers, not secrets; Firestore rules protect the data.
export const firebaseConfig = {
  apiKey: 'AIzaSyCC4R4y19E_oqc7KFGiuSLjl72UAmawswI',
  authDomain: 'daily-tracker-9ddd5.firebaseapp.com',
  projectId: 'daily-tracker-9ddd5',
  storageBucket: 'daily-tracker-9ddd5.firebasestorage.app',
  messagingSenderId: '521984800225',
  appId: '1:521984800225:web:84179dfe76e203c1cc0ea0',
};

export const env = {
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || googleClients.web,
  googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || googleClients.ios,
  revenueCatIos: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '',
  revenueCatAndroid: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
};

// The entitlement name to create in RevenueCat.
export const PLUS_ENTITLEMENT = 'plus';

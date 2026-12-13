import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import { FacebookAuthProvider, OAuthProvider } from 'firebase/auth';

export const facebookConfigured = !!(process.env.EXPO_PUBLIC_FACEBOOK_APP_ID &&
  process.env.EXPO_PUBLIC_FACEBOOK_CLIENT_TOKEN);

export async function facebookCredential() {
  if (!facebookConfigured) throw new Error('Facebook unavailable');
  const { Settings, LoginManager, AuthenticationToken, AccessToken } = await import('react-native-fbsdk-next');
  Settings.initializeSDK();
  LoginManager.logOut();
  try {
    const permissions = ['public_profile', 'email'];
    if (Platform.OS === 'ios') {
      const rawNonce = Crypto.randomUUID();
      const nonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
      const result = await LoginManager.logInWithPermissions(permissions, 'limited', nonce);
      if (result.isCancelled) throw new Error('cancelled');
      const token = await AuthenticationToken.getAuthenticationTokenIOS();
      if (!token?.authenticationToken) throw new Error('Missing Facebook identity token');
      return new OAuthProvider('facebook.com').credential({ idToken: token.authenticationToken, rawNonce });
    }
    const result = await LoginManager.logInWithPermissions(permissions);
    if (result.isCancelled) throw new Error('cancelled');
    const token = await AccessToken.getCurrentAccessToken();
    if (!token?.accessToken) throw new Error('Missing Facebook access token');
    return FacebookAuthProvider.credential(token.accessToken);
  } finally {
    LoginManager.logOut();
  }
}

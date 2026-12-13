import { Platform } from 'react-native';
import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';
import { env } from './config';

export const googleConfigured = !!env.googleWebClientId && (Platform.OS !== 'ios' || !!env.googleIosClientId);

export async function googleIdToken(): Promise<string> {
  GoogleSignin.configure({ webClientId: env.googleWebClientId, iosClientId: env.googleIosClientId || undefined });
  if (Platform.OS === 'android') await GoogleSignin.hasPlayServices();
  const res = await GoogleSignin.signIn();
  if (!isSuccessResponse(res) || !res.data.idToken) throw new Error('cancelled');
  return res.data.idToken;
}

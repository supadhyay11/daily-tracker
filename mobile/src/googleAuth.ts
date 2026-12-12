// Web stub. The real implementation is in googleAuth.native.ts.
export const googleConfigured = false;
export async function googleIdToken(): Promise<string> {
  throw new Error('Google sign-in is only available in the phone app.');
}

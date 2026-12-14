export const facebookConfigured = false;
export async function facebookCredential(): Promise<never> {
  throw new Error('Facebook sign-in requires the phone app.');
}

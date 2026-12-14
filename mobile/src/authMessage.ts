export function authMessage(provider: string, failure: unknown): string | null {
  const code = (failure as { code?: unknown })?.code;
  if (code === 'ERR_REQUEST_CANCELED' || code === 'SIGN_IN_CANCELLED' ||
      (failure instanceof Error && failure.message === 'cancelled')) return null;
  switch (code) {
    case 'auth/account-exists-with-different-credential':
      return 'This email already has an account. Use your original sign-in method.';
    case 'auth/configuration-not-found':
    case 'auth/operation-not-allowed':
      return provider + ' sign-in is unavailable in Antwise. Continue without an account for now.';
    case 'auth/network-request-failed':
      return 'Check your internet connection and try again.';
    case 'auth/invalid-credential':
    case 'auth/missing-or-invalid-nonce':
      return 'Antwise could not verify the ' + provider + ' response. Start sign-in again. (' + code + ')';
    default: {
      // Never render raw SDK errors, which can include tokens and email addresses.
      const detail = typeof code === 'string' && /^(auth\/[a-z-]+|ERR_[A-Z_]+)$/.test(code) ? ' (' + code + ')' : '';
      return provider + ' sign-in did not finish. Try again or continue as a guest.' + detail;
    }
  }
}

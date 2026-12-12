import { Platform } from 'react-native';
import { purchasesConfigured } from './purchases';

// The paywall is real on phones with RevenueCat keys, and a preview on the web or in development builds.
// A production phone build without keys hides the paywall and unlocks everything, so nobody is stuck on a locked screen.
export const paywallEnabled = purchasesConfigured || Platform.OS === 'web' || __DEV__;
export const FREE_HABIT_LIMIT = 5;

import { Platform } from 'react-native';
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import { PLUS_ENTITLEMENT, env } from './config';

export type PlanId = 'annual' | 'monthly' | 'lifetime';
export type Plan = { id: PlanId; price: string; handle: unknown };

const key = Platform.OS === 'ios' ? env.revenueCatIos : env.revenueCatAndroid;
export const purchasesConfigured = !!key;
const sdk = () => require('react-native-purchases') as typeof import('react-native-purchases');

let configured = false;
let listeners: ((plus: boolean) => void)[] = [];
const isPlus = (i: CustomerInfo) => !!i.entitlements.active[PLUS_ENTITLEMENT];
const emit = (i: CustomerInfo) => listeners.forEach((l) => l(isPlus(i)));

export async function initPurchases(uid: string | null) {
  if (!purchasesConfigured) return;
  try {
    if (!configured) {
      sdk().default.configure({ apiKey: key, appUserID: uid ?? undefined });
      sdk().default.addCustomerInfoUpdateListener(emit);
      configured = true;
    } else if (uid) await sdk().default.logIn(uid);
    else if (!(await sdk().default.isAnonymous())) await sdk().default.logOut();
    emit(await sdk().default.getCustomerInfo());
  } catch {
    // Purchases are optional at startup; the paywall reports problems when used.
  }
}

const idOf = (p: PurchasesPackage): PlanId | null =>
  p.packageType === 'ANNUAL' ? 'annual' : p.packageType === 'MONTHLY' ? 'monthly' : p.packageType === 'LIFETIME' ? 'lifetime' : null;

export async function loadPlans(): Promise<Plan[]> {
  if (!configured) return [];
  const offerings = await sdk().default.getOfferings();
  const pk = offerings.current?.availablePackages ?? [];
  const out: Plan[] = [];
  for (const p of pk) { const id = idOf(p); if (id) out.push({ id, price: p.product.priceString, handle: p }); }
  return out;
}

/** true = purchased; false = cancelled. Throws on a real error. */
export async function buyPlan(plan: Plan): Promise<boolean> {
  try {
    const { customerInfo } = await sdk().default.purchasePackage(plan.handle as PurchasesPackage);
    emit(customerInfo);
    return isPlus(customerInfo);
  } catch (e) {
    if ((e as { code?: string }).code === sdk().PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return false;
    throw e;
  }
}

export async function restorePurchases(): Promise<boolean> {
  const info = await sdk().default.restorePurchases();
  emit(info);
  return isPlus(info);
}

export function onPlusChange(cb: (plus: boolean) => void) {
  listeners.push(cb);
  return () => { listeners = listeners.filter((l) => l !== cb); };
}

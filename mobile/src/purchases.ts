// Web stub. The real implementation is in purchases.native.ts.
export type PlanId = 'annual' | 'monthly' | 'lifetime';
export type Plan = { id: PlanId; price: string; handle: unknown };
export const purchasesConfigured = false;
export async function initPurchases(_uid: string | null): Promise<void> {}
export async function loadPlans(): Promise<Plan[]> { return []; }
export async function buyPlan(_p: Plan): Promise<boolean> { return false; }
export async function restorePurchases(): Promise<boolean> { return false; }
export function onPlusChange(_cb: (plus: boolean) => void): () => void { return () => {}; }

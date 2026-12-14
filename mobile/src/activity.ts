export async function readActivity(
  _ask: boolean,
  _start: Date,
  _end: Date,
): Promise<{ steps?: number; meters?: number }> {
  throw new Error('Phone only');
}
export function manageAccess() {}

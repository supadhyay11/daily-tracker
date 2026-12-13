import {
  initialize,
  getGrantedPermissions,
  requestPermission,
  aggregateRecord,
  openHealthConnectSettings,
} from 'react-native-health-connect';
export function manageAccess() {
  openHealthConnectSettings();
}
export async function readActivity(ask: boolean, start: Date, end: Date) {
  if (!(await initialize())) throw new Error('Unavailable');
  const grants = ask
    ? await requestPermission([
        { recordType: 'Steps', accessType: 'read' },
        { recordType: 'Distance', accessType: 'read' },
      ])
    : await getGrantedPermissions();
  const allowed = (type: string) => grants.some((g) => g.recordType === type && g.accessType === 'read');
  const timeRangeFilter = {
    operator: 'between' as const,
    startTime: start.toISOString(),
    endTime: end.toISOString(),
  };
  const [count, length] = await Promise.allSettled([
    allowed('Steps') ? aggregateRecord({ recordType: 'Steps', timeRangeFilter }) : undefined,
    allowed('Distance') ? aggregateRecord({ recordType: 'Distance', timeRangeFilter }) : undefined,
  ]);
  return {
    steps: count.status === 'fulfilled' ? count.value?.COUNT_TOTAL : undefined,
    meters: length.status === 'fulfilled' ? length.value?.DISTANCE?.inMeters : undefined,
  };
}

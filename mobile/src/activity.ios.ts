import {
  isHealthDataAvailable,
  queryStatisticsForQuantity,
  requestAuthorization,
} from '@kingstinct/react-native-healthkit';
const steps = 'HKQuantityTypeIdentifierStepCount';
const distance = 'HKQuantityTypeIdentifierDistanceWalkingRunning';

export async function readActivity(ask: boolean, startDate: Date, endDate: Date) {
  if (!isHealthDataAvailable()) throw new Error('Unavailable');
  if (ask) await requestAuthorization({ toRead: [steps, distance] });
  const filter = { date: { startDate, endDate } };
  const [count, length] = await Promise.allSettled([
    queryStatisticsForQuantity(steps, ['cumulativeSum'], { filter, unit: 'count' }),
    queryStatisticsForQuantity(distance, ['cumulativeSum'], { filter, unit: 'm' }),
  ]);
  if (count.status === 'rejected' && length.status === 'rejected') throw new Error('Unavailable');
  return {
    steps: count.status === 'fulfilled' ? count.value.sumQuantity?.quantity : undefined,
    meters: length.status === 'fulfilled' ? length.value.sumQuantity?.quantity : undefined,
  };
}

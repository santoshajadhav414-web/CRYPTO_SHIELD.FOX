import type { Activity, Stats } from '@/types';

export function statsFromActivities(activities: Activity[]): Stats {
  return activities.reduce<Stats>(
    (acc, activity) => {
      acc.totalActivities += 1;
      acc.totalBytes += Number(activity.bytes_processed) || 0;
      if (activity.activity_type.endsWith('_encrypt')) acc.encryptCount += 1;
      if (activity.activity_type.endsWith('_decrypt')) acc.decryptCount += 1;
      return acc;
    },
    { totalActivities: 0, totalBytes: 0, encryptCount: 0, decryptCount: 0 },
  );
}

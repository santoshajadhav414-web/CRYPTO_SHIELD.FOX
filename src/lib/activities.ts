import type { Activity, ActivityInput } from '@/types';
import { supabase } from '@/lib/supabase';

const STORAGE_KEY = 'cryptoshield.activities.v1';
const MAX_ACTIVITIES = 500;
const COLUMNS = 'id, user_id, activity_type, algorithm, detail, bytes_processed, created_at';

// Activity records hold only non-sensitive metadata, so browser storage is an acceptable
// fallback when signed out or when cloud sync is unavailable.
function readLocal(): Activity[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Activity[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(activities: Activity[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(activities.slice(0, MAX_ACTIVITIES)));
  } catch {
    // Storage full or disabled — the in-memory list still updates.
  }
}

function byNewest(a: Activity, b: Activity) {
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}

async function syncPending(userId: string) {
  if (!supabase) return;
  const local = readLocal();
  const pending = local.filter((a) => a.user_id === userId);
  if (pending.length === 0) return;

  const { error } = await supabase.from('crypto_activities').insert(
    pending.map(({ activity_type, algorithm, detail, bytes_processed, created_at }) => ({
      activity_type,
      algorithm,
      detail,
      bytes_processed,
      created_at,
    })),
  );
  if (!error) writeLocal(local.filter((a) => a.user_id !== userId));
}

export async function fetchActivities(
  userId: string | null,
): Promise<{ activities: Activity[]; remote: boolean }> {
  const anonymous = readLocal().filter((a) => a.user_id === null);
  if (!userId || !supabase) return { activities: anonymous.sort(byNewest), remote: false };

  await syncPending(userId);

  const { data, error } = await supabase
    .from('crypto_activities')
    .select(COLUMNS)
    .order('created_at', { ascending: false })
    .limit(MAX_ACTIVITIES);

  const pending = readLocal().filter((a) => a.user_id === userId);
  if (error || !data) return { activities: pending.sort(byNewest), remote: false };

  return { activities: [...(data as Activity[]), ...pending].sort(byNewest), remote: true };
}

export async function logActivity(
  input: ActivityInput,
  userId: string | null,
): Promise<{ activity: Activity; savedRemotely: boolean }> {
  if (userId && supabase) {
    const { data, error } = await supabase
      .from('crypto_activities')
      .insert(input)
      .select(COLUMNS)
      .single();
    if (!error && data) return { activity: data as Activity, savedRemotely: true };
  }

  const activity: Activity = {
    ...input,
    id: crypto.randomUUID(),
    user_id: userId,
    created_at: new Date().toISOString(),
    localOnly: true,
  };
  writeLocal([activity, ...readLocal()]);
  return { activity, savedRemotely: false };
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Activity, ActivityInput, SessionUser, Stats, Toast, ToastInput } from '@/types';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { fetchActivities, logActivity } from '@/lib/activities';
import { statsFromActivities } from '@/lib/stats';

interface AppContextValue {
  user: SessionUser | null;
  authReady: boolean;
  /** True when activities are stored in Supabase; false = local browser storage. */
  remoteStorage: boolean;
  activities: Activity[];
  stats: Stats;
  toasts: Toast[];
  pushToast: (toast: ToastInput) => void;
  dismissToast: (id: string) => void;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ error?: string; needsSignIn: boolean }>;
  signOut: () => Promise<void>;
  addActivity: (input: ActivityInput) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [remoteStorage, setRemoteStorage] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const mountedRef = useRef(true);

  const pushToast = useCallback((toast: ToastInput) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshActivities = useCallback(async (sessionUser: SessionUser | null) => {
    const { activities: loaded, remote } = await fetchActivities(
      sessionUser ? sessionUser.id : null,
    );
    if (!mountedRef.current) return;
    setActivities(loaded);
    setRemoteStorage(remote);
  }, []);

  // Initial session load.
  useEffect(() => {
    mountedRef.current = true;
    if (!supabase || !isSupabaseConfigured) {
      setAuthReady(true);
      void refreshActivities(null);
      return () => {
        mountedRef.current = false;
      };
    }

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mountedRef.current) return;
        const session = data.session;
        const nextUser: SessionUser | null = session?.user
          ? { id: session.user.id, email: session.user.email ?? '' }
          : null;
        setUser(nextUser);
        return refreshActivities(nextUser);
      })
      .finally(() => {
        if (mountedRef.current) setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mountedRef.current) return;
      const nextUser: SessionUser | null = session?.user
        ? { id: session.user.id, email: session.user.email ?? '' }
        : null;
      setUser(nextUser);
      // Async work wrapped in an IIFE to avoid deadlocking the auth event loop.
      void (async () => {
        await refreshActivities(nextUser);
      })();
    });

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [refreshActivities]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      if (!supabase) return { error: 'Supabase is not configured on this deployment.' };
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      return {};
    },
    [],
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<{ error?: string; needsSignIn: boolean }> => {
      if (!supabase) return { error: 'Supabase is not configured on this deployment.', needsSignIn: false };
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return { error: error.message, needsSignIn: false };
      // A session is returned immediately when email confirmation is off.
      return { needsSignIn: !data.session };
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    await refreshActivities(null);
  }, [refreshActivities]);

  const addActivity = useCallback(
    async (input: ActivityInput) => {
      const userId = user?.id ?? null;
      const result = await logActivity(input, userId);
      if (!mountedRef.current) return;
      setActivities((prev) =>
        [result.activity, ...prev].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        ),
      );
      if (userId && !result.savedRemotely) {
        pushToast({
          kind: 'info',
          message: 'Saved locally — the record will stay in this browser until it syncs on your next sign-in.',
        });
      }
    },
    [user, pushToast],
  );

  const stats = useMemo(() => statsFromActivities(activities), [activities]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authReady,
      remoteStorage: remoteStorage && Boolean(user),
      activities,
      stats,
      toasts,
      pushToast,
      dismissToast,
      signIn,
      signUp,
      signOut,
      addActivity,
    }),
    [
      user,
      authReady,
      remoteStorage,
      activities,
      stats,
      toasts,
      pushToast,
      dismissToast,
      signIn,
      signUp,
      signOut,
      addActivity,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  attempt,
  createAction,
  dueActions,
  loadQueue,
  NewSyncAction,
  saveQueue,
  SyncAction,
} from '../services/syncQueue';

type SyncContextValue = {
  actions: SyncAction[];
  enqueue: (action: NewSyncAction) => Promise<void>;
  retry: (id: string) => void;
  dismiss: (id: string) => void;
  notice: string | null;
  clearNotice: () => void;
  completedCount: number;
};

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const [actions, setActions] = useState<SyncAction[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [completedCount, setCompletedCount] = useState(0);
  const actionsRef = useRef<SyncAction[]>([]);
  const running = useRef(false);

  const update = useCallback((change: (list: SyncAction[]) => SyncAction[]) => {
    const next = change(actionsRef.current);
    actionsRef.current = next;
    setActions(next);
    saveQueue(next).catch(() => {});
  }, []);

  const processDue = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      for (const action of dueActions(actionsRef.current)) {
        update((list) => list.map((a) => (a.id === action.id ? { ...a, status: 'sending' } : a)));
        const result = await attempt(action);
        if (result.status === 'done') {
          update((list) => list.filter((a) => a.id !== action.id));
          setNotice(`Sent: ${action.label}`);
          setCompletedCount((c) => c + 1);
        } else {
          update((list) => list.map((a) => (a.id === action.id ? result : a)));
          if (result.status === 'failed') {
            setNotice(`Could not send: ${action.label}. Open Trips to try again.`);
          }
        }
      }
    } finally {
      running.current = false;
    }
  }, [update]);

  useEffect(() => {
    loadQueue().then((saved) => {
      actionsRef.current = saved;
      setActions(saved);
    });
  }, []);

  useEffect(() => {
    const pending = actions.filter((a) => a.status === 'pending');
    if (pending.length === 0) return;
    const next = Math.min(...pending.map((a) => a.nextAttemptAt));
    const timer = setTimeout(() => {
      processDue();
    }, Math.max(0, next - Date.now()));
    return () => clearTimeout(timer);
  }, [actions, processDue]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') processDue();
    });
    return () => subscription.remove();
  }, [processDue]);

  const value: SyncContextValue = {
    actions,
    enqueue: async (action) => {
      update((list) => [...list, createAction(action)]);
    },
    retry: (id) =>
      update((list) =>
        list.map((a) =>
          a.id === id ? { ...a, status: 'pending', attempts: 0, nextAttemptAt: Date.now() } : a
        )
      ),
    dismiss: (id) => update((list) => list.filter((a) => a.id !== id)),
    notice,
    clearNotice: () => setNotice(null),
    completedCount,
  };

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
  const context = useContext(SyncContext);
  if (!context) throw new Error('useSync must be used inside SyncProvider');
  return context;
}

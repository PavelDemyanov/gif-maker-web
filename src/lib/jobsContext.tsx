'use client';
import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { Job } from '@/lib/jobs';

export type StorageInfo = {
  usedBytes: number;
  limitBytes: number;
  overage: number;
  cleanupCandidates: Array<{
    id: string;
    name: string;
    outputFile: string;
    outputSize: number;
    finishedAt: number;
  }>;
};

type Ctx = {
  jobs: Job[];
  activeJobs: Job[];
  refresh: () => Promise<void>;
  watchJob: (id: string) => void;
  dismissJob: (id: string) => Promise<void>;
  storage: StorageInfo | null;
  refreshStorage: () => Promise<void>;
  runCleanup: () => Promise<void>;
};

const C = createContext<Ctx | null>(null);

export function JobsProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [storage, setStorage] = useState<StorageInfo | null>(null);
  const sources = useRef<Map<string, EventSource>>(new Map());

  const refreshStorage = useCallback(async () => {
    try {
      const r = await fetch('/api/storage');
      if (!r.ok) return;
      const data = (await r.json()) as StorageInfo;
      setStorage(data);
    } catch {
      // ignore
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch('/api/jobs');
      if (!r.ok) return;
      const data = await r.json();
      setJobs(data.jobs || []);
      for (const j of data.jobs || []) {
        if ((j.stage === 'queued' || j.stage === 'running') && !sources.current.has(j.id)) {
          openStream(j.id);
        }
      }
      await refreshStorage();
    } catch {
      // ignore
    }
  }, [refreshStorage]);

  const openStream = useCallback(
    (id: string) => {
      if (sources.current.has(id)) return;
      const es = new EventSource(`/api/jobs/${id}/stream`);
      sources.current.set(id, es);
      es.onmessage = (e) => {
        try {
          const j: Job = JSON.parse(e.data);
          setJobs((prev) => {
            const idx = prev.findIndex((p) => p.id === j.id);
            if (idx === -1) return [j, ...prev];
            const copy = [...prev];
            copy[idx] = j;
            return copy;
          });
          if (j.stage === 'done' || j.stage === 'error') {
            es.close();
            sources.current.delete(id);
            // Refresh storage so the over-quota banner appears immediately
            // after the new file lands and any auto-eviction runs.
            refreshStorage();
            refresh();
          }
        } catch {
          /* parse error */
        }
      };
      es.onerror = () => {
        es.close();
        sources.current.delete(id);
      };
    },
    [refresh, refreshStorage],
  );

  const watchJob = useCallback(
    (id: string) => {
      openStream(id);
    },
    [openStream],
  );

  const dismissJob = useCallback(
    async (id: string) => {
      await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
      setJobs((prev) => prev.filter((p) => p.id !== id));
      await refreshStorage();
    },
    [refreshStorage],
  );

  const runCleanup = useCallback(async () => {
    await fetch('/api/storage', { method: 'POST' });
    await refresh();
  }, [refresh]);

  useEffect(() => {
    refresh();
    const interval = window.setInterval(refresh, 10000);
    return () => {
      window.clearInterval(interval);
      for (const es of sources.current.values()) es.close();
      sources.current.clear();
    };
  }, [refresh]);

  const activeJobs = jobs.filter((j) => j.stage === 'queued' || j.stage === 'running');

  return (
    <C.Provider value={{ jobs, activeJobs, refresh, watchJob, dismissJob, storage, refreshStorage, runCleanup }}>
      {children}
    </C.Provider>
  );
}

export function useJobs() {
  const v = useContext(C);
  if (!v) throw new Error('JobsProvider missing');
  return v;
}

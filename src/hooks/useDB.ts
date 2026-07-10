import { useSyncExternalStore } from 'react';
import { db } from '@/data/store';
import type { DBData } from '@/types';

/** 스토어 스냅샷 구독 — 스토어가 바뀔 때만 리렌더된다 */
export function useDB(): DBData {
  return useSyncExternalStore(db.subscribe, db.getSnapshot);
}

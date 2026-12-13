import { useEffect, useState } from 'react';
import { onLocalWrite } from '@/db/events';
import { getSyncStatus, notifyLocalChange, subscribeSync, type SyncStatus } from './engine';

export function useSyncStatus(): SyncStatus {
  const [s, setS] = useState(getSyncStatus());
  useEffect(() => subscribeSync(setS), []);
  return s;
}

/** Wire local data changes to the sync engine once, at the app root. */
export function useSyncOnLocalChanges(): void {
  useEffect(() => onLocalWrite(notifyLocalChange), []);
}

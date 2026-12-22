import { useEffect, useState } from 'react';
import { getSetting, setSetting } from '@/db/repo';
import type { InboxConsent } from './inbox';

const KEY = 'tools.consent';
const NONE: InboxConsent = { photos: false, videos: false, blurFaces: false, recording: false };

/** The client's answers on the Tools page, kept on the phone until the items are assigned. */
export function useToolsConsent() {
  const [consent, setConsent] = useState<InboxConsent>(NONE);
  useEffect(() => {
    getSetting(KEY).then((v) => v && setConsent({ ...NONE, ...(JSON.parse(v) as Partial<InboxConsent>) }));
  }, []);
  const set = (patch: Partial<InboxConsent>) =>
    setConsent((c) => {
      const next = { ...c, ...patch };
      void setSetting(KEY, JSON.stringify(next));
      return next;
    });
  const reset = () => set(NONE);
  return { consent, set, reset };
}

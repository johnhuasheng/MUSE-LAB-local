'use client';
import { useSyncExternalStore } from 'react';
import { createSavedLooksStore, SAVED_LOOKS_KEY, type SavedLooksSnapshot } from '@/lib/saved-looks-store';

const EVENT = 'muse-saved-looks';
const store = createSavedLooksStore(() => window.localStorage);
const serverSnapshot: SavedLooksSnapshot = { saved: [], persistence: 'local' };
const getServerSnapshot = () => serverSnapshot;
function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => { if (!event.key || event.key === SAVED_LOOKS_KEY) listener(); };
  window.addEventListener('storage', onStorage);
  window.addEventListener(EVENT, listener);
  return () => { window.removeEventListener('storage', onStorage); window.removeEventListener(EVENT, listener); };
}
export function useSavedLooks() {
  const { saved, persistence } = useSyncExternalStore(subscribe, store.getSnapshot, getServerSnapshot);
  function toggle(id: string) {
    store.toggle(id);
    window.dispatchEvent(new Event(EVENT));
  }
  return { saved, toggle, persistence };
}

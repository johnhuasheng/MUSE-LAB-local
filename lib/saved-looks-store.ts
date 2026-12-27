import { readSavedLooks } from './workspace-catalog.ts';

export const SAVED_LOOKS_KEY = 'muse-lab-saved-looks-v1';
export type SavedLooksSnapshot = { saved: string[]; persistence: 'local' | 'session' };
type SavedLooksStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** Keep this page's latest choice usable if browser storage becomes unavailable. */
export function createSavedLooksStore(getStorage: () => SavedLooksStorage) {
  let snapshot: SavedLooksSnapshot = { saved: [], persistence: 'local' };
  let serialized = '[]';

  function update(raw: string | null, persistence: SavedLooksSnapshot['persistence']) {
    const saved = readSavedLooks(raw);
    const next = JSON.stringify(saved);
    if (next !== serialized || persistence !== snapshot.persistence) {
      serialized = next;
      snapshot = { saved, persistence };
    }
    return snapshot;
  }

  function getSnapshot() {
    // Once a write/read fails, this session owns its state. Reading an older
    // cross-tab value afterward would silently undo a user's latest choice.
    if (snapshot.persistence === 'session') return snapshot;
    try {
      // A removed key means an empty collection, never a stale memory fallback.
      return update(getStorage().getItem(SAVED_LOOKS_KEY), 'local');
    } catch {
      return update(serialized, 'session');
    }
  }

  function toggle(id: string) {
    const current = getSnapshot();
    if (!readSavedLooks(JSON.stringify([id])).length) return current;
    const next = JSON.stringify(current.saved.includes(id)
      ? current.saved.filter(item => item !== id)
      : [...current.saved, id]);
    let persistence = current.persistence;
    if (persistence === 'local') {
      try { getStorage().setItem(SAVED_LOOKS_KEY, next); }
      catch { persistence = 'session'; }
    }
    return update(next, persistence);
  }

  return { getSnapshot, toggle };
}

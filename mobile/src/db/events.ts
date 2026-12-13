type Listener = () => void;
const listeners = new Set<Listener>();

/** Screens subscribe so they refresh after a local save or a sync pull. */
export function onDataChanged(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitDataChanged(): void {
  listeners.forEach((l) => l());
}

const writeListeners = new Set<Listener>();
/** Fires only for the user's own saves (not for sync pulls), so the sync engine can push soon. */
export function onLocalWrite(listener: Listener): () => void {
  writeListeners.add(listener);
  return () => writeListeners.delete(listener);
}
export function emitLocalWrite(): void {
  emitDataChanged();
  writeListeners.forEach((l) => l());
}

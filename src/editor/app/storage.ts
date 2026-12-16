/** Synchronous key-value storage supplied by the embedding host. */
export interface EditorStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

declare const INKCOMMONS_HOST_STORAGE_ONLY: boolean;
/** Standalone builds use browser storage; host-only builds require an injected store. */
export function defaultEditorStorage(): EditorStorage | undefined {
  if (typeof INKCOMMONS_HOST_STORAGE_ONLY !== 'undefined' && INKCOMMONS_HOST_STORAGE_ONLY) return undefined;
  try { return globalThis.localStorage; } catch { return undefined; }
}

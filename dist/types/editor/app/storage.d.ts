/** Synchronous key-value storage supplied by the embedding host. */
export interface EditorStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}
/** Standalone builds use browser storage; host-only builds require an injected store. */
export declare function defaultEditorStorage(): EditorStorage | undefined;

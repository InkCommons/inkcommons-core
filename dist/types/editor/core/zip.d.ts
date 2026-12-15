export type ZipEntries = Record<string, Uint8Array>;
/** Decompress a ZIP archive into a path -> bytes map. */
export declare function readZip(bytes: Uint8Array): ZipEntries;
/** Read an entry as UTF-8 text, or `undefined` if missing. */
export declare function readZipText(zip: ZipEntries, path: string): string | undefined;
export interface ZipEntryInput {
    path: string;
    data: string | Uint8Array;
    /** Store without compression (required for the ODF `mimetype` entry). */
    store?: boolean;
}
/** Build a ZIP archive; entries are written in the given order. */
export declare function writeZip(entries: ZipEntryInput[]): Uint8Array;

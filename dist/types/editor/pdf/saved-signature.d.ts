import { type EditorStorage } from '../app/storage';
/**
 * PDF-014: the user's signature kept in this browser — only when the user
 * ticked "Remember", and forgotten on request. Never sent anywhere.
 */
export interface SavedSignature {
    png: Uint8Array;
    width: number;
    height: number;
}
export declare function loadSignature(storage?: EditorStorage | undefined): SavedSignature | undefined;
export declare function rememberSignature(sig: SavedSignature, storage?: EditorStorage | undefined): void;
export declare function forgetSignature(storage?: EditorStorage | undefined): void;

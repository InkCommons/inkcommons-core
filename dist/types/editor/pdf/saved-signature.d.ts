/**
 * PDF-014: the user's signature kept in this browser — only when the user
 * ticked "Remember", and forgotten on request. Never sent anywhere.
 */
export interface SavedSignature {
    png: Uint8Array;
    width: number;
    height: number;
}
export declare function loadSignature(): SavedSignature | undefined;
export declare function rememberSignature(sig: SavedSignature): void;
export declare function forgetSignature(): void;

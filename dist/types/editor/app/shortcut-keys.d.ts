/**
 * UI-025: the keyboard shortcuts as the platform writes them. On Apple
 * platforms, Ctrl, Alt and Shift are shown as ⌘, ⌥ and ⇧ (in that order:
 * ⌃⌥⇧⌘, no `+`), since every handler of PWO takes ⌘ for Ctrl there, as
 * ProseMirror's `Mod` does; elsewhere they stay as written.
 */
/** The same test as ProseMirror's keymap, which binds `Mod` to ⌘ on these platforms. */
export declare function applePlatform(platform?: string | undefined): boolean;
/** `Ctrl+Shift+P` → `⇧⌘P`, in a label or a sentence. */
export declare function appleShortcuts(text: string): string;
/** The shortcuts of `text` as this platform writes them. */
export declare function shortcuts(text: string): string;

/**
 * DRAW-030, DRAW-031: the keys of the drawing and schematic editor — one for
 * every tool and command, matched by the character typed so that they work
 * with any keyboard layout, and named in the tooltips, where the command
 * palette reads them.
 */
import type { Tool } from './editor';
/** What a key does: choose a tool, or run a command. */
export type KeyCommand = Tool | 'rotate' | 'rotateBack' | 'mirror' | 'mirrorTopBottom' | 'front' | 'back' | 'grid' | 'snap' | 'zoomIn' | 'zoomOut' | 'fitView' | 'symbols';
/** DRAW-030: the key of each command, as the tooltips name it. */
export declare const DRAW_KEYS: Readonly<Record<KeyCommand, string>>;
/** What the browser tells of a key pressed. */
export interface KeyPress {
    key: string;
    shiftKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    altKey: boolean;
}
/**
 * DRAW-030: the command of a key, if any. A letter is read whatever its case
 * (Caps Lock is not Shift), Shift choosing the second command of the letter;
 * another character is read as typed, Shift or not (on AZERTY, 0, + and /
 * come with Shift). Ctrl (Cmd on a Mac) only for the order of the shapes.
 */
export declare function keyCommand(e: KeyPress): KeyCommand | undefined;
/** DRAW-031: a tooltip naming its key in its last parentheses, as the command palette reads it: "Lasso (L)". */
export declare function withKey(title: string, command: KeyCommand): string;

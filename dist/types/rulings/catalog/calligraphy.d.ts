/**
 * Phase 2: calligraphy guide sheets, historical copybooks and pre-writing
 * guides. Every length is in mm. Pointed-pen hands are measured in mm with
 * a slant; broad-pen hands in nib widths, from the nib width given to the
 * factory. Names are generic style names (see docs/trademarks.md).
 */
import type { Ruling } from '../types';
/** Copperplate (English roundhand) guide sheet with an x-height of `x` mm. */
export declare function copperplate(x: number): Ruling;
/**
 * The 19th-century ornamental slanted hand (an American copybook style):
 * one space of `x` mm for short letters, loops 3 spaces, descenders 2,
 * slant 52°. Named by its look, not by the method that taught it.
 */
export declare function ornamentalSlanted(x: number): Ruling;
export declare const italic: (nib: number) => Ruling;
export declare const gothic: (nib: number) => Ruling;
export declare const foundational: (nib: number) => Ruling;
export declare const CALLIGRAPHY_RULINGS: readonly Ruling[];

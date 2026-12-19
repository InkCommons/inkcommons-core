/**
 * Phase 3: character grids for Chinese, Japanese and Korean, the
 * Devanagari headline ruling and Arabic reference lines (right-to-left,
 * margin on the right). Every length is in mm. Only China (GB 40070-2021,
 * minimum cell sizes) and Japan (JIS S 5508, manuscript paper) publish
 * dimensions; everything else is a common value, listed in `approximate`.
 * No brand names: product lines built on generic words are left out.
 */
import type { Ruling } from '../types';
export declare const SCRIPT_RULINGS: readonly Ruling[];

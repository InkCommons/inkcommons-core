/**
 * DRAW-009: the electrical nets of a schematic, written as a SPICE netlist,
 * and its bill of materials.
 */
import { type Drawing } from './model';
/** The net name of each pin of each symbol: ground is 0, others N1, N2… or the value of a terminal on them. */
export declare function nets(d: Drawing): Map<string, string[]>;
/** A value as SPICE writes it: "4.7 kΩ" → 4.7k, "100 nF" → 100n, "1 MΩ" → 1Meg. */
export declare function spiceValue(value: string | undefined, fallback?: string): string;
export declare function spiceNetlist(d: Drawing, title?: string): string;
export interface BomLine {
    quantity: number;
    references: string[];
    component: string;
    value: string;
}
/** The parts of a drawing, grouped by kind and value, in reference order. */
export declare function billOfMaterials(d: Drawing): BomLine[];
/** The bill of materials as CSV, for a spreadsheet. */
export declare function bomCsv(lines: BomLine[], header?: string[]): string;

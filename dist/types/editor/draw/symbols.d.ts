/**
 * DRAW-005: libraries of schematic symbols. Each symbol is drawn around its
 * centre, in drawing units (the grid step is 10), with its pins on the grid
 * so that wires snap to them whatever the quarter turn.
 */
export type Pt = [number, number];
export type SymbolCategory = 'electrical' | 'logic' | 'block' | 'fluid' | 'flowchart' | 'ladder' | 'fbd' | 'sfc';
export interface SymbolDef {
    id: string;
    name: string;
    category: SymbolCategory;
    /** Extra words for the search (other names, standard numbers). */
    keywords?: string;
    /** Reference prefix (R → R1, R2…); empty for symbols without a reference. */
    prefix: string;
    /** Unit of the value (Ω, F, H…), added when the value is a bare number. */
    unit?: string;
    /** The value is written inside the symbol (flowcharts, blocks) rather than beside it. */
    inside?: boolean;
    /** Where the value goes otherwise: above (ladder variables) or to the right (SFC transitions); below by default. */
    label?: 'above' | 'right';
    /** Pins, relative to the centre. */
    pins: Pt[];
    /** Bounding box [x0, y0, x1, y1], relative to the centre. */
    box: [number, number, number, number];
    /** SVG markup, stroked with the current colour and not filled unless stated. */
    body: string;
}
export declare const SYMBOLS: SymbolDef[];
export declare function symbolDef(id: string): SymbolDef | undefined;
/** The symbols whose name, keywords or category hold every word of the query. */
export declare function searchSymbols(query: string, category?: SymbolCategory): SymbolDef[];

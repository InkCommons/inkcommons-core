/**
 * DRAW-027, DRAW-028: what the sketch bar of the drawing editor rests on —
 * its colours and widths, the pressure choice kept on the device, the zoom
 * that fits a drawing in the view, and the shapes a lasso loop takes.
 */
import { type Pt, type Shape } from './model';
/** DRAW-027: the colours of the bar, in order; the name is a key of the catalogue. */
export declare const SKETCH_COLOURS: readonly {
    colour: string;
    name: string;
}[];
/**
 * DRAW-027: the widths of the bar. 0.5 and 1 are a fine pen on ruled paper
 * (an 8 mm ruling is about 30 units high); 2, the width a sketch starts with.
 * A saved stroke keeps its own width: the list only offers widths.
 */
export declare const SKETCH_WIDTHS: readonly number[];
/** DRAW-027: the width a sketch starts with. */
export declare const SKETCH_START_WIDTH = 2;
/** DRAW-027: the diameter of the dot of a width on the bar, in pixels: as before from 2 up, and apart below. */
export declare const widthDot: (w: number) => number;
/** DRAW-027: where the pressure choice is kept on the device. */
export declare const PRESSURE_KEY = "pwo.draw.pressure";
type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** DRAW-027: whether a pen's width follows its pressure; on unless the user turned it off. */
export declare function pressurePreferred(storage?: Store | undefined): boolean;
/** DRAW-027: keeps the pressure choice; a storage that refuses keeps nothing. */
export declare function preferPressure(on: boolean, storage?: Store | undefined): void;
/** DRAW-027: the zoom at which a drawing of `w` × `h` fits a view of `roomW` × `roomH`; undefined without room. */
export declare function fitZoom(roomW: number, roomH: number, w: number, h: number): number | undefined;
/** DRAW-028: whether a point is inside a loop (even-odd rule); a loop has three points at least. */
export declare function insideLoop([x, y]: Pt, loop: readonly Pt[]): boolean;
/**
 * DRAW-028: the shapes a lasso loop takes — the strokes with at least half of
 * their points inside, the other shapes whose centre is inside — in the order
 * of the drawing. `boxOf` measures the shapes the model cannot.
 */
export declare function lassoPick(shapes: readonly Shape[], loop: readonly Pt[], boxOf?: (s: Shape) => [number, number, number, number] | undefined): string[];
export {};

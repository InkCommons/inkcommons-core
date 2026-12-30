import type { Pt } from './model';
/** Explicit XY pairs only. InkML differences, wildcards and device channels require another editor. */
export declare function timelinePoints(text: string): Pt[];
/** Edit the original XML nodes. The SVG preview and the PWO drawing model never become the source. */
export declare class InkTimeline {
    private readonly source;
    private readonly doc;
    private readonly baseline;
    private readonly root;
    private readonly profile?;
    /** Readable maths regions, remapped by trace identity. Others are kept as written. */
    private readonly math?;
    private readonly originals;
    constructor(source: string);
    get traces(): Element[];
    move(index: number, step: -1 | 1): void;
    setPoints(index: number, text: string): void;
    remove(index: number): void;
    append(text: string): void;
    private serialize;
    write(): string;
}
/** Whether this source can be edited in the ordinal timeline without converting it. */
export declare function canEditInkTimeline(text: string): boolean;

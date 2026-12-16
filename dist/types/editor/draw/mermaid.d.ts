/** A host-provided Mermaid renderer must not access the network, vault, or filesystem. */
export type MermaidRenderResult = {
    status: 'rendered';
    svg: string;
    width: number;
    height: number;
} | {
    status: 'invalid' | 'unsupported' | 'cancelled' | 'unavailable';
};
export type MermaidRenderer = (source: string, options?: {
    signal?: AbortSignal;
}) => Promise<MermaidRenderResult>;
/** Validate an inert standalone SVG before it reaches any live DOM. */
export declare function passiveMermaidSvg(source: string): string;
/** Isolate internal references between independently rendered objects. */
export declare function scopedMermaidSvg(source: string, id: string, x: number, y: number, width: number, height: number): string;

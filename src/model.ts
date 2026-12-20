export type Pt = [number, number];
export interface FreeShape {
  id: string; kind: 'free'; points: Pt[]; stroke?: string; width?: number; opacity?: number;
  pressure?: number[]; time?: number[]; timeSession?: number; timeOffset?: number; tilt?: Pt[];
  /** MARK-002: a highlighter stroke, composited below the ink. */
  highlight?: boolean;
}
export interface Drawing { width: number; height: number; originX?: number; originY?: number; grid: number; showGrid?: boolean; shapes: FreeShape[] }
export function emptyDrawing(width = 640, height = 400): Drawing { return { width, height, grid: 10, showGrid: true, shapes: [] }; }
let counter = 0;
export function newId(d: Drawing): string {
  const ids = new Set(d.shapes.map(s => s.id));
  let id: string;
  do id = `s${(++counter).toString(36)}`; while (ids.has(id));
  return id;
}

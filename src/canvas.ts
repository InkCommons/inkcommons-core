/** Bounds in drawing units; the origin may be negative. */
export interface CanvasBounds { originX: number; originY: number; width: number; height: number }
const LIMIT = 100_000;
const CHUNK = 600;
const MARGIN = 80;
/** Grow in any direction near an edge, leaving document coordinates unchanged. */
export function growCanvas(bounds: CanvasBounds, point: readonly [number, number]): CanvasBounds {
  let { originX: x, originY: y, width, height } = bounds;
  if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) return { originX: x, originY: y, width, height };
  if (point[0] < x + MARGIN) { const extra = Math.min(x + LIMIT, Math.ceil((x + MARGIN - point[0]) / CHUNK) * CHUNK); x -= Math.max(0, extra); width += Math.max(0, extra); }
  if (point[1] < y + MARGIN) { const extra = Math.min(y + LIMIT, Math.ceil((y + MARGIN - point[1]) / CHUNK) * CHUNK); y -= Math.max(0, extra); height += Math.max(0, extra); }
  if (point[0] > x + width - MARGIN) width += Math.max(0, Math.min(LIMIT - x - width, Math.ceil((point[0] - x - width + MARGIN) / CHUNK) * CHUNK));
  if (point[1] > y + height - MARGIN) height += Math.max(0, Math.min(LIMIT - y - height, Math.ceil((point[1] - y - height + MARGIN) / CHUNK) * CHUNK));
  return { originX: x, originY: y, width, height };
}
/** Drawing units for a nominal millimetre using the CSS reference pixel. */
export function mmToDrawingUnits(mm: number): number { return mm * 96 / 25.4; }

import { rulingGeometry, type Geometry, type GeometryOptions } from './geometry';
import type { Ruling } from './types';

/** CSS pixels per millimetre at 96 dpi: the physical size of a ruling on a screen at 100 %. */
export const PX_PER_MM = 96 / 25.4;

/** A box in host units (CSS px or drawing units). */
export interface Box { x: number; y: number; width: number; height: number }

export interface ScreenOptions extends Omit<GeometryOptions, 'origin' | 'edges'> {
  /** Host units per mm; `PX_PER_MM` by default (real size). */
  pxPerMm?: number;
  /** Anchor of the ruling in host units (top of a period, start of the verticals); the box's corner by default. */
  origin?: { x?: number; y?: number };
  /** Paint the palette's sheet colour under the lines. */
  background?: boolean;
}

const n = (v: number): string => String(Math.round(v * 1000) / 1000);

function frameOf(r: Ruling, box: Box, options: ScreenOptions): { s: number; geometry: Geometry } {
  const s = Number.isFinite(options.pxPerMm) && options.pxPerMm! > 0 ? options.pxPerMm! : PX_PER_MM;
  const frame = { x: box.x / s, y: box.y / s, width: box.width / s, height: box.height / s };
  const origin = options.origin && { x: options.origin.x === undefined ? undefined : options.origin.x / s, y: options.origin.y === undefined ? undefined : options.origin.y / s };
  const geometry = rulingGeometry(r, frame, { ...options, origin });
  return { s, geometry };
}

/**
 * SVG markup of a ruling over a box, for an `svg` whose user space is the
 * host's: a group `ic-ruling` (`data-ruling` holds the id) with one path per
 * line style. Line classes are `ic-ruling-<role>`: major, minor, rule, grid,
 * baseline, midline, ascender, descender, top, bottom, vertical, slant,
 * margin; tints are `ic-ruling-band` and `ic-ruling-alternate`. Lines only,
 * no background, unless `background` is set.
 */
export function rulingSvg(r: Ruling, box: Box, options: ScreenOptions = {}): string {
  if (![box.x, box.y, box.width, box.height].every(Number.isFinite) || box.width <= 0 || box.height <= 0) return '';
  const { s, geometry } = frameOf(r, box, options);
  const parts: string[] = [];
  if (options.background) parts.push(`<rect class="ic-ruling-sheet" x="${n(box.x)}" y="${n(box.y)}" width="${n(box.width)}" height="${n(box.height)}" fill="${geometry.background}"/>`);
  for (const f of geometry.fills) {
    const d = f.rects.map(([x, y, w, h]) => `M${n(x * s)} ${n(y * s)}h${n(w * s)}v${n(h * s)}h${n(-w * s)}z`).join('');
    parts.push(`<path class="ic-ruling-${f.role}" d="${d}" fill="${f.colour}"/>`);
  }
  for (const g of geometry.strokes) {
    const d = g.segments.map(([a, b, c, e]) => `M${n(a * s)} ${n(b * s)}L${n(c * s)} ${n(e * s)}`).join('');
    const dash = g.dash ? ` stroke-dasharray="${g.dash.map((v) => n(v * s)).join(' ')}"` : '';
    parts.push(`<path class="ic-ruling-${g.role}" d="${d}" fill="none" stroke="${g.colour}" stroke-width="${n(g.weight * s)}"${dash}/>`);
  }
  return `<g class="ic-ruling" data-ruling="${r.id}" pointer-events="none">${parts.join('')}</g>`;
}

/** The smallest part of a 2D canvas context the renderer needs. */
export interface CanvasLike {
  save(): void; restore(): void; beginPath(): void; stroke(): void; fill(): void;
  moveTo(x: number, y: number): void; lineTo(x: number, y: number): void; rect(x: number, y: number, w: number, h: number): void;
  setLineDash(segments: number[]): void;
  lineWidth: number; strokeStyle: unknown; fillStyle: unknown; lineCap: string;
}

/** Draws a ruling on a 2D canvas, in the context's current units, with the same geometry as `rulingSvg`. */
export function drawRuling(ctx: CanvasLike, r: Ruling, box: Box, options: ScreenOptions = {}): void {
  if (![box.x, box.y, box.width, box.height].every(Number.isFinite) || box.width <= 0 || box.height <= 0) return;
  const { s, geometry } = frameOf(r, box, options);
  ctx.save();
  if (options.background) {
    ctx.fillStyle = geometry.background;
    ctx.beginPath(); ctx.rect(box.x, box.y, box.width, box.height); ctx.fill();
  }
  for (const f of geometry.fills) {
    ctx.fillStyle = f.colour;
    ctx.beginPath();
    for (const [x, y, w, h] of f.rects) ctx.rect(x * s, y * s, w * s, h * s);
    ctx.fill();
  }
  ctx.lineCap = 'butt';
  for (const g of geometry.strokes) {
    ctx.strokeStyle = g.colour;
    ctx.lineWidth = g.weight * s;
    ctx.setLineDash(g.dash ? g.dash.map((v) => v * s) : []);
    ctx.beginPath();
    for (const [a, b, c, e] of g.segments) { ctx.moveTo(a * s, b * s); ctx.lineTo(c * s, e * s); }
    ctx.stroke();
  }
  ctx.restore();
}

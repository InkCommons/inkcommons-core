import { palette, type PaletteId, type Theme } from './palette';
import type { ColourRole, Ruling, Zones } from './types';

/** A rectangle in mm. */
export interface Frame { x: number; y: number; width: number; height: number }

export interface MarginOption {
  /** `start` and `end` follow the script direction; `left` and `right` are physical. */
  side?: 'start' | 'end' | 'left' | 'right';
  /** Distance from that edge of the frame, mm. */
  distance?: number;
}

export interface RulingStyle {
  theme?: Theme;
  palette?: PaletteId;
  /** Show the ruling's margin (default), hide it (false) or move it. */
  margin?: boolean | MarginOption;
  /** Dys-friendly options: tint every other line, a thicker baseline. */
  dys?: { alternate?: boolean; thickBaseline?: boolean };
  /** Draw the ruling's tinted bands (default true). */
  bands?: boolean;
  /** Hide slant guides (false), or set their angle in degrees from the baseline (calligraphy: 55 for a roundhand). */
  slant?: boolean | number;
}

export interface GeometryOptions extends RulingStyle {
  /**
   * Anchor of the ruling, mm: the top of a period lies on `y`, and vertical
   * lines are counted from `x` (from the margin line when there is one).
   * Default: the frame's top-left corner.
   */
  origin?: { x?: number; y?: number };
  /** Edges the margin is measured from, mm. Default: the frame's. */
  edges?: { left: number; right: number };
}

export type Segment = [number, number, number, number];
export type Rect = [number, number, number, number];

export interface StrokeGroup {
  /** CSS class suffix and meaning: the line role, `vertical`, `slant` or `margin`. */
  role: string;
  colourRole: ColourRole;
  colour: string;
  /** mm */
  weight: number;
  dash?: number[];
  segments: Segment[];
}

export interface FillGroup { role: string; colourRole: ColourRole; colour: string; rects: Rect[] }

export interface Geometry { background: string; fills: FillGroup[]; strokes: StrokeGroup[] }

const EPS = 1e-6;
const MAX_SEGMENTS = 50_000;

/** Drawing order: tints, thin lines, guides, main lines, margin on top. */
const Z: Record<string, number> = { 'cell-guide': 1, cell: 4, minor: 1, grid: 1, vertical: 2, slant: 2, rule: 3, top: 3, bottom: 3, ascender: 3, descender: 3, midline: 3, header: 3, major: 4, baseline: 4, margin: 5 };

/** Whether a margin is drawn, on which physical side and how far from it. */
export function resolveMargin(r: Ruling, option: RulingStyle['margin']): { side: 'left' | 'right'; distance: number; opposite?: number } | undefined {
  if (option === false || !r.margin) return undefined;
  const o = typeof option === 'object' ? option : {};
  const logical = o.side ?? r.margin.side;
  const side = logical === 'left' || logical === 'right'
    ? logical
    : (logical === 'start') === (r.direction === 'ltr') ? 'left' : 'right';
  const distance = Number.isFinite(o.distance) && o.distance! >= 0 ? o.distance! : r.margin.distance;
  return r.margin.opposite ? { side, distance, opposite: r.margin.opposite } : { side, distance };
}

/**
 * Lines, tints and guides of a ruling over a frame, in mm. The single
 * geometry behind the SVG, Canvas and PDF renderers.
 */
export function rulingGeometry(r: Ruling, frame: Frame, options: GeometryOptions = {}): Geometry {
  const pal = palette(options.palette, options.theme);
  const colour = (role: ColourRole): string => pal.colours[role];
  const x0 = frame.x, x1 = frame.x + frame.width, y0 = frame.y, y1 = frame.y + frame.height;
  const strokes = new Map<string, StrokeGroup>();
  const fills = new Map<string, FillGroup>();
  let count = 0;
  const add = (role: string, colourRole: ColourRole, weight: number, dash: readonly number[] | undefined, seg: Segment): void => {
    if (count++ > MAX_SEGMENTS) return;
    const key = `${Z[role] ?? 3}|${role}|${colourRole}|${weight}|${dash?.join(',') ?? ''}`;
    let g = strokes.get(key);
    if (!g) strokes.set(key, g = { role, colourRole, colour: colour(colourRole), weight, ...(dash?.length ? { dash: [...dash] } : {}), segments: [] });
    g.segments.push(seg);
  };
  const fill = (role: string, colourRole: ColourRole, rect: Rect): void => {
    const key = `${role}|${colourRole}`;
    let g = fills.get(key);
    if (!g) fills.set(key, g = { role, colourRole, colour: colour(colourRole), rects: [] });
    g.rects.push(rect);
  };

  const margin = resolveMargin(r, options.margin);
  const edges = options.edges ?? { left: x0, right: x1 };
  const marginX = margin ? (margin.side === 'left' ? edges.left + margin.distance : edges.right - margin.distance) : undefined;
  const ox = options.origin?.x ?? marginX ?? x0;
  const oy = options.origin?.y ?? y0;
  const P = r.period;
  const kFirst = Math.floor((y0 - oy) / P) - 1, kLast = Math.ceil((y1 - oy) / P) + 1;
  const zones: Zones | undefined = r.zones;
  const inY = (y: number): boolean => y >= y0 - EPS && y <= y1 + EPS;
  const clipRect = (x: number, y: number, w: number, h: number): void | Rect => {
    const a = Math.max(x, x0), b = Math.max(y, y0), c = Math.min(x + w, x1), d = Math.min(y + h, y1);
    if (c - a > EPS && d - b > EPS) return [a, b, c - a, d - b];
  };

  // Tints first.
  for (let k = kFirst; k <= kLast; k++) {
    const top = oy + k * P;
    if (options.dys?.alternate && ((k % 2) + 2) % 2 === 1) {
      const rect = clipRect(x0, top, x1 - x0, P);
      if (rect) fill('alternate', 'alternate', rect);
    }
    if (options.bands !== false) {
      for (const b of r.bands ?? []) {
        const rect = clipRect(x0, top + b.from, x1 - x0, b.to - b.from);
        if (rect) fill('band', b.colour, rect);
      }
    }
  }

  // Horizontal lines; a line on the period's lower edge belongs to the next period.
  const thick = options.dys?.thickBaseline && zones;
  for (let k = kFirst; k <= kLast; k++) {
    for (const l of r.lines) {
      if (l.y >= P - EPS) continue;
      const y = oy + k * P + l.y;
      if (!inY(y)) continue;
      const isBaseline = thick && Math.abs(((l.y - zones.baseline) % P + P) % P) < EPS;
      const weight = isBaseline ? Math.max(l.weight * 2.5, 0.45) : l.weight;
      add(isBaseline ? 'baseline' : l.role, isBaseline ? 'major' : l.colour, weight, isBaseline ? undefined : l.dash, [x0, y, x1, y]);
    }
  }

  // Verticals, over the whole frame.
  for (const v of r.verticals ?? []) {
    const start = ox + (v.offset ?? 0);
    const first = Math.ceil((x0 - start) / v.spacing - EPS), last = Math.floor((x1 - start) / v.spacing + EPS);
    for (let i = first; i <= last; i++) {
      const x = start + i * v.spacing;
      if (marginX !== undefined && Math.abs(x - marginX) < EPS) continue;
      add(v.role ?? 'vertical', v.colour, v.weight, v.dash, [x, y0, x, y1]);
    }
  }

  // Slant guides, within their band of each period (or the whole frame).
  if (options.slant !== false) {
    for (const s of r.slant ?? []) {
      const angle = typeof options.slant === 'number' && options.slant >= 30 && options.slant <= 150 ? options.slant : s.angle;
      const dx = 1 / Math.tan((angle * Math.PI) / 180);
      const bands: [number, number][] = [];
      if (s.from === undefined && s.to === undefined) bands.push([y0, y1]);
      else for (let k = kFirst; k <= kLast; k++) bands.push([oy + k * P + (s.from ?? 0), oy + k * P + (s.to ?? P)]);
      for (const [ta, tb] of bands) {
        const a = Math.max(ta, y0), b = Math.min(tb, y1);
        if (b - a <= EPS) continue;
        // A line through (ox + i * spacing, tb) rising forward by dx per mm.
        const h = tb - ta;
        const iFirst = Math.floor((x0 - ox - Math.max(0, dx) * h) / s.spacing) - 1;
        const iLast = Math.ceil((x1 - ox - Math.min(0, dx) * h) / s.spacing) + 1;
        for (let i = iFirst; i <= iLast; i++) {
          const xb = ox + i * s.spacing;
          const seg = clipSegment([xb + dx * (tb - b), b, xb + dx * (tb - a), a], x0, a, x1, b);
          if (seg) add('slant', s.colour, s.weight, s.dash, seg);
        }
      }
    }
  }

  // Character cells: borders, inner guides and ruby columns.
  if (r.cells) {
    const c = r.cells;
    const pitchX = c.width + (c.gapX ?? 0) + (c.ruby ?? 0);
    const pitchY = r.period;
    const cy = c.y ?? 0;
    const seen = new Set<string>();
    const edge = (role: string, st: { colour: ColourRole; weight: number; dash?: readonly number[] }, seg: Segment): void => {
      const key = `${role}|${seg.map((v) => Math.round(v * 1000)).join(',')}`;
      if (seen.has(key)) return;
      seen.add(key);
      const clipped = clipSegment(seg, x0, y0, x1, y1);
      if (clipped) add(role, st.colour, st.weight, st.dash, clipped);
    };
    // Whole cells only. Columns are centred across the frame unless the
    // host anchors them; a fixed grid (manuscript paper) is centred both ways.
    const runW = (n: number): number => n * pitchX - (c.gapX ?? 0);
    const cols = c.count ? c.count[0] : Math.max(0, Math.floor((x1 - x0 + (c.gapX ?? 0) + EPS) / pitchX));
    // A fixed grid larger than the frame (a preview) starts where writing starts.
    const spareX = x1 - x0 - runW(cols);
    const cx = c.count && spareX < 0 ? (r.writing === 'vertical' ? x1 - runW(cols) : x0)
      : c.count || options.origin?.x === undefined ? x0 + spareX / 2 : ox;
    let ry = oy, kA = kFirst, kB = kLast;
    if (c.count) {
      const spareY = y1 - y0 - ((c.count[1] - 1) * pitchY + c.height);
      ry = (spareY < 0 ? y0 : y0 + spareY / 2) - cy;
      kA = 0; kB = c.count[1] - 1;
    }
    const iFirst = c.count || options.origin?.x === undefined ? 0 : Math.ceil((x0 - cx) / pitchX - EPS);
    const iLast = c.count || options.origin?.x === undefined ? cols - 1 : Math.floor((x1 - cx - c.width - (c.ruby ?? 0)) / pitchX + EPS);
    const g = c.guide ?? { colour: 'minor' as ColourRole, weight: 0.13, dash: [1, 1] };
    for (let k = kA; k <= kB; k++) {
      const top = ry + k * pitchY + cy, bottom = top + c.height;
      if (top < y0 - EPS || bottom > y1 + EPS) continue;
      for (let i = iFirst; i <= iLast; i++) {
        const left = cx + i * pitchX, right = left + c.width;
        if (left < x0 - EPS || right + (c.ruby ?? 0) > x1 + EPS) continue;
        edge('cell', c.border, [left, top, right, top]);
        edge('cell', c.border, [left, bottom, right, bottom]);
        edge('cell', c.border, [left, top, left, bottom]);
        edge('cell', c.border, [right, top, right, bottom]);
        if (c.ruby) {
          edge('cell', c.border, [right + c.ruby, top, right + c.ruby, bottom]);
          edge('cell', c.border, [right, top, right + c.ruby, top]);
          edge('cell', c.border, [right, bottom, right + c.ruby, bottom]);
        }
        const mx = (left + right) / 2, my = (top + bottom) / 2;
        for (const kind of c.guides ?? []) {
          if (kind === 'cross') { edge('cell-guide', g, [left, my, right, my]); edge('cell-guide', g, [mx, top, mx, bottom]); }
          if (kind === 'diagonal') { edge('cell-guide', g, [left, top, right, bottom]); edge('cell-guide', g, [right, top, left, bottom]); }
          if (kind === 'nine') for (const f of [1 / 3, 2 / 3]) {
            edge('cell-guide', g, [left, top + f * c.height, right, top + f * c.height]);
            edge('cell-guide', g, [left + f * c.width, top, left + f * c.width, bottom]);
          }
          if (kind === 'inner') {
            const q = c.inner ?? 0.6, w = c.width * q, h = c.height * q;
            const a = mx - w / 2, b = my - h / 2;
            edge('cell-guide', g, [a, b, a + w, b]); edge('cell-guide', g, [a, b + h, a + w, b + h]);
            edge('cell-guide', g, [a, b, a, b + h]); edge('cell-guide', g, [a + w, b, a + w, b + h]);
          }
        }
      }
    }
  }

  if (r.margin && margin) {
    const xs = [marginX!];
    if (margin.opposite) xs.push(margin.side === 'left' ? edges.right - margin.opposite : edges.left + margin.opposite);
    for (const x of xs) if (x >= x0 - EPS && x <= x1 + EPS) add('margin', r.margin.colour, r.margin.weight, r.margin.dash, [x, y0, x, y1]);
  }

  const order = (g: StrokeGroup): number => Z[g.role] ?? 3;
  return {
    background: pal.background,
    fills: [...fills.values()].sort((a, b) => (a.role === 'alternate' ? -1 : 0) - (b.role === 'alternate' ? -1 : 0)),
    strokes: [...strokes.values()].sort((a, b) => order(a) - order(b)),
  };
}

/** Liang–Barsky clip of a segment to a rectangle. */
function clipSegment([ax, ay, bx, by]: Segment, xmin: number, ymin: number, xmax: number, ymax: number): Segment | undefined {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [[-dx, ax - xmin], [dx, xmax - ax], [-dy, ay - ymin], [dy, ymax - ay]] as const) {
    if (Math.abs(p) < EPS) { if (q < -EPS) return undefined; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return undefined; if (t > t0) t0 = t; }
    else { if (t < t0) return undefined; if (t < t1) t1 = t; }
  }
  if (t1 - t0 < EPS) return undefined;
  return [ax + t0 * dx, ay + t0 * dy, ax + t1 * dx, ay + t1 * dy];
}

/** Letter zones of one writing line as positions in the period, mm (y grows downwards). */
export interface ZoneLines { baseline: number; xHeight: number; ascender: number; descender: number; capHeight?: number }

/**
 * Where a ruling's writing lines are inside a frame, mm: for each line, the
 * y of its baseline, x-height line, ascender and descender lines. Hosts use
 * them to place a tracing model and to record which zone lines the writer
 * saw. Empty for rulings without zones (plain squares).
 */
export function rulingRows(r: Ruling, frame: Frame, origin: { y?: number } = {}): ZoneLines[] {
  const z = r.zones;
  if (!z) return [];
  const oy = origin.y ?? frame.y, P = r.period;
  const rows: ZoneLines[] = [];
  for (let k = Math.floor((frame.y - oy) / P) - 1; k <= Math.ceil((frame.y + frame.height - oy) / P); k++) {
    const b = oy + k * P + z.baseline;
    if (b - z.ascender < frame.y - EPS || b + z.descender > frame.y + frame.height + EPS) continue;
    rows.push({ baseline: b, xHeight: b - z.xHeight, ascender: b - z.ascender, descender: b + z.descender, ...(z.capHeight ? { capHeight: b - z.capHeight } : {}) });
  }
  return rows;
}

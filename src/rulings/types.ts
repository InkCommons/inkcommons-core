/**
 * Notebook rulings: declarative descriptors.
 *
 * A ruling is plain data. Every length is in millimetres on paper; the
 * renderers scale it to the host (`pxPerMm`) or to a PDF page. One
 * descriptor feeds the SVG, Canvas and PDF renderers, the zone metadata used
 * by recognition, the picker groups and the catalogue documentation, so they
 * never diverge.
 */

/** A text in French and English. */
export interface Localised { fr: string; en: string }

/** Writing systems. `any` for rulings that do not frame a script (squares, dots). */
export type RulingScript = 'latin' | 'cyrillic' | 'devanagari' | 'arabic' | 'cjk' | 'any';

/**
 * Colour roles. A palette (light, dark, monochrome, high contrast, non-glare)
 * gives each role a colour, so the hierarchy survives every theme.
 */
export type ColourRole =
  | 'major' // main lines (Seyès strong lines, a system's baseline)
  | 'minor' // thin interlines
  | 'rule' // plain ruled lines
  | 'grid' // square grid lines
  | 'vertical' // vertical guides of a ruling
  | 'guide' // top / bottom lines of a line system
  | 'midline' // dashed or dotted midline
  | 'slant' // slant guides
  | 'margin' // margin line
  | 'red' // red lines of a two-colour ruling
  | 'blue' // blue lines of a two-colour ruling
  | 'band' // tinted band (middle band of a system)
  | 'sky' | 'grass' | 'earth' // three-zone pedagogy bands
  | 'alternate'; // tint of every other line for dys-friendly paper

/**
 * What a horizontal line means. Recognition reads the roles that carry a
 * zone (baseline, midline, ascender, descender); the others are decoration.
 */
export type LineRole = 'major' | 'minor' | 'rule' | 'grid' | 'baseline' | 'midline' | 'ascender' | 'descender' | 'top' | 'bottom' | 'header';

/** A stroke style, lengths in mm. */
export interface StrokeStyle {
  colour: ColourRole;
  /** Stroke width in mm. */
  weight: number;
  /** Dash pattern in mm (on, off, ...). Solid when absent. */
  dash?: readonly number[];
}

/** A horizontal line, `y` mm below the top of the repeat period. */
export interface HLine extends StrokeStyle { y: number; role: LineRole }

/** A tinted band within the period. */
export interface Band { from: number; to: number; colour: ColourRole }

/** Vertical lines every `spacing` mm from the ruling's x origin. */
export interface Verticals extends StrokeStyle { spacing: number; offset?: number; role?: 'vertical' | 'grid' }

/**
 * Slant guides: lines leaning `angle` degrees from the baseline (90 is
 * upright; a forward slope is below 90), every `spacing` mm along the
 * baseline. Limited to `from`–`to` within the period, or the whole height.
 */
export interface Slant extends StrokeStyle { angle: number; spacing: number; from?: number; to?: number }

/** Guides inside a cell: a dashed cross, diagonals, a 3 × 3 grid, an inner square. */
export type CellGuide = 'cross' | 'diagonal' | 'nine' | 'inner';

/**
 * Character cells (CJK practice grids, manuscript paper). Cells are
 * `width` × `height` mm, `gapX` mm apart horizontally, their top `y` mm
 * below the top of the period; the period repeats rows of cells, so a band
 * of `period − y − height` mm separates rows. Only whole cells are drawn,
 * centred across the frame. `count` fixes the grid (manuscript paper:
 * 20 × 20) and centres it both ways.
 */
export interface Cells {
  width: number;
  height: number;
  y?: number;
  gapX?: number;
  border: StrokeStyle;
  guides?: readonly CellGuide[];
  guide?: StrokeStyle;
  /** Inner square of a 回宫格 cell, as a fraction of the cell. */
  inner?: number;
  /** A narrow ruby (furigana) column beside each cell, mm, on the right. */
  ruby?: number;
  count?: readonly [number, number];
}

/** A margin line `distance` mm from the start edge (left in LTR, right in RTL) or from the end edge. */
export interface Margin extends StrokeStyle {
  side: 'start' | 'end';
  distance: number;
  /** A second margin line this far from the opposite edge (German correction margin). */
  opposite?: number;
}

/**
 * Letter zones of one writing line, in mm. `baseline` is the offset of the
 * baseline in the period; the others are heights above (x-height, ascender,
 * capital) or depths below (descender) the baseline. `unit` names the
 * ruling's own unit when the pedagogy counts in it (Seyès interlines).
 */
export interface Zones {
  baseline: number;
  xHeight: number;
  ascender: number;
  descender: number;
  capHeight?: number;
  unit?: { mm: number; name: Localised; xHeight: number; ascender: number; descender: number };
}

/** Where a ruling starts on a printed page, as real notebooks do. mm. */
export interface PageLayout {
  /** Blank header band at the top of the page before the first period. */
  top: number;
  /** Blank band at the bottom. */
  bottom: number;
  /** Blank band on the left and right of a printed page (character grids). */
  side?: number;
  /** The page orientation the grid is made for (manuscript paper is landscape). */
  orientation?: 'portrait' | 'landscape';
  /** Notes on why, for the documentation. */
  note?: Localised;
  /**
   * Historical copybooks: the first `rows` writing lines of each page hold
   * the model ("copy"), set apart from the practice lines below by a rule.
   */
  model?: { rows: number };
}

export interface Source {
  title: string;
  url?: string;
  /** What this source supports. */
  note?: string;
  /**
   * A retailer's product sheet or buying guide: cited without naming the
   * brand, its values counted as approximate.
   */
  product?: boolean;
}

/** A school level, with ages, ordered within its progression. */
export interface Level extends Localised { ages?: readonly [number, number] }

export type RegionId = 'FR' | 'DE' | 'IT' | 'ES' | 'RU' | 'US' | 'GB' | 'IN' | 'CN' | 'JP' | 'KR' | 'AR' | 'INT' | 'CAL';

export interface Ruling {
  /** Stable id, e.g. `fr-seyes-2`. Used by manifests, the picker and URLs. */
  id: string;
  /** Family id; variants of a family share it (Seyès 3, 2.5 and 2 mm). */
  family: string;
  /** Variant label within the family. */
  variant?: Localised;
  names: Localised & { native?: string; nativeLang?: string };
  region: RegionId;
  /** Countries where it is used, ISO 3166 codes. */
  countries: readonly string[];
  level: Level;
  /** Progression within a country (atlas timeline): id and step. */
  progression?: { id: string; step: number };
  script: RulingScript;
  direction: 'ltr' | 'rtl';
  /** Vertical repeat, mm. */
  period: number;
  lines: readonly HLine[];
  bands?: readonly Band[];
  verticals?: readonly Verticals[];
  slant?: readonly Slant[];
  cells?: Cells;
  /** Writing direction of lines: CJK manuscript paper is written in vertical columns, right to left. */
  writing?: 'horizontal' | 'vertical';
  margin?: Margin;
  zones?: Zones;
  layout: PageLayout;
  description: Localised;
  history?: Localised;
  sources: readonly Source[];
  /**
   * The dimensions that are not standardised: products differ and the
   * catalogue uses a common value. Empty or absent when exact.
   */
  approximate?: readonly string[];
  /** Delivery phase (1 school Latin, 2 calligraphy, 3 CJK, Devanagari, Arabic). */
  phase: 1 | 2 | 3;
  /** In the picker's short list. */
  common?: boolean;
}

import { rulingGeometry, rulingRows, resolveMargin, type Frame, type Geometry, type RulingStyle } from './geometry';
import { palette } from './palette';
import type { Ruling } from './types';

/**
 * Blank notebook sheets as a vector PDF, built in the browser (or Node) with
 * no dependency: lines, dashes, tints and a little Helvetica text. Lengths
 * are exact: 1 pt = 25.4/72 mm, and the document asks viewers not to scale
 * it when printing (`/PrintScaling /None`).
 */
export type PageSize = 'A4' | 'A5' | 'Letter' | 'Legal';

/** Page sizes in mm, portrait. */
export const PAGE_SIZES: Readonly<Record<PageSize, readonly [number, number]>> = {
  A4: [210, 297],
  A5: [148, 210],
  Letter: [215.9, 279.4],
  Legal: [215.9, 355.6],
};

export const PT_PER_MM = 72 / 25.4;

export interface PdfSection {
  ruling: Ruling;
  /** Height of this section, mm; the last section takes the rest of the page. */
  height?: number;
}

export interface PdfOptions extends RulingStyle {
  page?: PageSize;
  orientation?: 'portrait' | 'landscape';
  /** Number of identical pages (1 to 200). */
  pages?: number;
  /** Margin on the other side on even pages (recto-verso). */
  mirror?: boolean;
  /** A small footer line; `false` or absent for none. */
  footer?: false | string;
  /** A 10 cm scale bar to check that the printer did not scale the page. */
  scaleBar?: boolean;
  /** Mixed page: sections stacked from the top (a model line, then practice lines). Overrides the ruling. */
  sections?: readonly PdfSection[];
  /** Document title (metadata). */
  title?: string;
  /** A tracing model, repeated on the writing lines of each page. */
  trace?: PdfTrace;
}

/**
 * A tracing model: a 1-bit picture of the model text (1 = ink), printed in
 * a light colour on the writing lines, its baseline on the ruling's
 * baseline. The host renders the text (with the cursive font engine); the
 * PDF only places it. `baseline` is mm from the top of the picture.
 */
export interface PdfTrace {
  width: number;
  height: number;
  /** Packed rows, most significant bit first, each row padded to a whole byte. */
  bits: Uint8Array;
  widthMm: number;
  heightMm: number;
  baseline: number;
  /** mm from the start of the writing line (after the margin). Default 4. */
  inset?: number;
  /** How many writing lines get the model on each page; all by default. */
  rows?: number;
  /** `#rrggbb`; a light grey by default. */
  colour?: string;
}

/** Where a page puts its ruling, mm from the top-left corner: for tests and the documentation. */
export interface PdfPagePlan {
  width: number;
  height: number;
  sections: { ruling: Ruling; frame: Frame; marginSide?: 'left' | 'right' }[];
  /** y of the rules that set the model lines of a copybook apart, mm. */
  separators: number[];
}

const SCALE_BAR_MM = 100;
const BOTTOM_EXTRAS_MM = 12;

/** The layout of page `index` (0-based): page size and each section's frame. */
export function pdfPagePlan(r: Ruling, options: PdfOptions = {}, index = 0): PdfPagePlan {
  const [pw, ph] = PAGE_SIZES[options.page ?? 'A4'] ?? PAGE_SIZES.A4;
  const [width, height] = options.orientation === 'landscape' ? [ph, pw] : [pw, ph];
  const model = r.layout.model;
  const sections = options.sections?.length ? options.sections
    : model && model.rows > 0 ? [{ ruling: r, height: model.rows * r.period }, { ruling: r }] : [{ ruling: r }];
  const top = sections[0]!.ruling.layout.top;
  const last = sections[sections.length - 1]!.ruling;
  const bottom = Math.max(last.layout.bottom, options.footer || options.scaleBar ? BOTTOM_EXTRAS_MM : 0);
  let y = top;
  const out: PdfPagePlan['sections'] = [];
  sections.forEach((s, i) => {
    const rest = height - bottom - y;
    const h = i === sections.length - 1 || !(s.height! > 0) ? rest : Math.min(s.height!, rest);
    if (h <= 0) return;
    let marginSide = resolveMargin(s.ruling, options.margin)?.side;
    if (marginSide && options.mirror && index % 2 === 1) marginSide = marginSide === 'left' ? 'right' : 'left';
    const side = s.ruling.layout.side ?? 0;
    out.push({ ruling: s.ruling, frame: { x: side, y, width: width - 2 * side, height: h }, ...(marginSide ? { marginSide } : {}) });
    y += h;
  });
  const separators = !options.sections?.length && model && out.length > 1 ? [out[1]!.frame.y] : [];
  return { width, height, sections: out, separators };
}

const f = (v: number): string => {
  const s = (Math.round(v * 1000) / 1000).toFixed(3).replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s;
};
const rgb = (hex: string): string => [1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');

/** A PDF string in WinAnsi (Latin-1) for the standard Helvetica font; other characters become '?'. */
const FRACTIONS: Record<string, string> = { '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8', '⅓': '1/3', '⅔': '2/3' };

function pdfText(text: string): string {
  let out = '(';
  for (const ch of text.replace(/[⅛⅜⅝⅞⅓⅔]/g, (f) => FRACTIONS[f]!)) {
    const c = ch.codePointAt(0)!;
    if (ch === '(' || ch === ')' || ch === '\\') out += '\\' + ch;
    else if (c >= 0x20 && c <= 0x7e) out += ch;
    else if (c >= 0xa0 && c <= 0xff) out += '\\' + c.toString(8).padStart(3, '0');
    else if (c === 0x2019) out += "'";
    else if (c === 0x2013 || c === 0x2014) out += '-';
    else out += '?';
  }
  return out + ')';
}

function pageContent(plan: PdfPagePlan, options: PdfOptions): string {
  const H = plan.height, k = PT_PER_MM;
  const X = (x: number): string => f(x * k), Y = (y: number): string => f((H - y) * k);
  const ops: string[] = ['0 J 0 j'];
  const draw = (g: Geometry): void => {
    for (const fl of g.fills) {
      ops.push(`${rgb(fl.colour)} rg`);
      for (const [x, y, w, h] of fl.rects) ops.push(`${X(x)} ${Y(y + h)} ${f(w * k)} ${f(h * k)} re`);
      ops.push('f');
    }
    for (const s of g.strokes) {
      ops.push(`${f(s.weight * k)} w [${(s.dash ?? []).map((d) => f(d * k)).join(' ')}] 0 d ${rgb(s.colour)} RG`);
      for (const [a, b, c, d] of s.segments) ops.push(`${X(a)} ${Y(b)} m ${X(c)} ${Y(d)} l`);
      ops.push('S');
    }
  };
  for (const s of plan.sections) {
    const margin = options.margin === false ? false : s.marginSide ? { ...(typeof options.margin === 'object' ? options.margin : {}), side: s.marginSide } : options.margin;
    draw(rulingGeometry(s.ruling, s.frame, { ...options, theme: 'light', margin, origin: { y: s.frame.y }, edges: { left: 0, right: plan.width } }));
  }
  for (const y of plan.separators) {
    ops.push(`0.5 w [] 0 d ${rgb(palette(options.palette).colours.major)} RG ${X(0)} ${Y(y)} m ${X(plan.width)} ${Y(y)} l S`);
  }
  if (options.trace) {
    const tr = options.trace;
    const inset = tr.inset ?? 4;
    ops.push(`${rgb(tr.colour ?? '#b8b8b8')} rg`);
    for (const s of plan.sections) {
      const m = resolveMargin(s.ruling, options.margin);
      const side = s.marginSide ?? m?.side;
      // The model starts where the writing starts: after the left margin, or
      // before the right one for a right-to-left script.
      const rtl = s.ruling.direction === 'rtl';
      const left = m && side === 'left' ? m.distance : s.frame.x;
      const right = m && side === 'right' ? plan.width - m.distance : s.frame.x + s.frame.width;
      const rows = rulingRows(s.ruling, s.frame, { y: s.frame.y }).slice(0, tr.rows ?? Infinity);
      for (const row of rows) {
        const x = rtl ? right - inset - tr.widthMm : left + inset, top = row.baseline - tr.baseline;
        ops.push(`q ${f(tr.widthMm * k)} 0 0 ${f(tr.heightMm * k)} ${X(x)} ${Y(top + tr.heightMm)} cm /Trace Do Q`);
      }
    }
  }
  const grey = rgb('#808080');
  if (options.scaleBar) {
    const x0 = 10, y = H - 6;
    ops.push(`0.25 w [] 0 d ${grey} RG ${X(x0)} ${Y(y)} m ${X(x0 + SCALE_BAR_MM)} ${Y(y)} l`);
    for (let i = 0; i <= 10; i++) ops.push(`${X(x0 + i * 10)} ${Y(y)} m ${X(x0 + i * 10)} ${Y(y - (i % 5 === 0 ? 2.5 : 1.5))} l`);
    ops.push('S', `BT /F1 6 Tf ${grey} rg ${X(x0 + SCALE_BAR_MM + 2)} ${Y(y + 0.8)} Td (10 cm) Tj ET`);
  }
  if (options.footer) {
    const x = options.scaleBar ? 10 + SCALE_BAR_MM + 16 : 10;
    ops.push(`BT /F1 6.5 Tf ${grey} rg ${X(x)} ${Y(H - 5.2)} Td ${pdfText(options.footer)} Tj ET`);
  }
  return ops.join('\n');
}

function validTrace(t: PdfTrace): boolean {
  return Number.isInteger(t.width) && Number.isInteger(t.height) && t.width > 0 && t.height > 0 && t.width <= 20000 && t.height <= 20000 &&
    t.bits instanceof Uint8Array && t.bits.length === Math.ceil(t.width / 8) * t.height &&
    [t.widthMm, t.heightMm, t.baseline].every(Number.isFinite) && t.widthMm > 0 && t.heightMm > 0 &&
    (t.colour === undefined || /^#[0-9a-f]{6}$/i.test(t.colour));
}

function binary(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return out;
}

/** A blank sheet (or `pages` sheets) of a ruling as PDF bytes. */
export function rulingPdf(r: Ruling, options: PdfOptions = {}): Uint8Array {
  const count = Math.max(1, Math.min(200, Math.floor(options.pages ?? 1) || 1));
  const objects: string[] = [];
  const add = (body: string): number => objects.push(body);
  const catalog = add(''), pages = add(''), font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const info = add(`<< /Title ${pdfText(options.title ?? r.names.en)} /Producer (InkCommons rulings) >>`);
  const tr = options.trace && validTrace(options.trace) ? options.trace : undefined;
  const image = tr ? add(`<< /Type /XObject /Subtype /Image /Width ${tr.width} /Height ${tr.height} /ImageMask true /BitsPerComponent 1 /Decode [1 0] /Length ${tr.bits.length} >>\nstream\n${binary(tr.bits)}\nendstream`) : 0;
  const resources = `<< /Font << /F1 ${font} 0 R >>${image ? ` /XObject << /Trace ${image} 0 R >>` : ''} >>`;
  const contentOptions = tr ? options : { ...options, trace: undefined };
  const kids: number[] = [];
  for (let i = 0; i < count; i++) {
    const plan = pdfPagePlan(r, options, i);
    const content = pageContent(plan, contentOptions);
    const stream = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${f(plan.width * PT_PER_MM)} ${f(plan.height * PT_PER_MM)}] /Resources ${resources} /Contents ${stream} 0 R >>`));
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pages} 0 R /ViewerPreferences << /PrintScaling /None >> >>`;
  objects[pages - 1] = `<< /Type /Pages /Kids [${kids.map((id) => `${id} 0 R`).join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.6\n%\xe2\xe3\xcf\xd3\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Every character is below 256 (text is escaped, images are bytes), so one byte each.
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i);
  return bytes;
}

// Notebook rulings: geometry against the documented dimensions, a snapshot
// render per ruling in light and dark, the contrast between main and thin
// lines, the PDF writer (structure and coordinates within 0.01 mm), the
// generated catalogue docs and the trademark denylist.
//
// Runs in Node on the built bundle. UPDATE_SNAPSHOTS=1 rewrites the
// snapshots after a deliberate change.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import * as R from '../dist/rulings.js';
import * as main from '../dist/index.js';

const close = (a, b, tol = 1e-6, label = '') => assert(Math.abs(a - b) <= tol, `${label}: ${a} against ${b}`);
const get = (id) => { const r = R.getRuling(id); assert(r, `ruling ${id}`); return r; };
const ys = (r, role) => r.lines.filter((l) => !role || l.role === role).map((l) => l.y).sort((a, b) => a - b);

// ——— Catalogue shape ———
const ids = R.RULINGS.map((r) => r.id);
assert.equal(new Set(ids).size, ids.length, 'unique ids');
assert.ok(main.rulings && main.rulings.RULINGS === undefined || main.rulings.RULINGS.length === ids.length, 'main entry re-exports the rulings namespace');
for (const r of R.RULINGS) {
  assert.match(r.id, /^[a-z]{2,4}-[a-z0-9.-]+$/, `${r.id}: id shape`);
  assert.ok(r.names.fr && r.names.en && r.description.fr && r.description.en, `${r.id}: names and description in French and English`);
  assert.ok(r.level.fr && r.level.en, `${r.id}: level`);
  assert.ok(r.sources.length > 0 && r.sources.every((s) => s.title), `${r.id}: sources`);
  assert.ok(r.period > 0 && (r.lines.length > 0 || r.cells), `${r.id}: period and lines or cells`);
  for (const l of r.lines) assert.ok(l.y >= 0 && l.y < r.period && l.weight > 0, `${r.id}: line inside the period`);
  if (r.zones) {
    const z = r.zones;
    assert.ok(z.xHeight > 0 && z.ascender >= z.xHeight && z.descender > 0 && z.baseline > 0 && z.baseline <= r.period, `${r.id}: zones`);
  }
  assert.ok(R.REGIONS.some((g) => g.id === r.region), `${r.id}: known region`);
  assert.ok(r.layout.top >= 0 && r.layout.bottom >= 0, `${r.id}: page layout`);
}
assert.ok(R.rulingGroups().every((g) => g.rulings.length > 0));
assert.equal(R.rulingGroups().reduce((n, g) => n + g.rulings.length, 0), ids.length, 'every ruling in one picker group');

// ——— France: Seyès family, interline 3, 2.5 and 2 mm ———
for (const i of [3, 2.5, 2]) {
  const r = get(`fr-seyes-${i}`);
  assert.equal(r.family, 'fr-seyes');
  close(r.period, 4 * i, 1e-9, 'strong lines every 4 interlines');
  assert.deepEqual(ys(r, 'major'), [0]);
  assert.deepEqual(ys(r, 'minor'), [i, 2 * i, 3 * i], 'three thin lines, one interline apart');
  close(r.verticals[0].spacing, 4 * i, 1e-9, 'verticals every strong-line spacing');
  close(r.margin.distance % (4 * i), 0, 1e-9, 'margin on a vertical');
  const z = r.zones;
  assert.deepEqual([z.xHeight, z.ascender, z.descender].map((v) => v / i), [1, 3, 2], 'x-height 1, loops 3 above, descenders 2 below (interlines)');
  assert.deepEqual([z.unit.xHeight, z.unit.ascender, z.unit.descender], [1, 3, 2]);
  close(z.baseline % r.period, 0, 1e-9, 'baseline on a strong line');
}
assert.deepEqual(R.rulingFamily('fr-seyes').map((r) => r.id), ['fr-seyes-3', 'fr-seyes-2.5', 'fr-seyes-2'], 'Seyès progression');
assert.equal(get('fr-petits-carreaux-5').period, 5);
assert.equal(get('fr-petits-carreaux-5').verticals[0].spacing, 5);
assert.deepEqual(['fr-seyes-3', 'fr-seyes-2.5', 'fr-seyes-2', 'fr-petits-carreaux-5'].map((id) => get(id).progression.step), [1, 2, 3, 4]);

// ——— Germany, DIN 16552-1 ———
const lineatur = (n, up, mid, down) => {
  const r = get(`de-lineatur-${n}`);
  const y = ys(r);
  assert.deepEqual(y.slice(1).map((v, k) => Math.round((v - y[k]) * 100) / 100), [up, mid, down].filter(Boolean), `Lineatur ${n} zones`);
  return r;
};
lineatur(1, 5, 5, 5);
assert.deepEqual(get('de-lineatur-1').bands, [{ from: 5, to: 10, colour: 'band' }], 'Lineatur 1: coloured middle band');
lineatur(2, 4, 4, 4);
lineatur(3, 3.5);
assert.equal(get('de-lineatur-4').period, 10);
assert.equal(get('de-lineatur-27').period, 9);
assert.equal(get('de-lineatur-28').period, 5);
assert.ok(get('de-lineatur-28').margin.opposite > 0, 'Lineatur 28: margins on both sides');

// ——— Italy, Spain ———
assert.deepEqual([get('it-rigatura-a').zones.xHeight, get('it-rigatura-a').period - get('it-rigatura-a').zones.xHeight], [5, 7], 'rigatura A: 5 mm band, 7 mm space');
assert.equal(get('it-rigatura-a').verticals[0].spacing, 28);
assert.equal(get('it-rigatura-c').period, 7);
assert.equal(get('it-quadretti-10').period, 10);
assert.equal(get('it-quadretti-5').period, 5);
assert.equal(get('es-pauta-3.5').zones.xHeight, 3.5);
assert.equal(get('es-pauta-2.5').zones.xHeight, 2.5);
assert.equal(get('es-cuadricula-4').verticals[0].spacing, 4);
for (const q of [3, 4]) {
  const r = get(`es-squares-guides-${q}`);
  assert.equal(r.verticals[0].spacing, q);
  assert.equal(r.zones.xHeight, q, 'the guide lines frame one square');
}

// ——— Russia, GOST 12063-89 ———
{
  const r = get('ru-kosaya-lineyka');
  assert.deepEqual(ys(r), [0, 4], 'a 4 mm band');
  assert.equal(r.period - 4, 8, '8 mm between bands');
  assert.deepEqual([r.slant[0].angle, r.slant[0].spacing], [65, 27], 'slant lines at 65°, 27 mm apart');
  assert.ok(r.lines[0].weight < r.lines[1].weight, 'top line thinner than the baseline');
  assert.deepEqual([r.margin.side, r.margin.distance], ['end', 20]);
  assert.deepEqual([r.layout.top, r.layout.bottom], [13, 12]);
  assert.equal(get('ru-uzkaya-lineyka').period, 8);
  assert.equal(get('ru-kletka-5').period, 5);
}

// ——— English-speaking countries ———
close(get('us-wide-ruled').period, 8.731, 0.001, 'wide ruled 11/32 in');
close(get('us-college-ruled').period, 7.144, 0.001, 'college ruled 9/32 in');
close(get('us-narrow-ruled').period, 6.35, 0.001, 'narrow ruled 1/4 in');
close(get('us-college-ruled').margin.distance, 31.75, 1e-9, 'margin 1¼ in');
for (const [id, ruling] of [['us-primary-5-8', 15.875], ['us-primary-1-2', 12.7]]) {
  const r = get(id);
  assert.deepEqual(ys(r), [0, ruling / 2, ruling], `${id}: top, dotted midline, baseline`);
  close(r.period, ruling * 1.5, 1e-9, `${id}: skip space of half the ruling`);
  assert.ok(r.lines.find((l) => l.role === 'midline').dash, `${id}: dotted midline`);
  assert.equal(r.lines.find((l) => l.role === 'baseline').colour, 'red', `${id}: red baseline`);
}
{
  const r = get('gb-handwriting-15');
  assert.equal(r.period, 15, 'red lines 15 mm apart');
  assert.equal(r.zones.xHeight, 4, '4 mm feint pair');
  close(r.zones.baseline - r.zones.xHeight, r.period - r.zones.baseline, 1e-9, 'the feint pair centred between the red lines');
  assert.equal(get('gb-wide-feint').period, 8);
  assert.equal(get('gb-narrow-feint').period, 6);
}

// ——— Geometry ———
{
  const r = get('fr-seyes-2');
  const g = R.rulingGeometry(r, { x: 0, y: 0, width: 100, height: 40 }, { margin: false });
  const majors = g.strokes.find((s) => s.role === 'major').segments.map((s) => s[1]);
  assert.deepEqual(majors, [0, 8, 16, 24, 32, 40], 'major lines every 8 mm, both frame edges included');
  const minors = g.strokes.find((s) => s.role === 'minor').segments.map((s) => s[1]);
  assert.equal(minors.length, 15, 'three thin lines in each of five bands');
  assert.ok(g.strokes.every((s, k, a) => k === 0 || ({ minor: 1, vertical: 2, major: 4, margin: 5 }[s.role] ?? 3) >= ({ minor: 1, vertical: 2, major: 4, margin: 5 }[a[k - 1].role] ?? 3)), 'main lines drawn over thin lines');
  // Margin: default on a vertical, moved, on the right, hidden.
  const m = (o) => R.rulingGeometry(r, { x: 0, y: 0, width: 200, height: 20 }, o).strokes.find((s) => s.role === 'margin')?.segments.map((s) => s[0]);
  assert.deepEqual(m({}), [32]);
  assert.deepEqual(m({ margin: { distance: 40 } }), [40]);
  assert.deepEqual(m({ margin: { side: 'right', distance: 24 } }), [176]);
  assert.equal(m({ margin: false }), undefined);
  // Dys options.
  const dys = R.rulingGeometry(r, { x: 0, y: 0, width: 50, height: 32 }, { dys: { alternate: true, thickBaseline: true } });
  assert.equal(dys.fills.find((f) => f.role === 'alternate').rects.length, 2, 'every other band tinted');
  assert.ok(dys.strokes.find((s) => s.role === 'baseline').weight >= 2 * r.lines[0].weight, 'a thicker baseline');
  // Zone rows.
  const rows = R.rulingRows(r, { x: 0, y: 0, width: 50, height: 40 });
  assert.deepEqual(rows.map((z) => [z.baseline, z.xHeight, z.ascender, z.descender]), [[8, 6, 2, 12], [16, 14, 10, 20], [24, 22, 18, 28], [32, 30, 26, 36]]);
  // Slant lines lean 65° and stay inside the frame.
  const k = R.rulingGeometry(get('ru-kosaya-lineyka'), { x: 0, y: 0, width: 120, height: 60 }).strokes.find((s) => s.role === 'slant');
  for (const [a, b, c, d] of k.segments) {
    assert.ok([a, c].every((x) => x >= -1e-6 && x <= 120 + 1e-6) && [b, d].every((y) => y >= -1e-6 && y <= 60 + 1e-6));
    if (Math.abs(d - b) > 1) close(Math.atan2(b - d, c - a) * 180 / Math.PI, 65, 1e-6, 'slant angle');
  }
  // RTL margin on the start side is on the right.
  assert.equal(R.resolveMargin({ ...r, direction: 'rtl' }, true).side, 'right');
  // Guides manifest.
  assert.deepEqual(R.rulingGuides(r, 4), { ruling: 'fr-seyes-2', pxPerMm: 4, pitch: 32, xHeight: 8, ascender: 24, descender: 16 });
  close(R.pxPerMmForXHeight(r, 20), 10, 1e-9, 'x-height 20 px: 10 px per mm');
}

// ——— SVG and Canvas: same geometry ———
{
  const r = get('de-lineatur-1');
  const box = { x: 0, y: 0, width: 300, height: 200 };
  const svg = R.rulingSvg(r, box, { pxPerMm: 4 });
  const calls = [];
  const ctx = new Proxy({ lineWidth: 0, strokeStyle: '', fillStyle: '', lineCap: '' }, { get: (t, p) => (p in t ? t[p] : (...a) => calls.push([p, ...a])) });
  R.drawRuling(ctx, r, box, { pxPerMm: 4 });
  assert.equal(calls.filter((c) => c[0] === 'moveTo').length, (svg.match(/M[\d.-]+ [\d.-]+L/g) ?? []).length, 'Canvas and SVG draw the same segments');
  assert.equal(R.rulingSvg(r, { x: 0, y: 0, width: 0, height: 10 }), '');
  assert.match(svg, /^<g class="ic-ruling" data-ruling="de-lineatur-1"/);
}

// ——— Snapshots, light and dark ———
const snapDir = new URL('./snapshots/rulings/', import.meta.url);
mkdirSync(snapDir, { recursive: true });
const update = process.env.UPDATE_SNAPSHOTS === '1';
for (const r of R.RULINGS) {
  for (const theme of ['light', 'dark']) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160" viewBox="0 0 320 160">${R.rulingSvg(r, { x: 0, y: 0, width: 320, height: 160 }, { pxPerMm: 4, theme, background: true })}</svg>\n`;
    const file = new URL(`${r.id}.${theme}.svg`, snapDir);
    if (update || !existsSync(file)) writeFileSync(file, svg);
    else assert.equal(svg, readFileSync(file, 'utf8'), `snapshot ${r.id} ${theme}: run with UPDATE_SNAPSHOTS=1 after a deliberate change`);
  }
}

// ——— Contrast: main lines stand out from thin lines in every palette and theme ———
for (const id of R.PALETTE_IDS) {
  for (const theme of ['light', 'dark']) {
    const p = R.palette(id, theme);
    const c = (role) => R.contrast(p.colours[role], p.background);
    assert.ok(c('major') >= 3, `${id} ${theme}: main lines at least 3:1 (${c('major').toFixed(2)})`);
    assert.ok(c('major') / c('minor') >= 1.8, `${id} ${theme}: main lines well above thin lines (${c('major').toFixed(2)} / ${c('minor').toFixed(2)})`);
    assert.ok(c('margin') >= 2.2, `${id} ${theme}: margin visible`);
    for (const role of ['minor', 'vertical', 'grid', 'slant']) assert.ok(c(role) >= 1.15, `${id} ${theme}: ${role} still visible`);
    for (const role of ['band', 'sky', 'grass', 'earth', 'alternate']) assert.ok(c(role) < (id === 'high-contrast' ? 1.9 : 1.6), `${id} ${theme}: ${role} tint stays a tint (${c(role).toFixed(2)})`);
  }
}

// ——— PDF ———
function parsePdf(bytes) {
  const text = Buffer.from(bytes).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.') && text.trimEnd().endsWith('%%EOF'), 'header and trailer');
  const startxref = Number(text.match(/startxref\n(\d+)\n%%EOF/)[1]);
  assert.equal(text.slice(startxref, startxref + 4), 'xref', 'startxref points at the xref table');
  const [, , count] = text.slice(startxref).match(/^xref\n(\d+) (\d+)\n/).map(Number);
  const entries = text.slice(startxref).split('\n').slice(2, 2 + count);
  entries.slice(1).forEach((e, k) => {
    const offset = Number(e.slice(0, 10));
    assert.equal(text.slice(offset, offset + `${k + 1} 0 obj`.length), `${k + 1} 0 obj`, `xref entry ${k + 1}`);
  });
  for (const m of text.matchAll(/<< \/Length (\d+) >>\nstream\n/g)) {
    const start = m.index + m[0].length;
    assert.equal(text.slice(start + Number(m[1]), start + Number(m[1]) + 10), '\nendstream', 'stream length');
  }
  const pages = [...text.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\][^]*?\/Contents (\d+) 0 R/g)].map((m) => {
    const id = m[3];
    const at = text.indexOf(`\n${id} 0 obj\n`) + 1;
    const content = text.slice(at, text.indexOf('endstream', at));
    return { width: Number(m[1]), height: Number(m[2]), content };
  });
  return { text, pages };
}
const PT = 72 / 25.4;
// Horizontal segments of a content stream, in mm from the top-left corner, by stroke colour.
function hLines(page) {
  const out = [];
  let colour = '';
  for (const line of page.content.split('\n')) {
    const rg = line.match(/([\d.]+ [\d.]+ [\d.]+) RG/);
    if (rg) colour = rg[1];
    for (const m of line.matchAll(/([\d.-]+) ([\d.-]+) m ([\d.-]+) ([\d.-]+) l/g)) {
      const [x1, y1, x2, y2] = m.slice(1).map(Number);
      if (Math.abs(y1 - y2) < 1e-6 && Math.abs(x1 - x2) > 1) out.push({ colour, y: page.height / PT - y1 / PT, x1: x1 / PT, x2: x2 / PT });
    }
  }
  return out;
}
{
  const r = get('fr-seyes-2');
  const options = { page: 'A4', pages: 3, mirror: true, footer: 'Seyes 2 mm - inkcommons.github.io/papers/', scaleBar: true };
  const { text, pages } = parsePdf(R.rulingPdf(r, options));
  assert.match(text, /\/ViewerPreferences << \/PrintScaling \/None >>/);
  assert.equal(pages.length, 3);
  for (const p of pages) { close(p.width / PT, 210, 0.01, 'A4 width'); close(p.height / PT, 297, 0.01, 'A4 height'); }
  // Every horizontal line where the geometry puts it, within 0.01 mm.
  const plan = R.pdfPagePlan(r, options, 0);
  const expected = R.rulingGeometry(r, plan.sections[0].frame, { origin: { y: plan.sections[0].frame.y }, edges: { left: 0, right: 210 } })
    .strokes.filter((s) => s.role === 'major' || s.role === 'minor').flatMap((s) => s.segments.map((g) => g[1])).sort((a, b) => a - b);
  const got = hLines(pages[0]).filter((l) => l.x2 - l.x1 > 150).map((l) => l.y).sort((a, b) => a - b);
  assert.equal(got.length, expected.length, 'as many lines as the geometry');
  got.forEach((y, k) => close(y, expected[k], 0.01, 'line position'));
  close(got[0], r.layout.top, 0.01, 'first line under the header band');
  const steps = got.slice(1).map((y, k) => y - got[k]);
  assert.ok(steps.every((d) => Math.abs(d - 2) < 0.01), '2 mm between lines everywhere on the page');
  // Margin mirrored on the verso.
  const marginX = (p) => Number(p.content.match(/0\.871 0\.435 0\.482 RG\n([\d.]+) /)[1]) / PT;
  close(marginX(pages[0]), 32, 0.01, 'margin 32 mm from the left on the recto');
  close(marginX(pages[1]), 210 - 32, 0.01, 'and from the right on the verso');
  // A 10 cm scale bar.
  const bar = pages[0].content.match(/0\.502 0\.502 0\.502 RG ([\d.]+) [\d.]+ m ([\d.]+) [\d.]+ l/);
  close((Number(bar[2]) - Number(bar[1])) / PT, 100, 0.01, '10 cm scale bar');
  assert.match(pages[0].content, /\(Seyes 2 mm - inkcommons\.github\.io\/papers\/\) Tj/);
  // Page sizes and orientation.
  for (const [page, w, h] of [['A5', 148, 210], ['Letter', 215.9, 279.4], ['Legal', 215.9, 355.6]]) {
    for (const orientation of ['portrait', 'landscape']) {
      const p = parsePdf(R.rulingPdf(get('us-college-ruled'), { page, orientation })).pages[0];
      const [ew, eh] = orientation === 'portrait' ? [w, h] : [h, w];
      close(p.width / PT, ew, 0.01, `${page} ${orientation} width`); close(p.height / PT, eh, 0.01, `${page} ${orientation} height`);
    }
  }
  // Monochrome: no saturated colour.
  const mono = parsePdf(R.rulingPdf(r, { palette: 'mono' })).pages[0].content;
  for (const m of mono.matchAll(/([\d.]+) ([\d.]+) ([\d.]+) RG/g)) assert.ok(m[1] === m[2] && m[2] === m[3], 'grey strokes only');
  // Mixed page: a model section, then practice lines.
  const mixed = R.pdfPagePlan(r, { sections: [{ ruling: get('fr-seyes-3'), height: 48 }, { ruling: r }] });
  assert.deepEqual(mixed.sections.map((s) => [s.ruling.id, Math.round(s.frame.y * 100) / 100]), [['fr-seyes-3', 24], ['fr-seyes-2', 72]]);
  parsePdf(R.rulingPdf(r, { sections: [{ ruling: get('fr-seyes-3'), height: 48 }, { ruling: r }] }));
  // Text outside Latin-1 cannot break the file.
  parsePdf(R.rulingPdf(r, { footer: 'косая (линейка) \\ 田字格', title: 'x) /Evil' }));
  assert.match(Buffer.from(R.rulingPdf(r, { footer: 'Primary ⅝ in ½' })).toString('latin1'), /\(Primary 5\/8 in \\275\) Tj/, 'fractions in the footer');
  // Every ruling makes a valid one-page PDF.
  for (const x of R.RULINGS) assert.equal(parsePdf(R.rulingPdf(x, { footer: x.names.en })).pages.length, 1);
}

// ——— Phase 2: calligraphy, copybooks, pre-writing ———
{
  // Copperplate: 3 : 2 : 3 around the body, 55° slant guides one x-height apart.
  for (const x of [4, 5, 7]) {
    const r = get(`cal-copperplate-${x}`);
    const z = r.zones;
    close((z.ascender - z.xHeight) / z.xHeight, 1.5, 1e-9, 'copperplate ascender space 3 : 2');
    close(z.descender / z.xHeight, 1.5, 1e-9, 'copperplate descender space 3 : 2');
    assert.deepEqual([r.slant[0].angle, r.slant[0].spacing], [55, x]);
    assert.equal(R.copperplate(x).id, r.id, 'the factory builds the catalogue entry');
  }
  // The 19th-century ornamental slanted hand: 1, 3 and 2 spaces at 52°.
  const sp = get('cal-ornamental-slanted-4');
  assert.deepEqual([sp.zones.unit.xHeight, sp.zones.unit.ascender, sp.zones.unit.descender], [1, 3, 2]);
  assert.equal(sp.slant[0].angle, 52);
  assert.equal(get('cal-italic-3').slant[0].angle, 82, 'italic: 8° from upright');
  // Broad-pen hands in nib widths.
  for (const [id, nib, nibs] of [['cal-italic-3', 3, [5, 10, 5]], ['cal-gothic-3.8', 3.8, [5, 7, 2]], ['cal-foundational-3', 3, [4, 7, 3]]]) {
    const z = get(id).zones;
    assert.equal(z.unit.mm, nib);
    assert.deepEqual([z.unit.xHeight, z.unit.ascender, z.unit.descender], nibs, `${id}: nib widths`);
    close(z.xHeight, nibs[0] * nib, 1e-9, `${id}: x-height in mm`);
  }
  assert.equal(R.italic(2.5).zones.xHeight, 12.5, 'any nib width');
  // The slant is adjustable at render time.
  const k = R.rulingGeometry(get('cal-copperplate-5'), { x: 0, y: 0, width: 80, height: 40 }, { slant: 60 }).strokes.find((s) => s.role === 'slant');
  const [a, b, c, d] = k.segments.find(([a, b, c, d]) => Math.abs(d - b) > 5);
  close(Math.atan2(b - d, c - a) * 180 / Math.PI, 60, 1e-6, 'slant set to 60°');
  assert.equal(R.rulingGeometry(get('cal-copperplate-5'), { x: 0, y: 0, width: 80, height: 40 }, { slant: false }).strokes.some((s) => s.role === 'slant'), false);
}
// Copybooks: model lines set apart by a rule at the top of each page.
for (const r of R.RULINGS.filter((x) => x.layout.model)) {
  const plan = R.pdfPagePlan(r, { page: 'A4' });
  assert.equal(plan.sections.length, 2, `${r.id}: model and practice sections`);
  close(plan.sections[0].frame.height, r.layout.model.rows * r.period, 1e-9, `${r.id}: model rows`);
  assert.deepEqual(plan.separators, [plan.sections[1].frame.y]);
  const { pages } = parsePdf(R.rulingPdf(r));
  assert.ok(hLines(pages[0]).some((l) => Math.abs(l.y - plan.separators[0]) < 0.01 && l.x2 - l.x1 > 200), `${r.id}: the separating rule`);
}
// A tracing model: a 1-bit picture on each writing line, its baseline on the ruling's.
{
  const r = get('fr-seyes-3');
  const width = 16, height = 4;
  const bits = new Uint8Array(Math.ceil(width / 8) * height).fill(0xff);
  const trace = { width, height, bits, widthMm: 40, heightMm: 15, baseline: 9, rows: 3 };
  const pdf = R.rulingPdf(r, { trace });
  const { text, pages } = parsePdf(pdf);
  assert.match(text, /\/Subtype \/Image \/Width 16 \/Height 4 \/ImageMask true/);
  const placed = [...pages[0].content.matchAll(/q ([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm \/Trace Do Q/g)];
  assert.equal(placed.length, 3, 'on the first three lines');
  const rows = R.rulingRows(r, R.pdfPagePlan(r).sections[0].frame, { y: r.layout.top });
  placed.forEach((m, i) => {
    close(Number(m[1]) / PT, 40, 0.01, 'trace width'); close(Number(m[2]) / PT, 15, 0.01, 'trace height');
    const top = 297 - Number(m[4]) / PT - 15;
    close(top + 9, rows[i].baseline, 0.01, 'trace baseline on the ruling baseline');
  });
  // An invalid picture is ignored, never a broken file.
  const bad = parsePdf(R.rulingPdf(r, { trace: { ...trace, bits: new Uint8Array(3) } }));
  assert.doesNotMatch(bad.text, /ImageMask/);
}

// ——— Phase 3: CJK grids, Devanagari, Arabic ———
{
  const cellsOf = (g) => {
    const borders = g.strokes.filter((s) => s.role === 'cell').flatMap((s) => s.segments);
    const xs = [...new Set(borders.filter(([a, b, c, d]) => a === c).map(([a]) => Math.round(a * 1000) / 1000))].sort((a, b) => a - b);
    const ys = [...new Set(borders.filter(([a, b, c, d]) => b === d).map(([, b]) => Math.round(b * 1000) / 1000))].sort((a, b) => a - b);
    return { borders, xs, ys, guides: g.strokes.filter((s) => s.role === 'cell-guide').flatMap((s) => s.segments) };
  };
  // 田字格: 14 mm cells (GB 40070-2021 minimum), whole cells centred across the frame, a cross in each.
  const t = get('cn-tianzige-14');
  assert.ok(t.cells.width >= 14 && t.cells.height >= 14, 'at least 14 × 14 mm');
  const frame = { x: 12, y: 15, width: 186, height: 270 };
  const c = cellsOf(R.rulingGeometry(t, frame));
  assert.equal(c.xs.length, 14, '13 whole cells across 186 mm: 14 vertical borders');
  c.xs.slice(1).forEach((x, k) => close(x - c.xs[k], 14, 1e-6, 'cell width'));
  close(c.xs[0] - frame.x, frame.x + frame.width - c.xs[c.xs.length - 1], 1e-6, 'centred');
  assert.ok(c.borders.every(([a, b, cc, d]) => Math.min(b, d) >= frame.y - 1e-6 && Math.max(b, d) <= frame.y + frame.height + 1e-6), 'whole cells only');
  close(c.guides.filter(([a, b, cc, d]) => b === d).length / 13, Math.floor(270 / 18) + (270 % 18 >= 14 ? 1 : 0), 1e-9, 'one horizontal guide per cell');
  // 米字格 adds diagonals, 九宫格 two thirds, 回宫格 an inner square.
  const box = { x: 0, y: 0, width: 32, height: 32 };
  const guides = (id) => cellsOf(R.rulingGeometry(get(id), box)).guides;
  assert.equal(guides('cn-mizige').length, 4 * 4, 'cross and two diagonals per cell');
  assert.ok(guides('cn-mizige').some(([a, b, c, d]) => Math.abs(Math.abs(d - b) - 16) < 1e-6 && Math.abs(Math.abs(c - a) - 16) < 1e-6), 'a full diagonal');
  assert.equal(guides('cn-jiugongge').length, 4 * 4, '3 × 3 split per cell');
  assert.ok(guides('cn-jiugongge').some(([a, b, c, d]) => b === d && Math.abs(b - 16 / 3) < 1e-6), 'one third');
  const inner = guides('cn-huigongge').filter(([a, b, c, d]) => b === d && Math.abs(c - a - 16 * 0.6) < 1e-6);
  assert.equal(inner.length, 4 * 2, 'inner square, 0.6 of the cell');
  // Pinyin: four lines, three equal zones, the baseline the third line.
  const p = get('cn-pinyin-4');
  assert.deepEqual(ys(p), [0, 4, 8, 12]);
  assert.equal(p.lines.find((l) => l.role === 'baseline').y, p.zones.baseline);
  const pt = get('cn-pinyin-tianzige');
  assert.ok(pt.cells.y > Math.max(...ys(pt)), 'pinyin row above the cells');
  // 原稿用紙: 20 × 20 cells of 8 mm with a 4 mm ruby band on each column's right, centred on A4 landscape.
  const g = get('jp-genkoyoshi-20x20');
  assert.equal(g.writing, 'vertical');
  assert.equal(g.layout.orientation, 'landscape');
  const plan = R.pdfPagePlan(g, { orientation: 'landscape' });
  const gg = cellsOf(R.rulingGeometry(g, plan.sections[0].frame, { origin: { y: plan.sections[0].frame.y }, edges: { left: 0, right: plan.width } }));
  assert.equal(gg.xs.length, 41, '20 cells and 20 ruby bands: 41 vertical lines');
  assert.equal(gg.ys.length, 21, '20 contiguous rows');
  close(gg.xs[1] - gg.xs[0], 8, 1e-6, 'cell'); close(gg.xs[2] - gg.xs[1], 4, 1e-6, 'ruby band');
  close(gg.xs[0], 297 - gg.xs[40], 1e-6, 'centred across'); close(gg.ys[20] - gg.ys[0], 160, 1e-6, '20 rows of 8 mm');
  const fr = plan.sections[0].frame;
  close(gg.ys[0] - fr.y, fr.y + fr.height - gg.ys[20], 1e-6, 'centred down');
  // The same grid in a PDF, within 0.01 mm.
  const gp = parsePdf(R.rulingPdf(g, { orientation: 'landscape' })).pages[0];
  const pdfRows = [...new Set(hLines(gp).filter((l) => l.x2 - l.x1 > 7.9).map((l) => Math.round(l.y * 100) / 100))].sort((a, b) => a - b);
  pdfRows.forEach((y, k) => close(y, gg.ys[k], 0.01, 'manuscript row in the PDF'));
  // 원고지: 20 × 20, a band between rows.
  const w = cellsOf(R.rulingGeometry(get('kr-wongoji-20x20'), R.pdfPagePlan(get('kr-wongoji-20x20')).sections[0].frame));
  assert.equal(w.xs.length, 21); assert.equal(w.ys.length, 40, 'top and bottom of 20 separated rows');
  // Hosts record the cell size.
  assert.deepEqual(R.rulingGuides(t, 2).cell, [28, 28]);
  close(R.pxPerMmForXHeight(t, 56), 4, 1e-9, 'pad size maps to the cell height');
  // Devanagari: the headline is the strongest line, letters hang between it and the baseline.
  const d = get('in-devanagari-four-line');
  const head = d.lines.find((l) => l.role === 'header');
  assert.ok(head.weight > Math.max(...d.lines.filter((l) => l !== head).map((l) => l.weight)), 'headline thickest');
  close(d.zones.baseline - head.y, d.zones.xHeight, 1e-9, 'body from the headline to the baseline');
  // Arabic: right to left, margin on the right, the tracing model ends at the margin.
  for (const id of ['ar-school-four-line', 'ar-naskh-dots', 'ar-ruqah-dots']) {
    const a = get(id);
    assert.equal(a.direction, 'rtl');
    assert.equal(R.resolveMargin(a).side, 'right', `${id}: margin on the right`);
  }
  const n = get('ar-naskh-dots');
  assert.deepEqual([n.zones.unit.ascender, n.zones.unit.xHeight, n.zones.unit.descender], [5, 2, 3], 'naskh in dots');
  close(n.zones.ascender, 5 * n.zones.unit.mm, 1e-9, 'alif of five dots');
  assert.equal(n.lines.filter((l) => l.role === 'minor').length, 5, 'a dotted guide at each remaining dot');
  const bits = new Uint8Array(2 * 4).fill(0xff);
  const placed = [...parsePdf(R.rulingPdf(get('ar-school-four-line'), { trace: { width: 16, height: 4, bits, widthMm: 40, heightMm: 15, baseline: 9, rows: 2, inset: 4 } }))
    .pages[0].content.matchAll(/q ([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm \/Trace Do Q/g)];
  assert.equal(placed.length, 2);
  for (const m of placed) close(Number(m[3]) / PT + 40, 210 - 20 - 4, 0.01, 'model ends 4 mm before the right margin');
  // CJK grids have no zones: no tracing model is placed.
  assert.doesNotMatch(parsePdf(R.rulingPdf(t, { trace: { width: 16, height: 4, bits, widthMm: 40, heightMm: 15, baseline: 9 } })).pages[0].content, /\/Trace Do/);
  assert.deepEqual(R.RULINGS.filter((r) => r.phase === 3).map((r) => r.region).filter((v, i, a) => a.indexOf(v) === i), ['CN', 'JP', 'KR', 'IN', 'AR']);
}

// ——— Trademarks: hashed denylist over descriptors, generated PDFs and docs ———
const deny = JSON.parse(readFileSync(new URL('./fixtures/trademark-denylist.json', import.meta.url), 'utf8'));
const hashes = new Set(deny.hashes);
const words = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function trademarkHits(text) {
  const w = words(text.replace(/https?:\/\/\S+/g, ' '));
  const hits = [];
  for (let n = 1; n <= deny.ngrams; n++) for (let k = 0; k + n <= w.length; k++) {
    const g = w.slice(k, k + n).join(' ');
    if (hashes.has(createHash('sha256').update(g).digest('hex'))) hits.push(`${k}:${n}`);
  }
  return hits;
}
assert.equal(deny.hashes.length >= 40, true, 'the denylist is loaded');
assert.deepEqual(trademarkHits('A Denylist-Canary here'), ['1:2'], 'the check finds a listed name (the test canary)');
const strip = (r) => JSON.stringify(r, (k, v) => (k === 'url' ? undefined : v));
for (const r of R.RULINGS) {
  assert.deepEqual(trademarkHits(strip(r)), [], `${r.id}: no brand or trademarked name in the descriptor`);
  assert.deepEqual(trademarkHits(Buffer.from(R.rulingPdf(r, { footer: `${r.names.en} - inkcommons.github.io/papers/` })).toString('latin1')), [], `${r.id}: none in its PDF`);
}
// docs/trademarks.md is the review record: it may name a reviewed term (never the maker or method names, which are not written anywhere).
for (const doc of ['../docs/rulings.md']) {
  const file = new URL(doc, import.meta.url);
  if (existsSync(file)) assert.deepEqual(trademarkHits(readFileSync(file, 'utf8')), [], `${doc}: no brand or trademarked name`);
}

// ——— The catalogue docs are generated from the descriptors ———
{
  const { catalogueMarkdown } = await import('../scripts/rulings-docs.mjs');
  const file = new URL('../docs/rulings.md', import.meta.url);
  assert.equal(readFileSync(file, 'utf8'), catalogueMarkdown(R), 'docs/rulings.md is up to date: run node scripts/rulings-docs.mjs');
}

console.log(`rulings: ${R.RULINGS.length} rulings checked`);

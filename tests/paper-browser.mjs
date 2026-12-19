// Paper backgrounds: markup, validation, presentation only (never in the picture, digest or ink), and the editor menu.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const entry = `
import { editDrawing, emptyDrawing, toInkml, toSvg, fromSvg, pictureSvg, drawingStatus, drawingSvg, paperSvg, normalizePaper, samePaper, standardPaper, standardPapers, paperSpacingMm } from './dist/editor-host.js';
import * as main from './dist/index.js';
window.core = { editDrawing, emptyDrawing, toInkml, toSvg, fromSvg, pictureSvg, drawingStatus, drawingSvg, paperSvg, normalizePaper, samePaper, standardPaper, standardPapers, paperSpacingMm, main };
`;
const bundle = await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', write: false });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setContent('<div id="editor"></div>');
  await page.addStyleTag({ content: await readFile('dist/styles.css', 'utf8') });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });

  // Pure helpers.
  const pure = await page.evaluate(async () => {
    const { paperSvg, normalizePaper, samePaper, standardPaper, standardPapers, paperSpacingMm, toSvg, fromSvg, pictureSvg, drawingStatus, drawingSvg, emptyDrawing, main } = window.core;
    const box = { x: -50, y: 0, width: 400, height: 300 };
    const seyes = standardPaper('seyes', { margin: true });
    const drawing = emptyDrawing(400, 300);
    drawing.shapes.push({ id: 'a', kind: 'free', points: [[10, 10], [40, 40]], stroke: '#000000', width: 2 });
    const plain = toSvg(drawing);
    drawing.paper = seyes;
    const papered = toSvg(drawing);
    return {
      kinds: standardPapers().map(p => p.kind),
      seyes,
      seyesMm: paperSpacingMm(seyes),
      ruledMm: paperSpacingMm(standardPaper('ruled')),
      squaresMm: paperSpacingMm(standardPaper('squares')),
      blank: paperSvg({ kind: 'blank' }, box),
      invalid: paperSvg({ kind: 'lined' }, box),
      squares: paperSvg(standardPaper('squares'), box, { id: 'p1' }),
      ruled: paperSvg(standardPaper('ruled', { margin: true }), box),
      seyesSvg: paperSvg(seyes, box, { id: 'p2' }),
      seyesDark: paperSvg(seyes, box, { id: 'p3', theme: 'dark' }),
      oneSquare: standardPaper('seyes', { margin: true, marginSteps: 1 }),
      noMargin: standardPaper('seyes', { margin: true, marginSteps: 0 }),
      dots: paperSvg(standardPaper('dots'), box),
      badId: paperSvg(standardPaper('dots'), box, { id: '"><script>' }),
      outsideMargin: paperSvg({ kind: 'ruled', spacing: 30, margin: 9000 }, box),
      normalized: [
        normalizePaper({ kind: 'squares', spacing: 0.1, margin: 'x', extra: 1 }),
        normalizePaper({ kind: 'ruled', spacing: 30, margin: 20 }),
        normalizePaper({ kind: 'blank', spacing: 30 }),
        normalizePaper(null), normalizePaper([]), normalizePaper({ kind: 'toString' }),
      ],
      same: [samePaper(seyes, { ...seyes }), samePaper(seyes, standardPaper('seyes')), samePaper(undefined, null)],
      mainExports: typeof main.paperSvg === 'function' && typeof main.standardPaper === 'function',
      pictureWithoutPaper: pictureSvg(drawing) === pictureSvg({ ...drawing, paper: undefined }),
      pictureHasNoRuling: !pictureSvg(drawing).includes('ic-paper'),
      previewHasNoRuling: !(await drawingSvg(papered)).includes('ic-paper'),
      kept: fromSvg(papered).paper,
      roundTrip: toSvg(fromSvg(papered)) === papered,
      oldReadable: fromSvg(plain).paper === undefined && toSvg(fromSvg(plain)) === plain,
      status: await drawingStatus(papered),
      sameDigest: papered.match(/<metadata id="pwo-digest">([^<]*)</)?.[1] === plain.match(/<metadata id="pwo-digest">([^<]*)</)?.[1],
    };
  });
  assert.deepEqual(pure.kinds, ['blank', 'squares', 'ruled', 'seyes', 'dots']);
  assert.equal(pure.seyesMm, 8); assert.equal(pure.ruledMm, 8); assert.equal(pure.squaresMm, 5);
  assert.equal(pure.seyes.margin, Math.round(4 * pure.seyes.spacing * 1000) / 1000, 'Seyès margin four main squares from the origin');
  assert.equal(pure.blank, ''); assert.equal(pure.invalid, '');
  assert.match(pure.squares, /<pattern id="p1"[^>]*patternUnits="userSpaceOnUse"/);
  assert.match(pure.squares, /stroke="#c8d0da" stroke-width="0.5"/, 'squares keep the original grid look');
  assert.match(pure.squares, /<rect x="-50" y="0" width="400" height="300" fill="url\(#p1\)"\/>/);
  assert.match(pure.ruled, /class="ic-paper-margin"/);
  assert.match(pure.seyesSvg, /class="ic-paper-line"[^>]*/); assert.match(pure.seyesSvg, /class="ic-paper-major"/);
  assert.equal((pure.seyesSvg.match(/<path class="ic-paper-line" d="([^"]*)"/)[1].match(/M/g) || []).length, 3, 'three thin lines in each Seyès square');
  assert.match(pure.dots, /<circle class="ic-paper-dot"/);
  // Seyès hierarchy: main lines 1.5 times the thin lines and in a stronger
  // colour; verticals as thin as the thin lines; in light and dark.
  const stroke = (svg, cls) => svg.match(new RegExp(`<path class="${cls}" d="[^"]*" fill="none" stroke="([^"]*)" stroke-width="([^"]*)"`)).slice(1);
  for (const [svg, colours] of [[pure.seyesSvg, { minor: '#ccd6ee', vertical: '#b4bde6', major: '#6a70c8' }], [pure.seyesDark, { minor: '#323c52', vertical: '#3f4a6c', major: '#9aa3f5' }]]) {
    const [minor, minorWidth] = stroke(svg, 'ic-paper-line');
    const [vertical, verticalWidth] = stroke(svg, 'ic-paper-vertical');
    const [major, majorWidth] = stroke(svg, 'ic-paper-major');
    assert.deepEqual({ minor, vertical, major }, colours);
    assert.equal(Number(majorWidth), 1.5 * Number(minorWidth), 'main lines are 1.5 times the thin lines');
    assert.equal(verticalWidth, minorWidth, 'verticals are as thin as the thin lines');
    assert.equal(stroke(svg, 'ic-paper-major')[0] !== minor, true);
  }
  assert.match(pure.seyesDark, /class="ic-paper-margin"[^>]*stroke="#ff7f93"/);
  assert.equal(pure.oneSquare.margin, pure.oneSquare.spacing, 'a margin one main square from the origin');
  assert.equal(pure.noMargin.margin, undefined, 'marginSteps 0: no margin');
  assert.match(pure.badId, /id="ic-paper"/); assert.doesNotMatch(pure.badId, /script/);
  assert.doesNotMatch(pure.outsideMargin, /ic-paper-margin/);
  assert.deepEqual(pure.normalized[0], { kind: 'squares', spacing: Math.round(5 * 96 / 25.4 * 1000) / 1000 });
  assert.deepEqual(pure.normalized[1], { kind: 'ruled', spacing: 30, margin: 20 });
  assert.deepEqual(pure.normalized[2], { kind: 'blank' });
  assert.deepEqual(pure.normalized.slice(3), [undefined, undefined, undefined]);
  assert.deepEqual(pure.same, [true, false, true]);
  assert.ok(pure.mainExports, 'the main entry exports the paper helpers');
  assert.ok(pure.pictureWithoutPaper && pure.pictureHasNoRuling && pure.previewHasNoRuling, 'the paper is never part of the picture');
  assert.deepEqual(pure.kept, pure.seyes, 'an SVG drawing keeps its paper in its editable metadata');
  assert.ok(pure.roundTrip && pure.oldReadable);
  assert.equal(pure.status, 'drawing'); assert.ok(pure.sameDigest, 'the paper does not change the digest of what a drawing shows');

  const dialog = page.locator('dialog.draw-dialog');
  const ruling = page.locator('dialog.draw-dialog g.draw-paper');
  const open = (source, options) => page.evaluate(([source, options]) => {
    const { editDrawing, emptyDrawing, toInkml, toSvg, standardPaper } = window.core;
    window.changes = [];
    const text = source === 'ink' ? toInkml(emptyDrawing(1200, 800)) : source === 'svg' ? toSvg({ ...emptyDrawing(600, 400), paper: standardPaper('dots') }) : null;
    const paper = options.paper ? standardPaper(options.paper, { margin: true }) : undefined;
    window.source = text;
    window.result = editDrawing(document.getElementById('editor'), text, { tool: 'free', sketch: true, full: true, ink: 'full', expandable: true, minWidth: 1200, minHeight: 800, ...options, ...(paper ? { paper } : {}), onPaperChange: p => window.changes.push(p) });
  }, [source, options]);

  // A host paper, changed from the sketch bar, reported once when kept; InkML stays ink only.
  await open('ink', { paper: 'seyes', gridSpacing: 18.898 });
  await dialog.waitFor();
  assert.equal(await ruling.getAttribute('data-paper'), 'seyes');
  assert.equal(await ruling.locator('.ic-paper-margin').count(), 1);
  assert.equal(await dialog.locator('select.draw-paper-menu[aria-label="Paper"]').count(), 2, 'a paper menu in the sketch bar and in the folded toolbar');
  const sketchMenu = dialog.locator('.draw-sketch select.draw-paper-menu');
  assert.ok(await sketchMenu.isVisible());
  const labels = await sketchMenu.locator('option').allTextContents();
  assert.deepEqual(labels, ['Blank', 'Squares 5 mm', 'Ruled lines 8 mm, margin', 'Seyès 8 mm, margin', 'Dot grid 5 mm']);
  await sketchMenu.selectOption({ label: 'Ruled lines 8 mm, margin' });
  assert.equal(await ruling.getAttribute('data-paper'), 'ruled');
  await page.locator('svg.draw-stage').focus();
  await page.keyboard.press('g');
  assert.equal(await ruling.getAttribute('data-paper'), 'blank', 'the grid key hides the paper');
  assert.equal(await ruling.locator('*').count(), 0);
  await page.keyboard.press('g');
  assert.equal(await ruling.getAttribute('data-paper'), 'ruled', 'and brings it back');
  assert.equal(await page.evaluate(() => window.changes.length), 0, 'reported only when the drawing is kept');
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  const kept = await page.evaluate(async () => ({ text: await window.result, source: window.source, changes: window.changes }));
  assert.equal(kept.text, kept.source, 'the InkML is unchanged: the paper is not written into the ink');
  assert.equal(kept.changes.length, 1); assert.equal(kept.changes[0].kind, 'ruled');

  // Cancelled: nothing reported.
  await open('ink', { paper: 'seyes' });
  await dialog.waitFor();
  await sketchMenu.selectOption({ index: 0 });
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(await page.evaluate(async () => { await window.result; return window.changes.length; }), 0);

  // An SVG drawing shows its own paper over the host's, and keeps a new one in its metadata.
  await open('svg', { paper: 'seyes' });
  await dialog.waitFor();
  assert.equal(await ruling.getAttribute('data-paper'), 'dots');
  await dialog.getByRole('button', { name: /more tools/i }).click();
  const toolbarMenu = dialog.locator('.draw-toolbar select.draw-paper-menu');
  await toolbarMenu.selectOption({ label: 'Squares 5 mm' });
  assert.equal(await sketchMenu.inputValue(), await toolbarMenu.inputValue(), 'both menus show the same paper');
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  const svg = await page.evaluate(async () => { const text = await window.result; return { paper: window.core.fromSvg(text).paper, ruled: text.includes('ic-paper') }; });
  assert.equal(svg.paper.kind, 'squares'); assert.equal(svg.ruled, false, 'the saved SVG does not draw the paper');

  // Legacy hosts: the grid switch picks squares or blank paper.
  await open('ink', { gridVisible: true, gridSpacing: 12 });
  await dialog.waitFor();
  assert.equal(await ruling.getAttribute('data-paper'), 'squares');
  assert.match(await ruling.innerHTML(), /width="12" height="12"/);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); await page.evaluate(() => window.result);
  await open('ink', { gridVisible: false });
  await dialog.waitFor();
  assert.equal(await ruling.getAttribute('data-paper'), 'blank');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); await page.evaluate(() => window.result);

  assert.deepEqual(errors, []);
  console.log('Paper backgrounds: markup, presentation only, editor menu and host callback: OK');
} finally { await browser.close(); }

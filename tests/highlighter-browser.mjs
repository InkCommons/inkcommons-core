// MARK-002: highlighter strokes are composited below the ink, while drawn and once saved,
// in the editor and in every picture of a saved drawing (SVG, InkML, preview).
// SHOTS=<dir> also writes stills of the stroke being drawn and of the result.
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const bundled = await build({
  stdin: {
    contents: `import { editDrawing } from './src/editor/draw/editor';
      import * as svg from './src/editor/draw/svg';
      import * as ink from './src/editor/draw/inkml';
      import * as api from './src/editor/draw/embed-api';
      window.openDrawing = editDrawing; window.svgApi = svg; window.inkApi = ink; window.embedApi = api;`,
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, write: false, format: 'iife', loader: { '.b64': 'text', '.css': 'text' },
});

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 760 } });
  await page.setContent('<!doctype html><body></body>');
  await page.addStyleTag({ path: 'dist/styles.css' });
  await page.addScriptTag({ content: bundled.outputFiles[0].text });

  // --- the composite order, the files and the previews -------------------------
  const model = await page.evaluate(async () => {
    const { compositeOrder, toSvg, pictureSvg, isWriterSvg, fromSvg } = window.svgApi;
    const { toInkml, fromInkml } = window.inkApi;
    const { drawingContent, drawingSvg } = window.embedApi;
    const ink = (id, y) => ({ id, kind: 'free', points: [[20, y], [200, y]], stroke: '#000000', width: 4 });
    const mark = (id, y) => ({ id, kind: 'free', points: [[20, y], [200, y]], stroke: '#ffeb3b', width: 16, opacity: 0.4, highlight: true });
    const ids = (shapes) => compositeOrder(shapes).map((s) => s.id).join(' ');
    const picture = { id: 'p', kind: 'image', x: 0, y: 0, w: 50, h: 50, href: 'data:image/png;base64,iVBORw0KGgo=' };
    const filled = { id: 'f', kind: 'rect', x: 0, y: 0, w: 50, h: 50, stroke: '#000', fill: '#ffffff' };
    const outline = { id: 'o', kind: 'rect', x: 0, y: 0, w: 50, h: 50, stroke: '#000', fill: 'none' };
    const drawing = { width: 240, height: 120, grid: 0, shapes: [ink('a', 40), mark('h1', 40), ink('b', 80), mark('h2', 80)] };
    const legacy = toSvg(drawing, { legacy: true });
    const current = toSvg(drawing);
    const bodyIds = (text) => [...text.matchAll(/<path data-id="([^"]+)"/g)].map((m) => m[1]).join(' ');
    const inkml = toInkml(drawing);
    const plain = toInkml({ width: 240, height: 120, grid: 0, shapes: [ink('a', 40)] });
    return {
      orders: [
        ids([ink('a', 1), mark('h', 1)]),
        ids([mark('h1', 1), ink('a', 1), mark('h2', 1), ink('b', 1)]),
        ids([ink('a', 1), picture, mark('h', 1)]),
        ids([ink('a', 1), filled, ink('b', 1), mark('h', 1)]),
        ids([ink('a', 1), outline, mark('h', 1)]),
        ids([ink('a', 1), ink('b', 1)]),
      ],
      storedUnchanged: drawing.shapes.map((s) => s.id).join(' '),
      current: bodyIds(current), legacy: bodyIds(legacy), picture: bodyIds(pictureSvg(drawing)),
      writer: [isWriterSvg(current), isWriterSvg(legacy), isWriterSvg(legacy.replace('stroke-width="4"', 'stroke-width="5"')), isWriterSvg('<svg xmlns="http://www.w3.org/2000/svg"/>'), isWriterSvg('not svg')],
      plainWriter: isWriterSvg(toSvg({ width: 240, height: 120, grid: 0, shapes: [ink('a', 40), ink('b', 80)] })),
      content: [drawingContent(legacy), drawingContent(current)],
      previewLegacy: bodyIds(await drawingSvg(legacy)),
      previewInk: bodyIds(await drawingSvg(inkml)),
      inkHasFlag: (inkml.match(/name="highlighter" value="true"/g) ?? []).length,
      inkRoundTrip: toInkml(fromInkml(inkml)) === inkml,
      inkFlags: fromInkml(inkml).shapes.map((s) => !!s.highlight).join(' '),
      plainHasFlag: plain.includes('highlighter'),
      legacyHasFlag: legacy.includes('name="highlighter"'), currentHasFlag: current.includes('name="highlighter"'),
      reopened: fromSvg(current).shapes.map((s) => s.id).join(' '),
    };
  });
  assert.deepEqual(model.orders, ['h a', 'h1 h2 a b', 'a p h', 'a f h b', 'h a o', 'a b']);
  assert.equal(model.storedUnchanged, 'a h1 b h2', 'the stored order is left as it is');
  assert.equal(model.current, 'h1 h2 a b', 'a saved SVG draws the highlighters first');
  assert.equal(model.picture, 'h1 h2 a b');
  assert.equal(model.legacy, 'a h1 b h2');
  assert.deepEqual(model.writer, [true, true, false, false, false], 'older files written in stored order stay editable; changed ones do not');
  assert.equal(model.plainWriter, true);
  assert.deepEqual(model.content, ['present', 'present']);
  assert.equal(model.previewLegacy, 'h1 h2 a b', 'an older file is previewed with its highlighters below the ink');
  assert.equal(model.previewInk, 's2 s4 s1 s3', 'InkML ink is previewed with its highlighters below the ink');
  assert.equal(model.inkHasFlag, 1, 'one highlighter brush');
  assert.equal(model.inkRoundTrip, true);
  assert.equal(model.inkFlags, 'false true false true');
  assert.equal(model.plainHasFlag, false, 'ink without highlighter is written as before');
  assert.equal(model.legacyHasFlag, false, 'an older SVG has no highlighter mark in its ink');
  assert.equal(model.currentHasFlag, true, 'a new SVG marks its highlighters in its ink');
  assert.equal(model.reopened, 'a h1 b h2', 'the editable drawing keeps the stored order');
  console.log('Highlighter composite order, SVG, InkML and previews: PASS');

  // --- live, in the editor ---------------------------------------------------
  await page.evaluate(() => {
    const word = { id: 's1', kind: 'free', stroke: '#1f1f1f', width: 6, points: [] };
    for (let x = 120; x <= 680; x += 10) word.points.push([x, 300 + 40 * Math.sin(x / 25)]);
    window.result = window.openDrawing(document.body, { width: 800, height: 600, grid: 0, shapes: [word] }, { full: true, tool: 'highlight' });
  });
  const dialog = page.locator('dialog.draw-dialog');
  await dialog.waitFor();
  const stage = dialog.locator('svg.draw-stage');
  // The highlighter's yellow, chosen without moving the focus out of the stage.
  await dialog.getByLabel('Line colour').evaluate((el) => { el.value = '#ffeb3b'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
  // Drawing units to the viewport, as the stage shows them now (the toolbar may fold away while drawing).
  const at = async (x, y) => {
    const [a, d, e, f] = await stage.evaluate((el) => { const m = el.getScreenCTM(); return [m.a, m.d, m.e, m.f]; });
    return [e + x * a, f + y * d];
  };
  const order = () => stage.evaluate((el) => [...el.querySelectorAll('[data-id]')].map((n) => n.getAttribute('data-id')).join(' '));
  // Where the highlighter crosses the ink, the ink is what is seen on top.
  const topAt = async (x, y) => page.evaluate(([cx, cy]) => {
    const el = document.elementFromPoint(cx, cy);
    return el?.getAttribute('data-id') ?? `${el ? el.localName : 'nothing'} at ${Math.round(cx)},${Math.round(cy)}`;
  }, await at(x, y));
  await page.mouse.move(...(await at(100, 300)));
  await page.waitForTimeout(50);
  await page.mouse.move(...(await at(100, 300)));
  await page.mouse.down();
  await page.waitForTimeout(50);
  await page.mouse.move(...(await at(400, 300)), { steps: 20 });
  await page.waitForTimeout(50);
  if (shots) await page.screenshot({ path: `${shots}/while-drawing.png` });
  const during = await order();
  const crossingDuring = await topAt(25 * 5 * Math.PI, 300);
  await page.mouse.move(...(await at(700, 300)), { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(50);
  if (shots) await page.screenshot({ path: `${shots}/after-drawing.png` });
  const after = await order();
  const crossingAfter = await topAt(25 * 6 * Math.PI, 300);
  assert.equal(during.split(' ').at(-1), 's1', `the ink stays above the stroke being highlighted (${during})`);
  assert.equal(crossingDuring, 's1', 'the ink is on top where the highlighter crosses it, while drawing');
  assert.equal(after.split(' ').at(-1), 's1', `the ink stays above the highlighter (${after})`);
  assert.equal(crossingAfter, 's1', 'the ink is on top where the highlighter crossed it');

  // A pen: the highlighter's width follows its pressure, as a pen stroke's does.
  await stage.evaluate((el, [p0, p1]) => {
    const fire = (type, [x, y], pressure) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true, clientX: x, clientY: y, pressure, buttons: type === 'pointerup' ? 0 : 1 }));
    fire('pointerdown', p0, 0.2);
    for (let i = 1; i <= 10; i++) fire('pointermove', [p0[0] + ((p1[0] - p0[0]) * i) / 10, p0[1]], 0.2 + 0.07 * i);
    fire('pointerup', p1, 0.9);
  }, [await at(150, 450), await at(600, 450)]);
  await page.waitForTimeout(50);
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  const result = await page.evaluate(() => window.result);
  const marks = result.shapes.filter((s) => s.highlight);
  assert.equal(marks.length, 2);
  assert.equal(result.shapes[0].id, 's1', 'the stored order is the order of drawing');
  assert.equal(marks[1].pressure?.length, marks[1].points.length, 'a pen highlighter keeps its pressure');
  const picture = await page.evaluate((d) => window.svgApi.pictureSvg(d), result);
  assert.match(picture, new RegExp(`<path data-id="${marks[1].id}" d="[^"]+" fill="#ffeb3b" stroke="none" opacity="0.4"/>`), 'a pen highlighter is a filled outline of varying width');
  console.log('Highlighter below the ink while drawing and after, pen pressure: PASS');
} finally {
  await browser.close();
}

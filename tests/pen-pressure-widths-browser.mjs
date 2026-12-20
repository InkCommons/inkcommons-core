// DRAW-023: a pen the browser reports as a mouse (WebKit on macOS with a pen tablet) records
// its pressure once it varies; a real mouse records none; a pen is unchanged.
// DRAW-027: the fine widths of the sketch bar, which fits a 360 px wide phone screen, and
// drawings saved with the former widths, kept as they were.
import { strict as assert } from 'node:assert';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const bundled = await build({
  stdin: {
    contents: `import { editDrawing } from './src/editor/draw/editor';
      import * as svg from './src/editor/draw/svg';
      import { sensedPressure } from './src/editor/draw/pressure';
      import { SKETCH_WIDTHS, widthDot } from './src/editor/draw/sketch';
      window.openDrawing = editDrawing; window.svgApi = svg;
      window.sketchApi = { sensedPressure, SKETCH_WIDTHS, widthDot };`,
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, write: false, format: 'iife', loader: { '.b64': 'text', '.css': 'text' },
});

const browser = await chromium.launch({ headless: true });
try {
  // --- the pressure rule ------------------------------------------------------
  const page = await browser.newPage({ viewport: { width: 1000, height: 760 } });
  await page.setContent('<!doctype html><body></body>');
  await page.addStyleTag({ path: 'dist/styles.css' });
  await page.addScriptTag({ content: bundled.outputFiles[0].text });
  const rule = await page.evaluate(() => [0, 0.5, 1, NaN, 0.25, 0.73, 0.999].map(window.sketchApi.sensedPressure));
  assert.deepEqual(rule, [false, false, false, false, true, true, true], 'only a pressure other than 0, 0.5 and 1 shows a sensor');

  /** Draws strokes with synthetic pointer events in a fresh editor; returns the free strokes saved. */
  const draw = (strokes, options = {}) => page.evaluate(async ([strokes, options]) => {
    const done = window.openDrawing(document.body, { width: 800, height: 600, grid: 0, shapes: [] }, { full: true, tool: 'free', ...options });
    const stage = document.querySelector('dialog.draw-dialog svg.draw-stage');
    const m = stage.getScreenCTM();
    const at = (x, y) => [m.e + x * m.a, m.f + y * m.d];
    let id = 20;
    for (const { type, pressures, tilt = [0, 0] } of strokes) {
      id++;
      const y = 60 + id * 10;
      const fire = (kind, i, pressure) => {
        const [cx, cy] = at(100 + 20 * i, y);
        stage.dispatchEvent(new PointerEvent(kind, {
          bubbles: true, cancelable: true, pointerId: id, pointerType: type, isPrimary: true, button: kind === 'pointermove' ? -1 : 0,
          buttons: kind === 'pointerup' ? 0 : 1, clientX: cx, clientY: cy, pressure, tiltX: tilt[0], tiltY: tilt[1],
        }));
      };
      fire('pointerdown', 0, pressures[0]);
      for (let i = 1; i < pressures.length; i++) fire('pointermove', i, pressures[i]);
      fire('pointerup', pressures.length, 0);
    }
    [...document.querySelectorAll('dialog.draw-dialog button')].find((b) => b.textContent === 'Done').click();
    const result = await done;
    document.querySelectorAll('dialog.draw-dialog').forEach((d) => d.remove());
    return result.shapes.filter((s) => s.kind === 'free');
  }, [strokes, options]);

  const varying = [0.21, 0.34, 0.48, 0.62, 0.55, 0.4];
  const [mouseHalf, mouseZero, mouseOne, webkitPen, latePen, pen] = await draw([
    { type: 'mouse', pressures: [0.5, 0.5, 0.5, 0.5, 0.5] },
    { type: 'mouse', pressures: [0, 0, 0, 0, 0] },
    { type: 'mouse', pressures: [1, 1, 1, 1, 1] },
    { type: 'mouse', pressures: varying, tilt: [12, -5] },
    // A pen whose first samples look like a mouse's: what was kept aside is not lost.
    { type: 'mouse', pressures: [0.5, 0.5, 0.5, 0.37, 0.44] },
    { type: 'pen', pressures: varying, tilt: [12, -5] },
  ]);
  for (const [name, s] of [['0.5', mouseHalf], ['0', mouseZero], ['1', mouseOne]]) {
    assert.equal(s.pressure, undefined, `a mouse at a constant ${name} records no pressure`);
    assert.equal(s.tilt, undefined, `a mouse at a constant ${name} records no tilt`);
  }
  assert.equal(webkitPen.pressure?.length, webkitPen.points.length, 'a pen reported as a mouse records a pressure per point');
  assert.deepEqual(webkitPen.pressure.slice(0, varying.length), varying, 'from its first point');
  assert.equal(webkitPen.tilt?.length, webkitPen.points.length, 'and its tilt');
  assert.deepEqual(latePen.pressure?.slice(0, 5), [0.5, 0.5, 0.5, 0.37, 0.44], 'pressure kept aside until it varies, then recorded from the first point');
  assert.equal(pen.pressure?.length, pen.points.length, 'a pen records its pressure as before');
  assert.deepEqual(pen.pressure, webkitPen.pressure, 'a pen reported as a mouse records what a pen records');
  assert.deepEqual(pen.tilt, webkitPen.tilt);
  console.log('Pressure of a pen reported as a mouse, a real mouse, a pen: PASS');

  // --- the sketch bar on a phone ----------------------------------------------
  const phone = await browser.newPage({ viewport: { width: 360, height: 740 } });
  await phone.setContent('<!doctype html><meta name="viewport" content="width=device-width"><body></body>');
  await phone.addStyleTag({ path: 'dist/styles.css' });
  await phone.addScriptTag({ content: bundled.outputFiles[0].text });
  const old = [2, 4, 8, 16].map((w, i) => ({ id: `o${i}`, kind: 'free', stroke: '#000000', width: w, points: [[20, 20 + 30 * i], [200, 20 + 30 * i]], pressure: [0.3, 0.8] }));
  const before = await phone.evaluate((shapes) => window.svgApi.toSvg({ width: 240, height: 160, grid: 0, shapes }), old);
  await phone.evaluate((shapes) => {
    window.result = window.openDrawing(document.body, { width: 240, height: 160, grid: 0, shapes }, { sketch: true, tool: 'free', storage: { getItem: () => null, setItem() {} } });
  }, old);
  const bar = phone.locator('.draw-sketch');
  await bar.waitFor();
  const layout = await phone.evaluate(() => {
    const dots = [...document.querySelectorAll('.draw-sketch .draw-dot')];
    const group = dots[0].closest('.draw-sketch-group');
    const g = group.getBoundingClientRect();
    return {
      widths: dots.map((b) => Number(b.dataset.width)),
      dots: dots.map((b) => parseFloat(getComputedStyle(b, '::before').width)),
      rows: new Set([...group.children].map((b) => Math.round(b.getBoundingClientRect().top))).size,
      left: g.left, right: g.right, page: document.documentElement.scrollWidth,
      pressed: dots.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.width),
    };
  });
  assert.deepEqual(layout.widths, [0.5, 1, 2, 4, 8, 16]);
  assert.deepEqual(layout.dots, [2, 3, 5, 7, 11, 19], 'every dot its own size; 2 and up as before');
  assert.deepEqual(layout.pressed, ['2'], 'a sketch starts at width 2, as before');
  assert.equal(layout.rows, 1, 'the widths and the pressure stay on one row of a 360 px screen');
  assert.ok(layout.left >= 0 && layout.right <= 360 && layout.page <= 360, `the width group fits the screen (${layout.left}–${layout.right}, page ${layout.page})`);

  // The finest width draws a stroke that fine; the strokes saved before are untouched.
  await phone.getByRole('button', { name: 'Thickness 0.5' }).click();
  await phone.locator('svg.draw-stage').evaluate((el) => {
    const m = el.getScreenCTM();
    const fire = (type, x) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 3, pointerType: 'mouse', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: m.e + x * m.a, clientY: m.f + 140 * m.d, pressure: type === 'pointerup' ? 0 : 0.5 }));
    fire('pointerdown', 20);
    for (let x = 30; x <= 200; x += 10) fire('pointermove', x);
    fire('pointerup', 200);
  });
  await phone.getByRole('button', { name: 'Close, keeping the drawing' }).click();
  const result = await phone.evaluate(() => window.result);
  assert.deepEqual(result.shapes.slice(0, 4), old, 'the strokes of a saved drawing come back unchanged');
  assert.equal(result.shapes[4]?.width, 0.5, 'a stroke at the finest width is 0.5 wide');
  const after = await phone.evaluate((shapes) => window.svgApi.toSvg({ width: 240, height: 160, grid: 0, shapes }), result.shapes.slice(0, 4));
  assert.equal(after, before, 'and are drawn as before');
  console.log('Fine sketch widths on a 360 px screen, saved widths unchanged: PASS');
} finally {
  await browser.close();
}

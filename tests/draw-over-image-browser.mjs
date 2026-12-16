import { strict as assert } from 'node:assert';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const bundled = await build({ stdin: { contents: `import {editDrawing} from './src/editor/draw/editor'; window.openDrawing=editDrawing;`, resolveDir: process.cwd(), loader:'ts' }, bundle:true, write:false, format:'iife', loader:{'.b64':'text','.css':'text'} });
const browser = await chromium.launch({headless:true});
try {
  const page = await browser.newPage({viewport:{width:1200,height:900}});
  await page.setContent('<!doctype html><body></body>');
  await page.addStyleTag({path:'dist/styles.css'});
  await page.addScriptTag({content:bundled.outputFiles[0].text});
  await page.evaluate(() => { window.result = window.openDrawing(document.body, {width:800,height:600,grid:0,shapes:[]}, {full:true,sketch:true,tool:'free'}); });
  const dialog = page.locator('dialog.draw-dialog'); await dialog.waitFor();
  await dialog.getByRole('button',{name:'More tools'}).click();
  const input = dialog.locator('input[type="file"][accept="image/png,image/jpeg"]');
  await input.setInputFiles('tests/fixtures/synthetic-bitmap.png');
  const image = dialog.locator('svg.draw-stage image[data-id]'); await image.waitFor();
  const initial = await image.boundingBox(); assert.ok(initial && initial.width > 100 && initial.height > 100);
  const nativeDragCancelled = await image.evaluate(el => !el.dispatchEvent(new Event('dragstart', {bubbles:true,cancelable:true})));
  assert.ok(nativeDragCancelled, 'native image drag must be cancelled');
  const outsideDragCancelled = await page.evaluate(() => {const e=new Event('dragstart',{bubbles:true,cancelable:true});document.body.dispatchEvent(e);return e.defaultPrevented;});
  assert.equal(outsideDragCancelled, false, 'drag outside the canvas remains available');
  await dialog.getByRole('button',{name:'Select and move'}).click();
  await page.mouse.move(initial.x + 40, initial.y + 40); await page.mouse.down();
  await page.mouse.move(initial.x + 90, initial.y + 65, {steps:12}); await page.mouse.up();
  const moved = await image.boundingBox(); assert.ok(moved && moved.x - initial.x > 20, 'internal image movement must work');
  await dialog.getByRole('button',{name:'Pen',exact:true}).click();
  await page.evaluate(() => {window.cancels=0; document.querySelector('svg.draw-stage').addEventListener('pointercancel',()=>window.cancels++);});
  await page.mouse.move(moved.x + 50, moved.y + 50); await page.mouse.down();
  await page.mouse.move(moved.x + 130, moved.y + 110, {steps:25}); await page.mouse.up();
  assert.equal(await page.evaluate(() => window.cancels), 0, 'native drag must not cancel the stroke');
  await dialog.getByRole('button',{name:'Done',exact:true}).click();
  const result = await page.evaluate(() => window.result);
  const bitmap = result.shapes.find(s => s.kind === 'image'); const stroke = result.shapes.find(s => s.kind === 'free');
  assert.match(bitmap.href, /^data:image\/png;base64,/); assert.ok(stroke.points.length >= 5);
  assert.ok(Math.abs(stroke.points.at(-1)[0]-stroke.points[0][0]) > 25, 'stroke reaches its intended endpoint');
  assert.ok(Math.abs(stroke.points.at(-1)[1]-stroke.points[0][1]) > 20, 'stroke extends over the bitmap');
  console.log('Draw over bitmap, native drag cancellation and internal move: PASS');
} finally { await browser.close(); }

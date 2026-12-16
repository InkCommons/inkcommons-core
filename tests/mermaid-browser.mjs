import { chromium, webkit } from 'playwright';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const bundled = await build({ stdin: { contents: `import {editDrawing} from './src/editor/draw/editor'; import {toSvg,fromSvg} from './src/editor/draw/svg'; import {passiveMermaidSvg,scopedMermaidSvg} from './src/editor/draw/mermaid'; import {moveShapes,pinsOf} from './src/editor/draw/model'; window.core={editDrawing,toSvg,fromSvg,passiveMermaidSvg,scopedMermaidSvg,moveShapes,pinsOf};`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'iife', loader: { '.b64': 'text', '.css': 'text' } });
const browser = await (process.env.INK_BROWSER === 'webkit' ? webkit : chromium).launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const requests = [];
page.on('request', request => requests.push(request.url()));
await page.setContent('<!doctype html><html><body></body></html>');
await page.addStyleTag({ content: await readFile('dist/styles.css', 'utf8') });
await page.addScriptTag({ content: bundled.outputFiles[0].text });
const checked = await page.evaluate(() => {
  const { passiveMermaidSvg, scopedMermaidSvg, toSvg, fromSvg, moveShapes, pinsOf } = window.core;
  const safe = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><defs><marker id="arrow"><path d="M0 0L5 2L0 4Z"/></marker></defs><path class="untrusted" d="M0 0L50 30" marker-end="url(#arrow)"/></svg>';
  const unsafe = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><image href="https://example.com/a"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><script>alert(1)</script></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path style="fill:url(https://example.com)"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="url(https://example.com)"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path filter="url(#shadow)"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path marker-end="url(#missing)"/></svg>',
    '<!DOCTYPE svg [<!ENTITY x SYSTEM "https://example.com">]><svg xmlns="http://www.w3.org/2000/svg"/>',
  ];
  const rejected = unsafe.every(s => { try { passiveMermaidSvg(s); return false; } catch { return true; } });
  const obj = { kind:'mermaid',version:1,id:'m1',x:10,y:15,w:100,h:50,source:'flowchart LR\nA-->B',draft:'invalid [',preview:safe };
  const drawing = {width:600,height:400,grid:0,shapes:[{kind:'symbol',id:'r',sym:'resistor',x:40,y:40,rot:0},{kind:'line',id:'wire',points:[[70,40],[100,40]],from:{shape:'r',pin:1},wire:true},obj,{kind:'free',id:'ink',points:[[1,2],[4,5]],highlight:true,opacity:.4,pressure:[.2,.8],time:[0,80],timeSession:2,timeOffset:300,tilt:[[3,5],[6,9]]}]};
  moveShapes(drawing, ['r'], 20, 10); const svg = toSvg(drawing); const reopened = fromSvg(svg); let invalidSourceRejected = false; try { const invalid = structuredClone(drawing); invalid.shapes[2].source = null; toSvg(invalid); } catch { invalidSourceRejected = true; } let unsupportedVersionRejected = false; try { const unknown = structuredClone(drawing); unknown.shapes[2].version = 2; toSvg(unknown); } catch { unsupportedVersionRejected = true; } const wireAttached = JSON.stringify(reopened.shapes[1].points[0]) === JSON.stringify(pinsOf(reopened.shapes[0])[1]);
  return { rejected, invalidSourceRejected, unsupportedVersionRejected, wireAttached, scoped:scopedMermaidSvg(safe,'m1',0,0,10,10), drawing, reopened, svg };
});
assert.ok(checked.rejected);
assert.ok(checked.invalidSourceRejected, 'invalid Mermaid source must not be rewritten');
assert.ok(checked.unsupportedVersionRejected, 'unknown Mermaid object versions cannot be silently rewritten');
assert.ok(checked.wireAttached, 'wire remains attached after moving a symbol and reopening');
assert.match(checked.scoped, /inkcommons-6d-31-arrow/);
assert.doesNotMatch(checked.scoped, /class=/);
assert.deepEqual(checked.reopened, checked.drawing);
assert.match(checked.svg, /pwo-ink/);
if (process.env.INK_MERMAID_FIXTURE) {
  const realSvg = await readFile(process.env.INK_MERMAID_FIXTURE, 'utf8');
  const result = await page.evaluate(svg => {
    const { passiveMermaidSvg, toSvg, fromSvg } = window.core;
    const preview = passiveMermaidSvg(svg);
    const drawing = { width: 800, height: 600, grid: 0, shapes: [{ id:'mermaid', kind:'mermaid', version:1, x:30, y:40, w:400, h:300, source:'flowchart LR\n  A[Input] --> B[Output]', preview }] };
    const saved = toSvg(drawing);
    return { same: JSON.stringify(fromSvg(saved)) === JSON.stringify(drawing), saved };
  }, realSvg);
  assert.ok(result.same, 'real Mermaid preview must survive the composite round trip');
  assert.match(result.saved, /pwo-drawing/);
  console.log('External Mermaid SVG accepted and preserved in composite:', process.env.INK_MERMAID_FIXTURE);
}

await page.evaluate(() => {
  const renderer = async (source) => source === 'slow' ? new Promise(resolve => { window.resolveSlow = resolve; }) : source.includes('bad') ? {status:'invalid'} : {status:'rendered',svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><rect x="0" y="0" width="100" height="50" fill="blue"/></svg>',width:100,height:50};
  window.result = window.core.editDrawing(document.body, undefined, { full:true, sketch:true, renderMermaid:renderer });
});
const editor = page.locator('dialog.draw-dialog');
await editor.waitFor();
await editor.getByRole('button', { name:'More tools' }).click();
await editor.getByRole('button', { name:'Mermaid diagram' }).click();
const panel = page.getByRole('dialog', { name:'Mermaid diagram' });
await panel.getByRole('textbox', { name:'Mermaid source' }).fill('slow');
await panel.getByRole('button', { name:'Render Mermaid' }).click();
await panel.getByRole('textbox', { name:'Mermaid source' }).fill('flowchart LR\nA-->B');
await panel.getByRole('button', { name:'Render Mermaid' }).waitFor({state:'visible'});
assert.ok(await panel.getByRole('button', { name:'Render Mermaid' }).isEnabled(), 'editing must enable a new render even if the old renderer never settles');
await panel.getByRole('button', { name:'Render Mermaid' }).click();
await panel.waitFor({state:'detached'});
await page.evaluate(() => window.resolveSlow({status:'rendered',svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>',width:1,height:1}));
await editor.getByRole('button', { name:'Mermaid diagram' }).click();
await panel.getByRole('textbox', { name:'Mermaid source' }).fill('bad [');
await panel.getByRole('button', { name:'Render Mermaid' }).click();
await panel.getByRole('status').getByText(/invalid/).waitFor();
await panel.getByRole('button', { name:'Keep Mermaid draft' }).click();
await editor.getByRole('button', { name:'Done', exact:true }).click();
const result = await page.evaluate(() => window.result);
assert.equal(result.shapes[0].source, 'flowchart LR\nA-->B');
assert.equal(result.shapes[0].draft, 'bad [');
assert.match(result.shapes[0].preview, /rect/);
await page.evaluate(() => { window.result = window.core.editDrawing(document.body, undefined, { full:true, sketch:true, renderMermaid:async () => ({status:'invalid'}) }); });
await editor.waitFor();
await editor.getByRole('button', { name:'More tools' }).click();
await editor.getByRole('button', { name:'Mermaid diagram' }).click();
await panel.getByRole('textbox', { name:'Mermaid source' }).fill('first invalid draft');
await panel.getByRole('button', { name:'Render Mermaid' }).click();
await panel.getByRole('status').getByText(/invalid/).waitFor();
await panel.getByRole('button', { name:'Keep Mermaid draft' }).click();
await editor.getByRole('button', { name:'Done', exact:true }).click();
const newDraft = await page.evaluate(() => window.result);
assert.equal(newDraft.shapes[0].source, '');
assert.equal(newDraft.shapes[0].draft, 'first invalid draft');
assert.match(newDraft.shapes[0].preview, /no preview/);
assert.deepEqual(requests, []);
await browser.close();
console.log('Mermaid object, safe SVG, isolated IDs, round-trip and editor draft: PASS');

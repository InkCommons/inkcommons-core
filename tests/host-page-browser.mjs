// EMBED-027, EMBED-028: the editor in a host page — host.css styles the editor and
// nothing of the page; the language comes from the host, without storage.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { unscopedSelectors } from '../scripts/scope-css.mjs';

const hostCss = readFileSync('dist/host.css', 'utf8');
assert.deepEqual(unscopedSelectors(hostCss), [], 'every rule of host.css is confined to the editor');
assert.ok(unscopedSelectors(readFileSync('dist/styles.css', 'utf8')).length > 0, 'the check finds the page rules of styles.css');

const bundled = await build({
  stdin: {
    contents: `import * as api from './src/editor/index';
      window.api = api;`,
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, write: false, format: 'iife', loader: { '.b64': 'text', '.css': 'text' },
  define: { INKCOMMONS_HOST_STORAGE_ONLY: 'true' },
});

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  await page.setContent(`<!doctype html><html lang="nl"><body>
    <h2 id="title">Host</h2><button id="hb" class="dialog card primary">Host button</button><select id="hs" class="draw-paper-menu"><option>a</option></select>
    <dialog id="hd" class="dialog" open>Host dialog</dialog></body></html>`);
  const look = () => page.evaluate(() => {
    const pick = (el, ...props) => { const s = getComputedStyle(el); return props.map((p) => s.getPropertyValue(p)).join(' | '); };
    return {
      body: pick(document.body, 'margin', 'height', 'background-color', 'font-family', 'box-sizing'),
      html: pick(document.documentElement, 'height', 'color-scheme'),
      button: pick(document.getElementById('hb'), 'border', 'border-radius', 'padding', 'min-height', 'background-color', 'font-family', 'box-sizing'),
      select: pick(document.getElementById('hs'), 'border', 'min-height', 'padding'),
      dialog: pick(document.getElementById('hd'), 'border', 'padding', 'width', 'background-color'),
      title: pick(document.getElementById('title'), 'margin-top', 'font-size'),
      vars: pick(document.documentElement, '--accent', '--border'),
    };
  });
  const before = await look();
  await page.addStyleTag({ content: hostCss });
  await page.addScriptTag({ content: bundled.outputFiles[0].text });
  assert.deepEqual(await look(), before, 'host.css changes nothing of the page');

  // The language from the host, neither stored nor written to the page.
  const opened = await page.evaluate(() => {
    const { editDrawing, setEditorLocale, editorLocale } = window.api;
    const unknown = setEditorLocale('nl');
    const host = document.createElement('div');
    document.body.append(host);
    window.done = editDrawing(host, null, { sketch: true, tool: 'free', locale: 'fr-CA', storage: { getItem: () => null, setItem() {}, removeItem() {} } });
    return { unknown, now: editorLocale() };
  });
  assert.deepEqual(opened, { unknown: 'en', now: 'fr' }, 'an unknown language changes nothing; fr-CA is French');
  const dialog = page.locator('dialog.draw-dialog');
  await dialog.waitFor();
  assert.equal(await dialog.getAttribute('lang'), 'fr', 'the dialog carries its language');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'nl', 'the page keeps its own');
  await dialog.getByRole('button', { name: 'Épaisseur 0.5' }).waitFor();

  // The editor styled by host.css alone; the page around it as it was.
  const editor = await page.evaluate(() => {
    const d = document.querySelector('dialog.draw-dialog');
    const dot = d.querySelector('.draw-sketch .draw-dot');
    const menu = d.querySelector('.draw-sketch .draw-paper-menu');
    const s = (el, p) => getComputedStyle(el).getPropertyValue(p);
    return {
      root: d.classList.contains('ic-editor'),
      dot: [s(dot, 'min-width'), s(dot, 'min-height'), s(dot, 'border-radius')],
      menu: [s(menu, 'border-top-style'), s(menu, 'border-radius'), s(menu, 'min-height')],
      accent: s(d, '--accent').trim(),
      dialogDisplay: s(d, 'display'),
    };
  });
  assert.equal(editor.root, true);
  assert.deepEqual(editor.dot, ['44px', '44px', '10px'], 'the sketch bar is styled');
  assert.deepEqual(editor.menu, ['solid', '6px', '32px'], 'the paper menu is styled');
  assert.ok(editor.accent, 'the theme variables reach the editor');
  assert.notEqual(editor.dialogDisplay, 'none');
  assert.deepEqual(await look(), before, 'the open editor restyles nothing of the page');
  await dialog.getByRole('button', { name: /^Fermer/ }).click();
  await page.evaluate(() => window.done);
  console.log('host.css confined to the editor, language from the host: PASS');
} finally {
  await browser.close();
}

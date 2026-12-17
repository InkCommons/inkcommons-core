import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { isRecognitionResult } from '../dist/index.js';

const fixture = file => readFile('tests/fixtures/recognition/' + file, 'utf8');
const french = JSON.parse(await fixture('recognition-result.fr.json'));
const partial = JSON.parse(await fixture('recognition-result.partial.json'));
assert.ok(isRecognitionResult(french, [12, 2, 2, 2]));
assert.ok(isRecognitionResult(partial, [9, 5]));
assert.ok(!isRecognitionResult(partial, [9, 4]));
assert.ok(!isRecognitionResult(french, [12, 2, 2]));
for (const mutate of [
  r => r.version++, r => delete r.partial, r => r.partial = 1, r => r.extra = true,
  r => r.language = 'en-a', r => r.language = 'en-a-test-A-test', r => r.language = 'en-abcde-ABCDE',
  r => r.model.id = ' ', r => r.model.version = null, r => r.model.extra = true,
  r => r.candidates.reverse(), r => r.candidates[0].score = Infinity, r => r.candidates[0].score = NaN,
  r => r.candidates[1].score = -0.1, r => r.candidates[0].score = 1.1,
  r => r.candidates[0].text = '', r => r.candidates[0].text = '\ud800',
  r => r.candidates[0].spans[0].kind = 'character',
  r => r.candidates[0].spans[0].chars.end = 4,
  r => r.candidates[0].spans[0].ink = [],
  r => r.candidates[0].spans[0].ink[0].start = 12,
  r => r.candidates[0].spans[0].ink[0].stroke = -1,
  r => r.candidates[0].spans[0].ink[0].end = 0x100000000,
  r => r.candidates[0].spans[0].ink[0].start = 1.5,
]) {
  const copy = structuredClone(french);
  mutate(copy);
  assert.equal(isRecognitionResult(copy, [12, 2, 2, 2]), false, String(mutate));
}
const astral = structuredClone(partial);
astral.candidates[0].spans[1].chars = { start: 4, end: 5 };
assert.ok(!isRecognitionResult(astral, [9, 5]));
assert.ok(isRecognitionResult({ ...partial, language: 'x-private', candidates: [] }, [1]));

const bundle = await build({ stdin: { contents: `
  import * as codec from './dist/index.js';
  import * as core from './dist/editor-host.js';
  import { InkTimeline } from './src/editor/draw/ink-timeline';
  Object.assign(window, { codec, core, InkTimeline });
`, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife' });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  await page.addStyleTag({ path: 'dist/styles.css' });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const letter = await fixture('letter-i.inkml');
  const sample = await page.evaluate(xml => core.readInkmlAnnotations(xml), letter);
  assert.deepEqual(sample.profile.traceIds, [null, 'dot']);
  assert.equal(sample.truth, 'i');
  assert.equal(sample.profile.recognition.candidates[0].text, 'i');
  for (const [file, truth] of [['connected-ete', 'été'], ['ecole-bonjour', 'bonjour'], ['everyday-hello-world', 'Hello world']]) {
    const xml = await fixture(file + '.inkml');
    const result = await page.evaluate(({ xml, recognition }) => {
      const original = core.readInkmlAnnotations(xml);
      const ink = core.readRecognitionInk(xml);
      const updated = core.updateInkmlProfile(xml, { recognition });
      const restored = core.updateInkmlProfile(updated, { recognition: null });
      return { original, changed: codec.readInkmlAnnotations(updated), first: ink[0][0],
        exact: restored === xml && core.toInkml(core.fromInkml(updated)) === updated &&
          codec.toInkml(codec.fromInkml(xml)) === xml,
        status: core.drawingContent(xml) };
    }, { xml, recognition: truth === 'été' ? french : partial });
    assert.equal(result.original.truth, truth);
    assert.equal(result.original.seed, '7');
    assert.equal(result.original.hand, file.split('-')[0]);
    assert.equal(result.original.source, 'inkcommons-cursive 0.1.0');
    assert.equal(result.original.profile.truthSpans.length, truth.replace(' ', '').length);
    assert.equal(result.original.profile.recognition, null);
    assert.deepEqual(result.changed.profile.truthSpans, result.original.profile.truthSpans);
    assert.deepEqual(result.changed.profile.recognition, truth === 'été' ? french : partial);
    if (truth === 'été') assert.deepEqual(result.first, { x: -0.00426, y: 0.02369, t: 0, pressure: 0.1847 });
    assert.equal(result.status, 'unsupported', 'source retention must not bypass the lossless edit check');
    assert.ok(result.exact);
  }

  const checks = await page.evaluate(({ letter, sample }) => {
    const { readInkmlAnnotations: read, updateInkmlProfile: update, readRecognitionInk } = core;
    const throws = fn => { try { fn(); return false; } catch { return true; } };
    const custom = `<?xml version="1.0"?>\r\n<!-- <fake/> -->
<i:ink xmlns:i="http://www.w3.org/2003/InkML" xmlns:f="urn:other">
<?keep test?><i:annotation type="other" data=">"><![CDATA[<fake/>]]></i:annotation>
<i:annotation type="truth"/><f:annotation type="truth">foreign</f:annotation>
<i:definitions><i:trace>3 4</i:trace></i:definitions>
<i:annotationXML><i:trace>5 6</i:trace></i:annotationXML>
<i:traceGroup><i:annotation type="truth">local</i:annotation>
<i:trace id="ignored">1 2, 1 4</i:trace><i:traceView traceDataRef="#dot"/>
<i:traceGroup><i:trace xml:id="dot">1 0</i:trace></i:traceGroup></i:traceGroup>
<f:trace>7 8</f:trace></i:ink>`;
    const recognition = structuredClone(sample.profile.recognition);
    recognition.candidates[0].text = '𝓐<&]]>\r" : \uffff';
    recognition.candidates[1].score = recognition.candidates[0].score;
    const patched = update(custom, { recognition });
    const text = ' e\u0301\r\n& <]]> ';
    const labelled = update(patched, { truth: text, source: text, seed: '18446744073709551615', language: 'i-klingon' });
    const renamed = read(update(letter, { truth: 'I' }));
    const malformed = [
      letter.replace('"version": 1', '"version": 2'),
      letter.replace('"version": 1', '"versi\\u006fn": 2, "version": 1'),
      letter.replace('"score":0.91', '"score":0.2,"score":0.91'),
      letter.replace('"truthSpans"', '"other":42,"truthSpans"'),
      letter.replace('application/json', 'text/json'),
      letter.replace('"traceIds"', '"missing"'),
      letter.replace('[null, "dot"]', '["dot", null]'),
      letter.replace('[null, "dot"]', '[null]'),
      letter.replace('xml:id="letter"', 'xml:id="dot"'),
      letter.replace('xml:id="dot"', 'id="dot"'),
      letter.replace('1 2, 1 4', '1 2'),
      letter.replace('"stroke":1', '"stroke":2'),
      letter.replace('>i</annotation>', '></annotation>'),
      letter.replace('>fr</annotation>', '>en-1</annotation>'),
      letter.replace('>7</annotation>', '>01</annotation>'),
      letter.replace('>7</annotation>', '>18446744073709551616</annotation>'),
      letter.replace('<traceGroup', '<annotation type="truth">i</annotation><traceGroup'),
      letter.replace('<traceGroup', '<annotation type="inkcommons-profile"/><traceGroup'),
      letter.replace('"recognition":', '"recognition": !!!'),
    ];
    return {
      unlabelled: read(custom), ordinals: readRecognitionInk(custom).map(s => s.length),
      payload: read(patched).profile, recognition, text, labelled: read(labelled),
      exact: patched.replace(/<i:annotation type="inkcommons-profile".*?<\/i:annotation>/s, '') === custom,
      noop: update(letter, {}) === letter,
      renamed, deleted: read(update(letter, { truth: null })),
      invalid: malformed.map((xml, i) => !read(xml).profile && throws(() => update(xml, {})) &&
        core.toInkml(core.fromInkml(xml)) === xml ? null : i).filter(i => i !== null),
      rejected: throws(() => update(custom, { truthSpans: sample.profile.truthSpans })) &&
        throws(() => update(letter, { truth: '\u0001' })) &&
        throws(() => update(letter, { recognition: { ...recognition, version: 2 } })) &&
        throws(() => update('<ink xmlns="http://www.w3.org/2003/InkML"/>', {})),
    };
  }, { letter, sample });
  assert.deepEqual(checks.unlabelled, { truth: '' });
  assert.deepEqual(checks.ordinals, [2, 1]);
  assert.deepEqual(checks.payload, { version: 1, traceIds: [null, 'dot'], truthSpans: [], recognition: checks.recognition });
  assert.equal(checks.labelled.truth, checks.text);
  assert.equal(checks.labelled.source, checks.text);
  assert.equal(checks.labelled.seed, '18446744073709551615');
  assert.ok(checks.exact && checks.noop && checks.rejected);
  assert.deepEqual(checks.renamed.profile, { ...sample.profile, truthSpans: [] });
  assert.ok(!('truth' in checks.deleted));
  assert.deepEqual(checks.invalid, []);

  const flat = letter.replace(/<\/?traceGroup[^>]*>/g, '').replace('<trace>', '<annotation type="unknown">keep</annotation><trace>');
  const edits = await page.evaluate(flat => {
    const outputs = [];
    for (const edit of [t => t.move(0, 1), t => t.setPoints(0, '3 2, 4 5'), t => t.remove(0), t => t.append('1 1')]) {
      const t = new InkTimeline(flat);
      if (t.write() !== flat) throw Error('No-op changed source');
      edit(t);
      const saved = t.write();
      if (!saved.includes('>keep</annotation>')) throw Error('Dropped unknown annotation');
      outputs.push(core.readInkmlAnnotations(saved));
    }
    const invalid = flat.replace('"version": 1', '"version": 3');
    const t = new InkTimeline(invalid);
    t.remove(1);
    if (!t.write().includes('"version": 3')) throw Error('Overwrote invalid profile');
    for (const api of [core, codec]) {
      for (const edit of [d => d.shapes.reverse(), d => d.shapes[0].points[0][0]++, d => d.shapes.pop()]) {
        const d = api.fromInkml(flat);
        edit(d);
        outputs.push(api.readInkmlAnnotations(api.toInkml(d)));
      }
    }
    return outputs;
  }, flat);
  for (const [i, value] of edits.entries()) {
    assert.equal(value.truth, 'i');
    assert.deepEqual(value.profile, { version: 1, traceIds: [['dot', null], [null, 'dot'], ['dot'], [null, 'dot', null]][i] ?? [],
      truthSpans: [], recognition: null });
  }

  const sources = await page.evaluate(async sample => {
    const d = core.emptyDrawing();
    d.shapes.push({ kind: 'rect', id: 'ignored' }, { kind: 'free', id: 'empty', points: [] },
      { kind: 'free', id: 'a', points: [[10, 10], [50, 50]], time: [0, 50], timeSession: 1, timeOffset: 100 },
      { kind: 'free', id: 'b', points: [[60, 60]], pressure: [0.2] });
    const sources = [];
    for (const compact of [false, true]) {
      const xml = core.toInkml(d, { compact });
      const source = core.updateInkmlProfile(xml, { truth: sample.truth, truthSpans: sample.profile.truthSpans, recognition: sample.profile.recognition });
      const flattened = await core.flattenInkTiming(source);
      const original = core.fromInkml(source);
      const model = structuredClone(original);
      if (compact) model.shapes[1].pressure[0] = 0.3;
      else model.shapes[0].time[1]++;
      sources.push({ source, status: core.drawingContent(source), flattened: core.readInkmlAnnotations(flattened).profile,
        converted: core.readInkmlAnnotations(core.toInkml(original, { compact: true })).profile,
        edited: core.readInkmlAnnotations(core.toInkml(model, { compact, original })).profile,
        plain: core.toInkml(core.fromInkml(xml), { compact }) === xml });
    }
    return sources;
  }, sample);
  const cleared = { version: 1, traceIds: [], truthSpans: [], recognition: null };
  for (const [i, item] of sources.entries()) {
    assert.equal(item.status, 'present');
    assert.ok(item.plain);
    assert.deepEqual(item.edited, cleared);
    assert.deepEqual(item.converted, item.flattened);
    assert.deepEqual(item.flattened, i ? { ...sample.profile, traceIds: [] } : cleared);
  }
  await page.evaluate(xml => { window.saved = core.editDrawingResult(document.body, xml); }, flat);
  const timeline = page.locator('dialog.ink-timeline');
  await timeline.locator('textarea').fill('5 6, 7 8');
  await timeline.getByRole('button', { name: 'Done', exact: true }).click();
  assert.equal(await page.evaluate(async () => core.readInkmlAnnotations((await window.saved).text).profile.recognition), null);

  await page.evaluate(xml => { window.saved = core.editDrawingResult(document.body, xml, { full: true }); }, sources[0].source);
  const dialog = page.locator('dialog.draw-dialog');
  await dialog.waitFor();
  const box = await dialog.locator('svg.draw-stage').boundingBox();
  await page.mouse.move(box.x + 120, box.y + 120);
  await page.mouse.down();
  await page.mouse.move(box.x + 180, box.y + 180, { steps: 10 });
  await page.mouse.up();
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  const saved = await page.evaluate(async () => (await window.saved));
  assert.equal(saved.status, 'saved');
  assert.deepEqual(await page.evaluate(xml => core.readInkmlAnnotations(xml).profile, saved.text), cleared);
  console.log('InkML profile v1, source preservation, recognition contracts and edit invalidation: PASS');
} finally { await browser.close(); }

import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';

// Maths regions across ink edits: synthetic straight segments, no handwriting.
const bundle = await build({ stdin: { contents: `
  import * as core from './dist/index.js';
  import * as editor from './dist/editor-host.js';
  import { InkTimeline } from './src/editor/draw/ink-timeline';
  Object.assign(window, { core, editor, InkTimeline });
`, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife' });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const report = await page.evaluate(async () => {
    const { fromInkml, toInkml, readMathAnnotation, readRecognitionInk, readInkmlAnnotations, FormulaHandoffs } = core;
    const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const result = (label, counts, vocabulary = 'inkcommons-math/1') => ({
      kind: 'math', version: 1, vocabulary, partial: false, model: { id: 'example/math', version: '0.1.0' },
      candidates: [{ score: 0.9, symbols: [{ label, score: 0.9, ink: counts.map((end, stroke) => ({ stroke, start: 0, end })), alternatives: [] }],
        relations: [], latex: label, mathml: `<math xmlns="http://www.w3.org/1998/Math/MathML"><mi data-symbol="0">${label}</mi></math>`, unassigned: [] }],
    });
    const truth = (label, counts) => ({ symbols: [{ label, ink: counts.map((end, stroke) => ({ stroke, start: 0, end })) }], relations: [], latex: label });
    const annotation = regions => `<annotation type="inkcommons-math" encoding="application/json">${escape(JSON.stringify({ version: 1, regions }))}</annotation>`;
    const parse = s => new DOMParser().parseFromString(s, 'application/xml').documentElement;
    const mathJson = s => JSON.parse([...parse(s).children].find(el => el.getAttribute('type') === 'inkcommons-math')?.textContent ?? 'null');
    const summary = s => mathJson(s)?.regions.map(r => [r.strokes.join(' '), r.result?.candidates[0].latex ?? null, r.truth?.latex ?? null]) ?? null;
    const throws = f => { try { f(); return false; } catch { return true; } };

    // Six strokes written by this package: X, Y, F and T, and tilt on stroke 4.
    // Region A = strokes 1 2 (truth and result), B = 4 3 (in that order), C = 5 (a later vocabulary). Stroke 0 is outside.
    const stroke = (id, x, n, tilt) => ({ kind: 'free', id, stroke: '#000000', width: 2.5,
      points: Array.from({ length: n }, (_, i) => [x + i, 10 + i]), pressure: Array.from({ length: n }, (_, i) => 0.5 + i / 10),
      time: Array.from({ length: n }, (_, i) => i * 10), ...(tilt ? { tilt: Array.from({ length: n }, (_, i) => [i, -i]) } : {}) });
    const counts = [2, 3, 2, 2, 3, 2];
    const drawn = { width: 200, height: 100, grid: 10, shapes: counts.map((n, i) => stroke('w' + i, i * 10, n, i === 4)) };
    const regions = [
      { strokes: [1, 2], truth: truth('x', [3, 2]), result: result('x', [3, 2]) },
      { strokes: [4, 3], truth: null, result: result('y', [3, 2]) },
      { strokes: [5], truth: null, result: result('\\later', [2], 'inkcommons-math/9') },
    ];
    const others = '<annotation type="source">synthetic example</annotation><annotation type="x-host-note">kept as written</annotation>';
    const source = toInkml(drawn).replace('<definitions>', others + annotation(regions) + '<definitions>');
    const out = { source: summary(source), status: readMathAnnotation(source).status };
    const keptOthers = s => s.includes(others);
    const edit = (change, from = source, options = {}) => {
      const original = fromInkml(from);
      const copy = structuredClone(original);
      change(copy.shapes);
      return toInkml(copy, { original, ...options });
    };

    out.unchanged = [toInkml(fromInkml(source)) === source, edit(() => {}) === source, editor.drawingContent(source)];

    // An edit inside a region discards its result and truth; the other regions are written back as they were.
    const inside = edit(s => { s[1].points[0] = [11, 11]; });
    out.inside = { regions: summary(inside), others: JSON.stringify(mathJson(inside).regions.slice(1)) === JSON.stringify(regions.slice(1)),
      kept: keptOthers(inside), read: readMathAnnotation(inside).status };
    out.recoloured = summary(edit(s => { s[1].stroke = '#cc0000'; s[2].width = 4; }));

    // Deleting a region stroke: the region keeps its other strokes, its reading goes; later ordinals move down.
    out.deleted = summary(edit(s => { s.splice(2, 1); }));
    // A new stroke before the regions: every ordinal moves up, every reading stays.
    const added = edit(s => { s.unshift({ ...stroke('new', 100, 2), id: 'new' }); });
    const ink = readRecognitionInk(source), addedInk = readRecognitionInk(added);
    out.added = { regions: summary(added), read: readMathAnnotation(added).status,
      sameInk: mathJson(added).regions.every((r, i) => r.strokes.every((s, k) => JSON.stringify(addedInk[s]) === JSON.stringify(ink[regions[i].strokes[k]]))),
      digests: readMathAnnotation(added).regions.map(r => r.digest).join() === readMathAnnotation(source).regions.map(r => r.digest).join() };
    // Reordered strokes: outside a region, then inside one. The region keeps its own order.
    out.reordered = summary(edit(s => { s.push(s.shift()); }));
    out.swapped = summary(edit(s => { [s[1], s[2]] = [s[2], s[1]]; }));
    // A region whose strokes are all deleted goes; with the last region, the annotation goes.
    out.regionGone = summary(edit(s => { s.splice(3, 2); }));
    const emptied = edit(s => { s.length = 0; });
    out.emptied = [readMathAnnotation(emptied).status, keptOthers(emptied)];
    // Compact ink drops time and tilt and rounds: every stroke changes, every reading goes.
    out.compact = summary(edit(() => {}, source, { compact: true }));
    // An id found twice names no source stroke.
    out.duplicateId = summary(edit(s => { s.push(structuredClone(s[1])); }));

    // Save and reopen: the remapped regions read back, and every channel of every stroke is kept.
    const channels = ({ points, pressure, time, tilt }) => ({ points, pressure, time, tilt });
    const reopened = fromInkml(added);
    const back = edit(s => { s.shift(); }, added);
    out.reopen = { same: toInkml(reopened) === added, back: back === source,
      channels: JSON.stringify(reopened.shapes.slice(1).map(channels)) === JSON.stringify(drawn.shapes.map(channels)) };

    // A recognition profile is invalidated while the regions are remapped.
    const profiled = source.replace(others, others + '<annotation type="inkcommons-profile" encoding="application/json">{"version":1,"traceIds":[],"truthSpans":[],"recognition":null}</annotation>');
    const profiledAdded = edit(s => { s.unshift({ ...stroke('new', 100, 2), id: 'new' }); }, profiled);
    out.profiled = [summary(profiledAdded), readInkmlAnnotations(profiledAdded).profile?.recognition, readInkmlAnnotations(profiledAdded).source];

    // Later and malformed annotations: kept byte for byte when nothing changes, else the save is refused.
    const later = source.replace(escape('{"version":1,'), escape('{"version":2,'));
    const malformed = source.replace(escape('"strokes":[4,3]'), escape('"strokes":[4,1]'));
    out.unreadable = [later, malformed].map(s => [readMathAnnotation(s).status, toInkml(fromInkml(s)) === s,
      throws(() => edit(sh => { sh.splice(0, 1); }, s)), editor.drawingContent(s)]);

    // Hand-offs opened before an edit are rejected after it, however the host's revision moves.
    const doc = (s, revision) => ({ document: 'note-1', revision, source: s });
    const handoffs = new FormulaHandoffs();
    const before = () => handoffs.open(doc(source, 'r1'), { strokes: [1, 2] });
    out.stale = {
      revision: handoffs.complete(before().id, 'x', doc(added, 'r2')).reason,
      moved: handoffs.complete(before().id, 'x', doc(added, 'r1')).reason,          // same revision: the strokes are not a region any more
      ink: handoffs.complete(before().id, 'x', doc(inside, 'r1')).reason,           // same revision, same ordinals, other ink
      gone: handoffs.complete(before().id, 'x', doc(emptied, 'r1')).reason,
    };
    const fresh = handoffs.open(doc(added, 'r2'), { strokes: [2, 3] });
    const done = handoffs.complete(fresh.id, 'x', doc(added, 'r2'));
    out.fresh = [done.status, done.formula.symbols[0].ink.map(r => r.trace).join(' '), throws(() => handoffs.open(doc(inside, 'r3'), { strokes: [1, 2] }))];

    // The ordinal timeline (X and Y only) remaps by trace element; a later annotation is kept as written.
    const xy = (math) => `<ink xmlns="http://www.w3.org/2003/InkML">${math}<traceFormat><channel name="X" type="decimal"/><channel name="Y" type="decimal"/></traceFormat>` +
      '<trace>0 0, 1 1</trace><trace>10 0, 11 1</trace><trace>20 0, 21 1</trace><trace>30 0, 31 1</trace></ink>';
    const timed = xy(annotation([{ strokes: [1, 2], truth: null, result: result('x', [2, 2]) }, { strokes: [3], truth: null, result: result('y', [2]) }]));
    const timeline = change => { const t = new InkTimeline(timed); change(t); return t.write(); };
    const appended = timeline(t => t.append('40 0, 41 1'));
    out.timeline = {
      removed: summary(timeline(t => t.remove(0))),
      changed: summary(timeline(t => t.setPoints(1, '15 5, 16 6'))),
      moved: summary(timeline(t => t.move(0, 1))),
      regionGone: summary(timeline(t => t.remove(3))),
      appended: [appended.includes(annotation([{ strokes: [1, 2], truth: null, result: result('x', [2, 2]) }, { strokes: [3], truth: null, result: result('y', [2]) }])), summary(appended)],
      noop: timeline(() => {}) === timed,
    };
    const laterTimed = timed.replace(escape('{"version":1,'), escape('{"version":2,'));
    const malformedTimed = timed.replace(escape('"strokes":[3]'), escape('"strokes":[2]'));
    // Later and malformed annotations: the timeline refuses to open, so it can neither reorder nor change traces.
    out.timeline.refused = [laterTimed, malformedTimed].map(s => [readMathAnnotation(s).status, throws(() => new InkTimeline(s)), editor.drawingContent(s)]);

    // Removing time changes the ink: readings go, strokes stay.
    const flat = await editor.flattenInkTiming(source);
    out.flattened = [summary(flat), readRecognitionInk(flat).length, keptOthers(flat)];
    // Removing time from a later or malformed annotation's ink is refused; untimed ink comes back as it is.
    out.flattenRefused = [await editor.flattenInkTiming(later), await editor.flattenInkTiming(malformed), await editor.flattenInkTiming(laterTimed) === laterTimed];
    return out;
  });

  const A = ['1 2', 'x', 'x'], B = ['4 3', 'y', null], C = ['5', '\\later', null];
  assert.deepEqual(report.source, [A, B, C]);
  assert.equal(report.status, 'read');
  assert.deepEqual(report.unchanged, [true, true, 'present']);
  assert.deepEqual(report.inside, { regions: [['1 2', null, null], B, C], others: true, kept: true, read: 'read' });
  assert.deepEqual(report.recoloured, [A, B, C], 'brushes are not ink');
  assert.deepEqual(report.deleted, [['1', null, null], ['3 2', 'y', null], ['4', '\\later', null]]);
  assert.deepEqual(report.added, { regions: [['2 3', 'x', 'x'], ['5 4', 'y', null], ['6', '\\later', null]], read: 'read', sameInk: true, digests: true });
  assert.deepEqual(report.reordered, [['0 1', 'x', 'x'], ['3 2', 'y', null], ['4', '\\later', null]]);
  assert.deepEqual(report.swapped, [['2 1', 'x', 'x'], B, C]);
  assert.deepEqual(report.regionGone, [A, ['3', '\\later', null]]);
  assert.deepEqual(report.emptied, ['absent', true]);
  assert.deepEqual(report.compact, [['1 2', null, null], ['4 3', null, null], ['5', null, null]]);
  assert.deepEqual(report.duplicateId, [['2', null, null], B, C]);
  assert.deepEqual(report.reopen, { same: true, back: true, channels: true });
  assert.deepEqual(report.profiled, [[['2 3', 'x', 'x'], ['5 4', 'y', null], ['6', '\\later', null]], null, 'synthetic example']);
  assert.deepEqual(report.unreadable, [['unsupported', true, true, 'unsupported'], ['invalid', true, true, 'unsupported']]);
  assert.deepEqual(report.stale, { revision: 'revision', moved: 'region', ink: 'ink', gone: 'region' });
  assert.deepEqual(report.fresh, ['accepted', '2 3', true]);
  assert.deepEqual(report.timeline, {
    removed: [['0 1', 'x', null], ['2', 'y', null]],
    changed: [['1 2', null, null], ['3', 'y', null]],
    moved: [['0 2', 'x', null], ['3', 'y', null]],
    regionGone: [['1 2', 'x', null]],
    appended: [true, [['1 2', 'x', null], ['3', 'y', null]]],
    noop: true,
    refused: [['unsupported', true, 'unsupported'], ['invalid', true, 'unsupported']],
  });
  assert.deepEqual(report.flattened, [[['1 2', null, null], ['4 3', null, null], ['5', null, null]], 6, true]);
  assert.deepEqual(report.flattenRefused, [null, null, true]);
  console.log('Maths regions across ink edits: remapped ordinals, discarded readings, refused unreadable annotations: OK');
} finally {
  await browser.close();
}

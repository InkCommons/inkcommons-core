import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { checkMathResult, isMathResult, mathVocabularyLabels, supportsMathVocabulary, MATH_VOCABULARIES } from '../dist/index.js';

const fixture = file => readFile('tests/fixtures/math/' + file, 'utf8');

// Result format and vocabulary are checked separately.
const v1 = mathVocabularyLabels('inkcommons-math/1'), v2 = mathVocabularyLabels('inkcommons-math/2');
assert.equal(v1.length, 118);
assert.equal(v2.length, 182);
assert.deepEqual(v2.slice(0, 118), v1);
assert.equal(new Set(v2).size, 182);
assert.deepEqual(MATH_VOCABULARIES, ['inkcommons-math/1', 'inkcommons-math/2']);
assert.ok(supportsMathVocabulary('inkcommons-math/1', ['inkcommons-math/2']), 'a v1 result is a valid v2 result');
assert.ok(!supportsMathVocabulary('inkcommons-math/2', ['inkcommons-math/1']));
assert.ok(!supportsMathVocabulary('inkcommons-math/9'));

const example = JSON.parse(await fixture('math-result.v1.json'));
const counts = [14, 9, 4, 4, 5, 1];
assert.ok(isMathResult(example, counts));
assert.equal(checkMathResult(example, counts, ['inkcommons-math/2']), 'valid');
assert.equal(checkMathResult(example, [14, 9, 4, 4, 5]), 'invalid', 'ink outside the input');
assert.equal(checkMathResult(example, [14, 9, 4, 4, 5, 2]), 'invalid', 'a final snapshot accounts for every point');
assert.equal(checkMathResult({ ...example, partial: true }, [14, 9, 4, 4, 5, 2]), 'valid');
const relabel = (vocabulary, label) => {
  const copy = structuredClone(example);
  copy.vocabulary = vocabulary;
  copy.candidates[0].symbols[0].label = label;
  return copy;
};
assert.equal(checkMathResult(relabel('inkcommons-math/1', '\\overrightarrow'), counts), 'invalid', 'a v2 label in a v1 result');
assert.equal(checkMathResult(relabel('inkcommons-math/2', '\\overrightarrow'), counts), 'valid');
assert.equal(checkMathResult(relabel('inkcommons-math/2', '\\overrightarrow'), counts, ['inkcommons-math/1']), 'unsupported-vocabulary');
assert.equal(checkMathResult(relabel('inkcommons-math/9', '\\later'), counts), 'unsupported-vocabulary', 'never mapped to a known label');
assert.equal(checkMathResult(relabel('inkcommons-math/1', '\\later'), counts), 'invalid');
for (const mutate of [
  r => r.kind = 'text', r => r.version = 2, r => delete r.vocabulary, r => r.vocabulary = '', r => r.extra = 1,
  r => r.candidates.reverse(), r => r.candidates[0].score = 1.5, r => r.candidates[0].symbols = [],
  r => r.candidates[0].relations.pop(), r => r.candidates[0].relations[0].relation = 'Over',
  r => r.candidates[0].relations[2] = { parent: 3, child: 2, relation: 'Right' },
  r => r.candidates[0].relations[1].child = 1,
  r => r.candidates[0].symbols[1].ink[0] = { stroke: 0, start: 13, end: 14 },
  r => r.candidates[0].unassigned[0] = { stroke: 4, start: 4, end: 5 },
  r => r.candidates[0].symbols[0].alternatives[0].score = 0.99,
  r => r.candidates[0].symbols[0].alternatives[0].label = 'x',
  r => r.candidates[0].symbols[0].alternatives.push({ label: '\\times', score: 0.01 }),
  r => r.candidates[0].latex = ' ', r => r.candidates[0].mathml = '<math>',
]) {
  const copy = structuredClone(example);
  mutate(copy);
  assert.equal(checkMathResult(copy, counts), 'invalid', String(mutate));
}

const bundle = await build({ stdin: { contents: `
  import * as core from './dist/index.js';
  window.core = core;
`, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife' });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const xml = await fixture('regions.inkml');
  const report = await page.evaluate(xml => {
    const { readMathAnnotation, updateMathRegions, readRecognitionInk, readInkmlAnnotations, FormulaHandoffs, isEditedFormula, isMathResult } = core;
    const A = [0, 1, 2, 3], B = [4, 5, 6, 7], V = [9, 10], N = [11, 12, 13], X = [14];
    const out = {};
    const parse = s => new DOMParser().parseFromString(s, 'application/xml').documentElement;
    const mathJson = s => JSON.parse([...parse(s).children].find(el => el.getAttribute('type') === 'inkcommons-math')?.textContent ?? 'null');
    // Everything except the maths annotation, as text: traces, formats and other annotations.
    const rest = s => s.replace(/<annotation type="inkcommons-math"[\s\S]*?<\/annotation>/, '');

    const read = readMathAnnotation(xml);
    out.status = read.status;
    out.regions = read.regions.map(r => ({ strokes: r.strokes, supported: r.supported, vocabulary: r.vocabulary,
      latex: r.result?.candidates[0].latex ?? null, truth: r.truth?.latex ?? null, traceIds: r.traceIds }));
    out.digests = new Set(read.regions.map(r => r.digest)).size;
    const v1only = readMathAnnotation(xml, { vocabularies: ['inkcommons-math/1'] });
    out.v1only = v1only.regions.map(r => [r.supported, r.vocabulary, r.result === null]);
    out.v2only = readMathAnnotation(xml, { vocabularies: ['inkcommons-math/2'] }).regions.map(r => r.supported);

    // Round trip: discard and restore one result. Other regions, traces and annotations are unchanged.
    const ink = JSON.stringify(readRecognitionInk(xml));
    const discarded = updateMathRegions(xml, [{ strokes: A, result: null }]);
    const restored = updateMathRegions(discarded, [{ strokes: A, result: read.regions[0].result }]);
    out.roundTrip = {
      rest: rest(discarded) === rest(xml) && rest(restored) === rest(xml),
      ink: JSON.stringify(readRecognitionInk(restored)) === ink,
      discardedA: readMathAnnotation(discarded).regions[0].result === null && readMathAnnotation(discarded).regions[0].truth !== null,
      others: JSON.stringify(mathJson(discarded).regions.slice(1)) === JSON.stringify(mathJson(xml).regions.slice(1)),
      restored: JSON.stringify(mathJson(restored)) === JSON.stringify(mathJson(xml)),
      unchanged: updateMathRegions(xml, [{ strokes: B, result: read.regions[1].result }]) === xml && updateMathRegions(xml, []) === xml,
      plain: readInkmlAnnotations(restored).source,
      digests: readMathAnnotation(restored).regions.map(r => r.digest).join() === read.regions.map(r => r.digest).join(),
    };
    // A v1-only reader that writes another region keeps the v2 and later regions exactly.
    const v1write = updateMathRegions(xml, [{ strokes: B, result: null }]);
    out.keepsUnsupported = JSON.stringify(mathJson(v1write).regions.slice(2)) === JSON.stringify(mathJson(xml).regions.slice(2));

    const throws = f => { try { f(); return false; } catch { return true; } };
    const partial = { ...read.regions[1].result, partial: true };
    out.refused = [
      throws(() => updateMathRegions(xml, [{ strokes: [3, 8], result: null }])),          // shares stroke 3 with A
      throws(() => updateMathRegions(xml, [{ strokes: [99], result: null }])),
      throws(() => updateMathRegions(xml, [{ strokes: B, result: partial }])),
      throws(() => updateMathRegions(xml, [{ strokes: [8], result: read.regions[1].result }])), // four strokes of ink for one
      throws(() => updateMathRegions(xml, [{ strokes: [5, 4, 6, 7], remove: true }])),      // order is identity
      throws(() => updateMathRegions(xml, [{ strokes: B, result: null, extra: 1 }])),
    ];
    const later = xml.replace('{"version": 1,', '{"version": 2,');
    out.later = [readMathAnnotation(later).status, throws(() => updateMathRegions(later, [{ strokes: [8], result: null }]))];
    const twice = xml.replace('<annotation type="source">', '<annotation type="inkcommons-math" encoding="application/json">{"version":1,"regions":[]}</annotation><annotation type="source">');
    out.duplicate = readMathAnnotation(twice).status;
    out.unknownField = readMathAnnotation(xml.replace('"truth":null', '"truth":null,"name":"x"')).status;

    // A new region on stroke 8, then removed. Without an annotation, the source comes back byte for byte.
    const one = { kind: 'math', version: 1, vocabulary: 'inkcommons-math/1', partial: false, model: { id: 'example/math', version: '0.1.0' },
      candidates: [{ score: 0.5, symbols: [{ label: '-', score: 0.5, ink: [{ stroke: 0, start: 0, end: 2 }], alternatives: [] }], relations: [],
        latex: '-', mathml: '<math xmlns="http://www.w3.org/1998/Math/MathML"><mo data-symbol="0">-</mo></math>', unassigned: [] }] };
    const added = updateMathRegions(xml, [{ strokes: [8], result: one }]);
    out.added = readMathAnnotation(added).regions.map(r => r.strokes.join(' '));
    const bare = rest(xml);
    const withRegion = updateMathRegions(bare, [{ strokes: [8], result: one }]);
    out.bare = [readMathAnnotation(bare).status, readMathAnnotation(withRegion).regions.length,
      updateMathRegions(withRegion, [{ strokes: [8], remove: true }]) === bare, rest(withRegion) === bare];

    // Hand-offs: two occurrences of the same LaTeX, each bound to its own strokes and revision.
    const doc = (source, revision = 'r1', document = 'note-1') => ({ document, revision, source });
    const handoffs = new FormulaHandoffs();
    const a = handoffs.open(doc(xml), { strokes: A });
    const b = handoffs.open(doc(xml), { strokes: B });
    const done = handoffs.complete(b.id, 'a + b', doc(xml));
    out.identical = { latex: [a.latex, b.latex], digests: a.digest !== b.digest, done: done.status, origin: done.formula.origin,
      traces: done.formula.symbols.map(s => s.ink.map(r => r.trace).join(' ')), aStill: handoffs.check(a.id, doc(xml)),
      again: handoffs.complete(b.id, 'a + b', doc(xml)).reason, edited: isEditedFormula(done.formula),
      notSnapshot: isMathResult(done.formula, [3, 2, 2, 3]) };
    const aDone = handoffs.complete(a.id, 'a + b', doc(xml));
    out.identical.aTraces = aDone.formula.symbols.map(s => s.ink.map(r => r.trace).join(' '));

    const reject = (setup, current) => { const h = handoffs.open(doc(xml), { strokes: A }); setup?.(h); return handoffs.complete(h.id, 'a + b', current ?? doc(xml)).reason ?? 'accepted'; };
    const edited = xml.replace('<trace>0 0 0 0.5, 1 1 10 0.6, 2 2 20 0.7</trace>', '<trace>0 0 0 0.5, 1 1 10 0.6, 2 3 20 0.7</trace>');
    const pressure = xml.replace('<trace>0 0 0 0.5, 1 1 10 0.6, 2 2 20 0.7</trace>', '<trace>0 0 0 0.5, 1 1 10 0.6, 2 2 20 0.8</trace>');
    const deleted = updateMathRegions(xml, [{ strokes: A, remove: true }]);
    out.stale = {
      cancelled: reject(h => handoffs.cancel(h.id)),
      closed: reject(() => handoffs.cancelDocument('note-1')),
      document: reject(null, doc(xml, 'r1', 'note-2')),
      revision: reject(null, doc(edited, 'r2')),
      undo: reject(null, doc(xml, 'r3')),           // ink restored by undo, revision moved on
      region: reject(null, doc(deleted)),
      ink: reject(null, doc(edited)),
      pressure: reject(null, doc(pressure)),        // every channel counts, not only X and Y
      empty: reject(null, doc(xml)) && handoffs.complete(handoffs.open(doc(xml), { strokes: A }).id, '  ', doc(xml)).reason,
      unknown: handoffs.complete('formula-999', 'a + b', doc(xml)).reason,
      untouchedRegion: reject(null, updateMathRegions(xml, [{ strokes: B, result: null }]) && doc(updateMathRegions(xml, [{ strokes: B, result: null }]))),
    };
    const first = handoffs.open(doc(xml), { strokes: A });
    handoffs.open(doc(xml), { strokes: A });
    out.stale.superseded = handoffs.complete(first.id, 'a + b', doc(xml)).reason;
    const other = handoffs.open(doc(xml), { strokes: B });
    handoffs.open(doc(xml, 'r1', 'note-2'), { strokes: A });
    out.stale.otherDocument = handoffs.check(other.id, doc(xml));

    // Corrections and structural edits.
    const corrected = handoffs.open(doc(xml), { strokes: A, corrections: [{ symbol: 2, label: '6' }], latex: 'a + 6' });
    const sameAsCorrected = handoffs.complete(corrected.id, 'a + 6', doc(xml)).formula;
    const structural = handoffs.open(doc(xml), { strokes: A, corrections: [{ symbol: 2, label: '6' }], latex: 'a + 6' });
    const changed = handoffs.complete(structural.id, '\\frac { a } { 6 }', doc(xml)).formula;
    const spaced = handoffs.open(doc(xml), { strokes: A });
    const sameLayout = (x, y) => x.replace(/\s+/g, '') === y.replace(/\s+/g, '');
    const respelled = handoffs.complete(spaced.id, 'a+b', doc(xml), { sameLayout }).formula;
    const plain = handoffs.complete(handoffs.open(doc(xml), { strokes: A }).id, 'a+b', doc(xml)).formula;
    out.edits = {
      corrected: [corrected.latex, corrected.corrections.length, sameAsCorrected.origin, sameAsCorrected.symbols.map(s => s.label).join(' '),
        sameAsCorrected.symbols[2].ink.map(r => r.trace).join()],
      structural: [changed.origin, changed.symbols.length, changed.latex, changed.from.latex],
      respelled: [respelled.origin, respelled.symbols.length], plain: [plain.origin, plain.symbols.length],
      noop: handoffs.open(doc(xml), { strokes: A, corrections: [{ symbol: 2, label: 'b' }] }).corrections.length,
      vector: handoffs.open(doc(xml), { strokes: V, corrections: [{ symbol: 0, label: '\\overline' }], latex: '\\overline { u }' }).vocabulary,
      norm: handoffs.open(doc(xml), { strokes: N }).latex,
      refused: [
        throws(() => handoffs.open(doc(xml), { strokes: A, corrections: [{ symbol: 2, label: '6' }] })),            // no rebuilt LaTeX
        throws(() => handoffs.open(doc(xml), { strokes: A, corrections: [{ symbol: 0, label: '\\overrightarrow' }], latex: 'x' })), // v2 label, v1 result
        throws(() => handoffs.open(doc(xml), { strokes: A, corrections: [{ symbol: 3, label: 'c' }], latex: 'x' })),
        throws(() => handoffs.open(doc(xml), { strokes: A, latex: 'a + c' })),
        throws(() => handoffs.open(doc(xml), { strokes: A, candidate: 1 })),
        throws(() => handoffs.open(doc(xml), { strokes: X })),                                                       // later vocabulary
        throws(() => handoffs.open(doc(xml), { strokes: [8] })),
        throws(() => new FormulaHandoffs({ vocabularies: ['inkcommons-math/1'] }).open(doc(xml), { strokes: V })),
        throws(() => updateMathRegions(xml, [{ strokes: A, result: changed }])),                                     // an edit is not a snapshot
      ],
    };
    // Accepting never changes the ink: the host writes the LaTeX where it belongs.
    out.inkUntouched = JSON.stringify(readRecognitionInk(xml)) === ink && readMathAnnotation(xml).regions.length === 5;

    // Save and reopen: the identity survives, a hand-off from the closed session does not.
    const session = new FormulaHandoffs();
    const before = session.open(doc(xml), { strokes: B });
    const saved = updateMathRegions(xml, [{ strokes: [8], result: one }]);
    session.cancelDocument('note-1');
    const reopened = new FormulaHandoffs();
    const after = reopened.open(doc(saved, 'r9'), { strokes: B });
    out.reopen = [session.complete(before.id, 'a + b', doc(saved, 'r9')).reason, after.digest === before.digest,
      reopened.complete(after.id, 'a + b', doc(saved, 'r9')).status, reopened.check(before.id, doc(saved, 'r9'))];
    // An ink edit regenerates traces: regions follow their strokes. This source is not writer output:
    // its times are rebased to each stroke on writing, so every stroke changes and every reading goes.
    const profiled = xml.replace('<annotation type="source">', '<annotation type="inkcommons-profile" encoding="application/json">{"version":1,"traceIds":[],"truthSpans":[],"recognition":null}</annotation><annotation type="source">');
    const drawing = core.fromInkml(profiled);
    const shorter = structuredClone(drawing);
    shorter.shapes.splice(0, 1);
    const regenerated = core.toInkml(shorter, { original: drawing });
    out.regenerate = [core.toInkml(drawing) === profiled, mathJson(regenerated).regions.map(r => [r.strokes.join(' '), r.truth, r.result])];
    return out;
  }, xml);

  assert.equal(report.status, 'read');
  assert.deepEqual(report.regions.map(r => [r.strokes.join(' '), r.supported, r.vocabulary, r.latex, r.truth]), [
    ['0 1 2 3', true, 'inkcommons-math/1', 'a + b', 'a + b'],
    ['4 5 6 7', true, 'inkcommons-math/1', 'a + b', null],
    ['9 10', true, 'inkcommons-math/2', '\\vec { u }', null],
    ['11 12 13', true, 'inkcommons-math/2', '\\lVert u \\rVert', null],
    ['14', false, 'inkcommons-math/9', null, null],
  ]);
  assert.deepEqual(report.regions[2].traceIds, ['arrow', null]);
  assert.equal(report.digests, 5);
  assert.deepEqual(report.v1only, [[true, 'inkcommons-math/1', false], [true, 'inkcommons-math/1', false],
    [false, 'inkcommons-math/2', true], [false, 'inkcommons-math/2', true], [false, 'inkcommons-math/9', true]]);
  assert.deepEqual(report.v2only, [true, true, true, true, false]);
  assert.deepEqual(report.roundTrip, { rest: true, ink: true, discardedA: true, others: true, restored: true, unchanged: true, plain: 'synthetic example', digests: true });
  assert.ok(report.keepsUnsupported);
  assert.deepEqual(report.refused, [true, true, true, true, true, true]);
  assert.deepEqual(report.later, ['unsupported', true]);
  assert.equal(report.duplicate, 'invalid');
  assert.equal(report.unknownField, 'invalid');
  assert.deepEqual(report.added, ['0 1 2 3', '4 5 6 7', '9 10', '11 12 13', '14', '8']);
  assert.deepEqual(report.bare, ['absent', 1, true, true]);
  assert.deepEqual(report.identical, {
    latex: ['a + b', 'a + b'], digests: true, done: 'accepted', origin: 'recognition', traces: ['4', '5 6', '7'],
    aStill: null, again: 'settled', edited: true, notSnapshot: false, aTraces: ['0', '1 2', '3'],
  });
  assert.deepEqual(report.stale, {
    cancelled: 'cancelled', closed: 'cancelled', document: 'document', revision: 'revision', undo: 'revision',
    region: 'region', ink: 'ink', pressure: 'ink', empty: 'empty', unknown: 'unknown', untouchedRegion: 'accepted',
    superseded: 'superseded', otherDocument: null,
  });
  assert.deepEqual(report.edits, {
    corrected: ['a + 6', 1, 'corrected', 'a + 6', '3'],
    structural: ['edited', 0, '\\frac { a } { 6 }', 'a + 6'],
    respelled: ['recognition', 3], plain: ['edited', 0], noop: 0,
    vector: 'inkcommons-math/2', norm: '\\lVert u \\rVert',
    refused: [true, true, true, true, true, true, true, true, true],
  });
  assert.ok(report.inkUntouched);
  assert.deepEqual(report.regenerate, [true, [['0 1 2', null, null], ['3 4 5 6', null, null], ['8 9', null, null], ['10 11 12', null, null], ['13', null, null]]]);
  assert.deepEqual(report.reopen, ['cancelled', true, 'accepted', 'unknown']);
  console.log('Maths regions: vocabularies v1 and v2 apart from the format, round trip, revisioned hand-offs: OK');
} finally {
  await browser.close();
}

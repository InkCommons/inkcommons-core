# InkCommons Core

Shared, experimental browser-oriented drawing and handwriting components, licensed under MIT. Applications provide their own storage, note integration, lifecycle, and permissions.

The main entry exports an InkML codec for freehand strokes. The `@inkcommons/core/editor` entry exports the drawing editor, SVG and InkML handling, and timing flattening. Applications can load `@inkcommons/core/editor/styles.css` and `@inkcommons/core/editor/timeline.css` in an isolated editor surface. A host that opens the editor in its own page loads `@inkcommons/core/editor/host.css` instead (see "Embedding in a host page").

The full InkML serializer supports coordinates, optional pressure, stroke-local timing, tilt and session offsets. Compact serialization drops timing and tilt. The parser normalizes some device coordinates and pressure and does not preserve all InkML constructs; do not treat it as a lossless editor for arbitrary InkML. The model and API are experimental. The codec and editor currently use separate models; the stroke codec must not be used to rewrite a composite drawing. The editor accepts an optional abort signal.

Third-party license terms are in `THIRD-PARTY-LICENSES`.

## InkML recognition profile v1

The main, editor and host entries expose the [annotation profile](https://github.com/InkCommons/inkcommons-recognition/blob/main/docs/spec/inkml-profile.md) and [recognition result](https://github.com/InkCommons/inkcommons-recognition/blob/main/docs/spec/recognition-result.md) types. Use the XML APIs in a browser to keep the original ink, including groups, IDs, numeric precision and unknown annotations.

```ts
import { readInkmlAnnotations, readRecognitionInk, updateInkmlProfile, type Recognizer } from '@inkcommons/core';

async function recognize(source: string, backend: Recognizer) {
  const { language } = readInkmlAnnotations(source);
  const ink = readRecognitionInk(source);
  const recognition = await backend.recognize(ink, { languages: language ? [language] : undefined });
  return updateInkmlProfile(source, { recognition });
}
```

The host supplies the backend and applies the returned XML only if the request and input revision are still current. Each partial or final snapshot replaces the whole result. A final ends the request. Pass `{ recognition: null }` to discard it. Use `isRecognitionResult(value, ink.map(stroke => stroke.length))` to validate a snapshot independently.

- `readInkmlAnnotations` returns the valid document-level plain fields and an optional validated `profile`. Seeds stay decimal strings. Character offsets count Unicode scalars. All ranges are half-open.
- `readRecognitionInk` reads original explicit numeric samples in physical trace order, with X/Y and optional raw T/F. It supports nested groups and local channel contexts. Unsupported encodings, including differences, wildcards and intermittent channels, cannot supply profile links.
- `updateInkmlProfile` creates a profile on compatible ink or patches only the requested annotations. It rejects ambiguous or invalid profiles and out-of-bounds links. Changing truth clears its spans unless you supply verified replacements. Set a plain field to `null` to remove it.
- `toInkml(fromInkml(source))` retains profiled XML. For a cloned drawing use `toInkml(copy, { original })`, where `original` is the imported drawing. Saving changed strokes, converting to compact ink, editing the timeline or removing timing clears recognition and truth spans and rebuilds trace IDs. Review truth and provenance after edits. Local annotations that cannot transfer safely prevent stroke regeneration. The editor still limits drawing edits to sources it can preserve.

## Build

Run `npm ci` and `npm run build`. With Playwright Chromium installed, run `npm run test:browser` for the injected-storage smoke test. The package exports bundled JavaScript and type declarations; import the editor only in a browser host. The exported styles must be installed by the host. For hosts that manage persistence, `@inkcommons/core/editor/host` is a host-only editor build with no browser-storage fallback. Pass an `EditorStorage` implementation in the editor options to persist pressure preferences and explicitly remembered signatures. The existing `@inkcommons/core/editor` entry retains its standalone browser-storage behavior.

The optional editor can grow its canvas in all directions and accepts a grid spacing in drawing units, used for the snap and the default squares. Coordinate-preserving InkML import is opt-in; callers must still validate an input profile before rewriting it. For practical safety, expandable coordinates are limited to ±100,000 drawing units.

### Highlighter strokes

Highlighter strokes (`highlight: true`) are composited below the ink, whatever their place in `shapes`: while they are drawn, once saved, in `pictureSvg`, `toSvg`, the PNG and PDF exports and the previews of `drawingSvg`. Each goes down to just above the last picture, Mermaid diagram, kept SVG part or filled shape before it, so it never disappears under what it marks. Highlighter strokes keep their order among themselves; every other shape keeps its order. `compositeOrder(shapes)` returns that order. The stored order in `shapes` is the order of drawing and is not changed.

- An SVG written now lists the highlighter strokes first in its body. An SVG written before, with the shapes in stored order, still opens for editing (`isWriterSvg`) and is previewed in the new order; once edited it is saved in the new order.
- InkML marks a highlighter trace with the brush property `highlighter` set to `true`. Ink without highlighter strokes is written as before. Older ink did not keep the mark: its highlighter strokes open as translucent pen strokes in trace order.
- With a pen and the pressure setting on, a highlighter stroke's width follows the pressure, as a pen stroke's does (DRAW-023).

### Embedding in a host page

- **Styles.** Load `@inkcommons/core/editor/host.css` only (not `styles.css` nor `timeline.css`). It is generated from both at build time with every rule confined to the editor's own elements: each dialog the editor adds to the page has the class `ic-editor`, and every selector matches only that element or what it contains. The page's `html`, `body`, buttons, inputs and focus ring are left alone; the build fails if a selector could match anything else. The theme variables (`--accent`, `--surface`, `--border`…) are set on `.ic-editor`, which a host may override; the editor follows `data-theme="dark"`/`"light"` on the root element, otherwise the system's colour scheme.
- **Language.** Pass `locale: 'en' | 'fr' | 'zh'` (or a tag such as `fr-CA`) to `editDrawing`/`editDrawingResult`, or call `setEditorLocale(tag)` once. Nothing is stored and the page's `lang` is not changed; the editor's dialog carries its own `lang`. A language the editor does not have changes nothing; without the option the editor keeps its language (English unless set).
- **Paper.** `paper` (the host's default, shown when a drawing has none), `papers: standardPapers()` (the paper menu) and `onPaperChange` (called when the user keeps a drawing with another paper). A host that keeps one paper per vault stores the `Paper` object as JSON, reads it back with `normalizePaper`, and decides in `onPaperChange` whether the choice becomes the vault's.
- **Preferences.** With `@inkcommons/core/editor/host`, pass an `EditorStorage` to keep the pressure choice of the sketch bar.
- **Pen pressure.** A pen whose browser reports it as a mouse (WebKit on macOS with a pen tablet) records pressure and tilt like a pen as soon as a stroke's pressure takes a value other than 0, 0.5 and 1, the constants of a mouse; until then they are kept aside, so the stroke gets them from its first point. A real mouse records neither.

```ts
import { editDrawing, standardPapers, normalizePaper } from '@inkcommons/core/editor/host';
import '@inkcommons/core/editor/host.css';

const text = await editDrawing(host, source, {
  locale: appLanguage, storage, paper: normalizePaper(vault.paper), papers: standardPapers(),
  onPaperChange: (paper) => { vault.paper = paper; },
});
```

### Paper backgrounds

The editor draws a writing paper behind the drawing: `blank`, `squares`, `ruled`, `seyes` (French "grands carreaux": main squares crossed by three thin lines) or `dots`. A paper is `{ kind, spacing?, margin? }` in drawing units. `standardPaper(kind, { spacingMm, margin })` builds the usual ones: 5 mm squares and dots, 8 mm ruled lines and Seyès squares, and a margin line four squares or lines from the origin. The ruling is anchored at the drawing origin, so it stays in place when the canvas grows.

```ts
import { editDrawing, paperSvg, standardPaper, standardPapers } from '@inkcommons/core/editor';

const paper = standardPaper('seyes', { margin: true });
const text = await editDrawing(host, source, { paper, papers: standardPapers(), onPaperChange: chosen => remember(chosen) });
// In a preview: an <svg> with the drawing's viewBox, under the ink.
layer.innerHTML = paperSvg(paper, { x, y, width, height }, { id: 'unique-pattern-id' });
```

- `paper` is the host's paper, shown when the drawing has none of its own. Without it, `gridVisible` keeps its meaning: squares at `gridSpacing`, or blank paper.
- `papers` lists the choices of the paper menu, which replaces the grid button in the toolbar and appears in the sketch bar. The G key shows or hides the paper.
- The paper is presentation only. It is never part of the ink, of `pictureSvg`, of the digest or of the PNG, PDF and SVG exports. `paperSvg` draws lines without a background, with the classes `ic-paper-line`, `ic-paper-major`, `ic-paper-dot` and `ic-paper-margin` for hosts that restyle them.
- An SVG drawing keeps a chosen paper as the optional `paper` field of its editable metadata. InkML cannot hold it and is written unchanged; `onPaperChange` is called once, when the user keeps the drawing with another paper than at opening, so the host can remember it.

### Notebook rulings

`@inkcommons/core/rulings`, also available as the `rulings` namespace of the main entry, is a catalogue of school notebook rulings. It covers French Seyès at 3, 2.5 and 2 mm interlines, small squares and lined paper; the German Lineaturen 1 to 4, 27 and 28; Italian rulings A, B and C and squares; Spanish double and four-line guides, squares with guide lines and 4 mm squares; Russian slanted, narrow and squared rulings after GOST 12063-89; US primary, wide, college and narrow ruled paper; UK handwriting books and feint rulings; Indian four-, two- and single-line notebooks; sky / grass / earth bands and highlighted paper; calligraphy guide sheets, historical copybooks and pre-writing bands; Chinese, Japanese and Korean character grids and manuscript paper; a Devanagari headline ruling; and Arabic reference lines, right to left. See [docs/rulings.md](docs/rulings.md) for the catalogue with previews and sources, and [docs/trademarks.md](docs/trademarks.md) for the naming review.

Each ruling is a declarative descriptor (`Ruling`). All lengths are in millimetres. A descriptor gives:

- the line families, with offsets in the repeat period, weights, colour roles and dashes;
- tinted bands, vertical and slant guides, character cells, and margins;
- the letter zones (baseline, x-height, ascender, descender);
- the page layout;
- localised names, level, script and direction;
- sources, and the list of dimensions that are approximate.

One geometry (`rulingGeometry`) feeds every output:

- `rulingSvg(ruling, box, { pxPerMm, theme, palette, margin, dys })` returns SVG markup for a host `svg`;
- `drawRuling(ctx, ruling, box, options)` draws on a 2D canvas;
- `rulingPdf(ruling, { page, orientation, pages, mirror, footer, scaleBar, sections })` returns vector PDF bytes at real size.

Palettes: `colour`, `mono`, `high-contrast` and `non-glare`, each in light and dark. The dys options tint every other line and thicken the baseline.

```ts
import { getRuling, rulingSvg, rulingRows, rulingGuides, pxPerMmForXHeight, rulingPdf } from '@inkcommons/core/rulings';

const seyes = getRuling('fr-seyes-2')!;
const pxPerMm = pxPerMmForXHeight(seyes, 24);           // the pad's lowercase height: 24 px
layer.innerHTML = rulingSvg(seyes, { x: 0, y: 0, width, height }, { pxPerMm, theme: 'dark' });
const guides = rulingGuides(seyes, pxPerMm);             // { ruling: 'fr-seyes-2', pxPerMm, pitch, xHeight, ascender, descender }
const pdf = rulingPdf(seyes, { page: 'A4', scaleBar: true }); // blank sheet, no footer unless asked
```

- `rulingRows` gives each writing line's baseline, x-height, ascender and descender positions. Hosts use them to place a tracing model and to record the zone lines the writer saw.
- `rulingGroups()` groups the catalogue by region and orders it by school level, for pickers.
- The existing `Paper` API (`paperSvg`, `standardPaper`) is unchanged.

### Mermaid integration (development)

The drawing editor accepts an optional host `renderMermaid(source, { signal })` capability. It returns `rendered` with a passive standalone SVG and dimensions, or `invalid`, `unsupported`, `cancelled`, or `unavailable`. The host must isolate parsing and rendering from network access before invoking Mermaid; this package does not provide a renderer. The editor validates the SVG again before using it. The supported SVG profile has a finite viewBox and passive vector elements, explicit attributes, and only internal fragment references; styles, active elements, external resources and images are rejected.

A Mermaid object retains its source, stable ID, position, dimensions, optional unrendered draft and last valid preview in the ordered composite SVG. A stale or cancelled render cannot replace that preview. The feature is unavailable unless the host supplies the capability; a synthetic renderer is used by `node tests/mermaid-browser.mjs`. Actual host, native WebView and cross-version compatibility testing are still required.

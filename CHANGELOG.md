# Changelog

## Unreleased

### Fixed

- A pen that WebKit on macOS reports as a mouse records its pressure and tilt: a stroke of a "mouse" whose pressure takes a value other than 0, 0.5 and 1 counts as a pen stroke, from its first point. A real mouse still records neither.
- `dist/styles.css` restyles the whole page (`*`, `html`, `body`, bare buttons, `:root`); hosts that open the editor in their own page now load `host.css`, with every rule confined to the editor.

- Highlighter strokes are drawn below the ink, live while drawing and after, in the editor, the SVG and PNG exports, the PDF and the previews, instead of on top of the ink until sent to the back. `compositeOrder` gives the composite order. See "Highlighter strokes" in the README.

### Added

- Maths regions (`inkcommons-math` annotation of maths result v1) and equation editor hand-offs. See "Maths regions and equation editor hand-offs" in the README.
  - The result format and the symbol vocabulary are checked apart: `checkMathResult`, `isMathResult`, `mathVocabularyLabels`, `supportsMathVocabulary`, with vocabularies `inkcommons-math/1` and `inkcommons-math/2`.
  - `readMathAnnotation` and `updateMathRegions` round-trip v1 and v2 regions side by side, and keep regions in an unsupported vocabulary, other annotations and the traces as written.
  - `FormulaHandoffs` binds a selected or corrected reading to its region's strokes, ink and the document revision, and rejects completions after cancellation, an edit, an undo, a change of document or the region's removal.
  - An accepted equation is an `EditedFormula`, not a snapshot. After a structural edit it links no symbol to ink.
  - Ink edits keep the regions on their strokes: saving an edited drawing with `toInkml(copy, { original })`, the ordinal timeline and removing timing remap trace ordinals when strokes outside a region are added, removed or reordered, and set a region's `result` and `truth` to `null` when one of its strokes is changed or deleted. A region with no stroke left is removed. Strokes are matched by shape `id`. See "Ink edits" in the README.
- Sketch bar widths 0.5 and 1, before 2, 4, 8 and 16, for a fine pen on ruled paper; a sketch still starts at 2. Saved drawings are unchanged.
- `@inkcommons/core/editor/host.css`: the editor's stylesheet for a host page, generated at build time; the build fails on a selector not confined to the editor (class `ic-editor` on each of its dialogs).
- `locale` in the editor and host options, and `setEditorLocale`, `editorLocale`, `EDITOR_LOCALES`: the interface language from the host, without storage.

- A highlighter stroke drawn with a pen follows its pressure, as a pen stroke does.
- `isWriterSvg(source)`: whether an SVG is exactly what `toSvg` writes, now or before highlighters were composited below ink. Hosts that compare `toSvg(fromSvg(source))` with the source to allow editing should use it.
- Rulings: retailer product sheets are marked (`Source.product`) and their values counted as approximate; method names give way to descriptive labels (`cal-ornamental-slanted-*`, `hist-copybook-us-slanted`).
- Rulings, phase 3: character grids, Devanagari and Arabic.
  - China: pinyin four lines, pinyin above 田字格, 田字格 at the 14 mm minimum of GB 40070-2021, composition squares, and the 米字格, 九宫格 and 回宫格 calligraphy grids.
  - Japan: grid notebooks by cells per column, one with a reading (furigana) column, and 20 × 20 manuscript paper after JIS S 5508, written in vertical columns.
  - Korea: square-cell notebooks and 20 × 20 manuscript paper.
  - Devanagari four lines with a thick headline (shirorekha).
  - Arabic, right to left with the margin on the right: a school four-line ruling and naskh and ruqʿah rulings in pen dots.
  - Descriptors gain `cells` (size, cross, diagonal, 3 × 3 and inner-square guides, reading column, fixed count), `writing` and the page layout `side` and `orientation`. Only whole cells are drawn, centred. `rulingGuides` records the cell size.
  - A PDF tracing model on a right-to-left ruling ends at the right margin.
- Rulings, phase 2: calligraphy guide sheets, historical copybooks and pre-writing bands.
  - Calligraphy: Copperplate (English roundhand, 3 : 2 : 3 at 55°), the 19th-century ornamental slanted hand (scale of thirds at 52°), italic, gothic and foundational hands, with broad-pen hands measured in nib widths. Factories (`copperplate`, `ornamentalSlanted`, `italic`, `gothic`, `foundational`) build any size.
  - Historical copybooks: a model line at the top of each printed page, set apart by a rule (`layout.model`).
  - French pre-writing bands at 30, 20 and 10 mm.
  - The slant is adjustable at render time (`slant: 60`).
  - PDFs can carry a tracing model (`trace`): a 1-bit picture placed on each writing line's baseline.
- Notebook rulings (`@inkcommons/core/rulings`, and `rulings` in the main entry): 38 school rulings from France, Germany, Italy, Spain, Russia, the US, the UK and India, plus sky / grass / earth bands and highlighted paper, as declarative descriptors in millimetres with letter zones and sources. One geometry renders them to SVG, Canvas and a dependency-free vector PDF (A4, A5, Letter, Legal; mirrored margins; a 10 cm scale bar; blank by default). Palettes: colour, mono, high contrast and non-glare, in light and dark. Generated catalogue in `docs/rulings.md`; trademark review in `docs/trademarks.md`.
- Paper backgrounds: blank, 5 mm squares, ruled lines, Seyès ruling with an optional margin line, and a dot grid. The editor's grid button becomes a paper menu, also in the sketch bar. The G key still shows or hides the paper.
- `paperSvg`, `standardPaper`, `standardPapers`, `normalizePaper`, `samePaper` and `paperSpacingMm` in the main and editor entries, so hosts can draw the same paper in their previews.
- Editor options `paper`, `papers` and `onPaperChange`. Without `paper`, `gridVisible` keeps choosing squares at `gridSpacing` or blank paper.

### Compatibility

- `toInkml(copy, { original })` keeps the source of a drawing read from ink with an `inkcommons-math` annotation, as it does for a recognition profile: saved unchanged, it is written back byte for byte; saved edited, its annotations are carried and its readable regions remapped. Before, such a source without a profile lost every annotation. Saving edited strokes of a source with a later or malformed `inkcommons-math` annotation is refused, the editor and the ordinal timeline do not open it, and `flattenInkTiming` returns `null` for it. Sources without the annotation are unchanged.
- The stored order of shapes is unchanged; only the order they are drawn in puts highlighter strokes below ink. SVG files written before keep opening for editing; they are previewed with their highlighters below the ink, and saved in that order once edited. Their digest still matches, as it is the digest of the file.
- InkML gains the brush property `highlighter` (`true`) on highlighter traces. Ink without highlighter strokes is written byte for byte as before; other readers ignore the property.
- An SVG drawing stores a chosen paper as an optional `paper` field of its editable drawing metadata, beside the existing `showGrid`. The paper is never drawn into the picture, the digest or the exports. Older SVG files open unchanged; older readers keep the field.
- InkML output is unchanged: the paper is not written into ink files. Hosts that want to remember it use `onPaperChange`.
## 0.3.1

- Add a host-only editor entry with injected storage for pressure preferences and remembered signatures.
- Preserve the existing standalone editor behavior for current hosts.

## [0.3.0] - 2026-12-15

### Added

- Coordinate-preserving ink import and an expandable editor canvas in all directions.
- Configurable editor grid spacing and a color and opacity adjustable highlighter.

## [0.2.1] - 2026-12-15

### Changed

- Publish bundled JavaScript and type declarations for the codec and optional editor.

### Fixed

- Remove editor listeners on close and support host cancellation.

## [0.2.0] - 2026-12-15

### Added

- Shared drawing editor, editable SVG and InkML operations, and timing flattening.

## [0.1.0] - 2026-12-15

### Added

- Experimental InkML stroke codec.

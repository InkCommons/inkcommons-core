# Changelog

## Unreleased

### Added

- Notebook rulings (`@inkcommons/core/rulings`, and `rulings` in the main entry): 38 school rulings from France, Germany, Italy, Spain, Russia, the US, the UK and India, plus sky / grass / earth bands and highlighted paper, as declarative descriptors in millimetres with letter zones and sources. One geometry renders them to SVG, Canvas and a dependency-free vector PDF (A4, A5, Letter, Legal; mirrored margins; a 10 cm scale bar; blank by default). Palettes: colour, mono, high contrast and non-glare, in light and dark. Generated catalogue in `docs/rulings.md`; trademark review in `docs/trademarks.md`.
- Paper backgrounds: blank, 5 mm squares, ruled lines, Seyès ruling with an optional margin line, and a dot grid. The editor's grid button becomes a paper menu, also in the sketch bar. The G key still shows or hides the paper.
- `paperSvg`, `standardPaper`, `standardPapers`, `normalizePaper`, `samePaper` and `paperSpacingMm` in the main and editor entries, so hosts can draw the same paper in their previews.
- Editor options `paper`, `papers` and `onPaperChange`. Without `paper`, `gridVisible` keeps choosing squares at `gridSpacing` or blank paper.

### Compatibility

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

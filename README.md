# InkCommons Core

Shared, experimental browser-oriented drawing and handwriting components, licensed under MIT. Applications provide their own storage, note integration, lifecycle, and permissions.

The main entry exports an InkML codec for freehand strokes. The `@inkcommons/core/editor` entry exports the drawing editor, SVG and InkML handling, and timing flattening. Applications can load `@inkcommons/core/editor/styles.css` and `@inkcommons/core/editor/timeline.css` in an isolated editor surface.

The full InkML serializer supports coordinates, optional pressure, stroke-local timing, tilt and session offsets. Compact serialization drops timing and tilt. The parser normalizes some device coordinates and pressure and does not preserve all InkML constructs; do not treat it as a lossless editor for arbitrary InkML. The model and API are experimental. The codec and editor currently use separate models; the stroke codec must not be used to rewrite a composite drawing. The editor accepts an optional abort signal.

Third-party license terms are in `THIRD-PARTY-LICENSES`.

## Build

Run `npm ci` and `npm run build`. With Playwright Chromium installed, run `npm run test:browser` for the injected-storage smoke test. The package exports bundled JavaScript and type declarations; import the editor only in a browser host. The exported styles must be installed by the host. For hosts that manage persistence, `@inkcommons/core/editor/host` is a host-only editor build with no browser-storage fallback. Pass an `EditorStorage` implementation in the editor options to persist pressure preferences and explicitly remembered signatures. The existing `@inkcommons/core/editor` entry retains its standalone browser-storage behavior.

The optional editor can grow its canvas in all directions and accepts a grid spacing in drawing units. Coordinate-preserving InkML import is opt-in; callers must still validate an input profile before rewriting it. For practical safety, expandable coordinates are limited to ±100,000 drawing units.

### Mermaid integration (development)

The drawing editor accepts an optional host `renderMermaid(source, { signal })` capability. It returns `rendered` with a passive standalone SVG and dimensions, or `invalid`, `unsupported`, `cancelled`, or `unavailable`. The host must isolate parsing and rendering from network access before invoking Mermaid; this package does not provide a renderer. The editor validates the SVG again before using it. The supported SVG profile has a finite viewBox and passive vector elements, explicit attributes, and only internal fragment references; styles, active elements, external resources and images are rejected.

A Mermaid object retains its source, stable ID, position, dimensions, optional unrendered draft and last valid preview in the ordered composite SVG. A stale or cancelled render cannot replace that preview. The feature is unavailable unless the host supplies the capability; a synthetic renderer is used by `node tests/mermaid-browser.mjs`. Actual host, native WebView and cross-version compatibility testing are still required.

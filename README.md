# InkCommons Core

Shared, experimental browser-oriented drawing and handwriting components, licensed under MIT. Applications provide their own storage, note integration, lifecycle, and permissions.

The main entry exports an InkML codec for freehand strokes. The `@inkcommons/core/editor` entry exports the drawing editor, SVG and InkML handling, and timing flattening. Applications can load `@inkcommons/core/editor/styles.css` and `@inkcommons/core/editor/timeline.css` in an isolated editor surface.

The full InkML serializer supports coordinates, optional pressure, stroke-local timing, tilt and session offsets. Compact serialization drops timing and tilt. The parser normalizes some device coordinates and pressure and does not preserve all InkML constructs; do not treat it as a lossless editor for arbitrary InkML. The model and API are experimental.

Third-party license terms are in `THIRD-PARTY-LICENSES`.

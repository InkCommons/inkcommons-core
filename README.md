# InkCommons Core

An experimental, browser-oriented InkML codec for freehand strokes, licensed under MIT.

The full serializer supports coordinates, optional pressure, stroke-local timing, tilt and session offsets. Compact serialization drops timing and tilt. The parser normalizes some device coordinates and pressure and does not preserve all InkML constructs; do not treat it as a lossless editor for arbitrary InkML. The model and API are experimental.

/// <reference path="./types.d.ts" />
export { editDrawing, editDrawingResult, drawingContent, drawingFormat, drawingSvg, drawingStatus } from './draw/embed-api';
export { flattenInkTiming } from './draw/flatten-ink';
export { fromSvg, toSvg, pictureSvg, isWriterSvg, compositeOrder } from './draw/svg';
export { fromInkml, toInkml } from './draw/inkml';
export { emptyDrawing } from './draw/model';
export type { Drawing, FreeShape, Shape } from './draw/model';
export * from '../paper';

export type { EditorStorage } from './app/storage';

export { passiveMermaidSvg } from './draw/mermaid';
export type { MermaidRenderer, MermaidRenderResult } from './draw/mermaid';
export * from '../recognition-api';

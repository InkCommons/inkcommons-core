/**
 * DRAW-026: the digest of what a drawing shows, kept with its metadata, to
 * tell when another program changed the picture after PWO saved it.
 *
 * The digest is the SHA-256 of a canonical form of the SVG outside its
 * metadata: the attributes of the svg element and its other children, each
 * element written with its attributes sorted, its text with its spaces
 * collapsed, comments and spaces between elements left out. So saving the
 * same picture with other spaces, another order of attributes or other
 * character references keeps the digest.
 */
export declare const DIGEST_ID = "pwo-digest";
/**
 * The SHA-256 of a text (UTF-8), in hexadecimal, computed at once (the
 * browser's own, `crypto.subtle`, answers later): a drawing is written
 * without waiting.
 */
export declare function sha256(text: string): string;
/** The canonical form of what an svg element shows: its attributes and its children, its metadata left out. */
export declare function canonicalBody(root: Element): string;
/** The digest kept in a drawing, from the text of its SVG, or undefined without DOM. */
export declare function digestOf(svg: string): string | undefined;
/**
 * EMBED-022, DRAW-026: whether an SVG holds a drawing made here ('drawing'),
 * one whose visible part another program changed since ('changed'), or no
 * drawing made here ('foreign'). A drawing saved before the digest is a
 * 'drawing', and so is InkML ink. Rejects what is neither an SVG picture nor InkML.
 */
export declare function drawingStatus(svg: string): Promise<'drawing' | 'changed' | 'foreign'>;

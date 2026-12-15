/**
 * PDF annotations (PDF-018): highlights of text and sticky notes, written as
 * standard annotations (`/Highlight`, `/Text`) with an appearance, so that
 * every PDF reader shows them with their author and comment.
 */
import { PDFDocument } from '@pdfme/pdf-lib';
export interface PdfNote {
    kind: 'highlight' | 'note';
    /** Page index, from 0. */
    page: number;
    /** Highlighted boxes [x1, y1, x2, y2] in PDF points (origin bottom-left); a note's position is its first box. */
    boxes: [number, number, number, number][];
    /** The comment (may be empty for a highlight). */
    text: string;
    author?: string;
    /** ISO 8601 date. */
    date?: string;
}
/** `D:YYYYMMDDHHmmSSZ`, the PDF date format. */
export declare function pdfDate(iso: string | undefined): string;
/** The bounding box of boxes. */
export declare function bounds(boxes: [number, number, number, number][]): [number, number, number, number];
/** Add the annotations to the pages of the document. */
export declare function writeAnnotations(doc: PDFDocument, notes: PdfNote[]): void;

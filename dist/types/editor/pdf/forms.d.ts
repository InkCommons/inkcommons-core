/**
 * PDF form inspection and saving with pdf-lib (PDF-008..PDF-015):
 * AcroForm field values, flattening, signature images and free text.
 */
import { type PDFField } from '@pdfme/pdf-lib';
import { type PdfNote } from './annotations';
import type { Drawing } from '../draw/model';
import { type FieldFormat } from './field-format';
/**
 * FORM-005: the properties of a field, as in the forms of PDF readers: its
 * tooltip, required, read-only, value by default, and for a text its
 * length, boxes, alignment, size of text and format; for a list, whether one
 * may type another value and whether the choices are sorted.
 */
export interface FieldSettings {
    tooltip?: string;
    required?: boolean;
    readOnly?: boolean;
    /** A text, or the choice of a list, filled in at first. */
    defaultValue?: string;
    /** A check box checked at first. */
    checked?: boolean;
    maxLength?: number;
    /** One box per character (needs `maxLength`). */
    comb?: boolean;
    align?: 'left' | 'center' | 'right';
    /** In points; 0 or none: fit to the field. */
    fontSize?: number;
    format?: FieldFormat;
    /** A drop-down list in which another value can be typed. */
    editable?: boolean;
    sorted?: boolean;
    /** The choices of a drop-down list (changed on an existing one). */
    options?: string[];
}
/** The message of a value refused by the format, written in the file's scripts. */
export declare const INVALID_VALUE = "The value does not have the expected format.";
export type FieldType = 'text' | 'checkbox' | 'radio' | 'dropdown' | 'list' | 'other';
export interface FieldWidget {
    page: number;
    /** [x, y, width, height] in PDF points, origin at the bottom-left of the page. */
    rect: [number, number, number, number];
    /** Export value for radio-button widgets. */
    option?: string;
}
export interface FormField {
    name: string;
    type: FieldType;
    value: string | boolean | string[];
    options?: string[];
    multiline?: boolean;
    readOnly: boolean;
    maxLength?: number;
    widgets: FieldWidget[];
    /** FORM-005: what the file says of the field beyond its value. */
    tooltip?: string;
    required?: boolean;
    comb?: boolean;
    align?: 'left' | 'center' | 'right';
    format?: FieldFormat;
    editable?: boolean;
    sorted?: boolean;
}
export interface PdfInfo {
    pageCount: number;
    fields: FormField[];
    /** Set when the document cannot be modified (encrypted, XFA). */
    readOnlyReason?: string;
    readOnlyCode?: 'encrypted' | 'xfa' | 'unreadable';
    /** PDF-021: the drawings made here, taken out of the file (see `bytes`). */
    drawings?: {
        page: number;
        drawing: Drawing;
    }[];
    /** PDF-021: the file without those drawings, when there were some. */
    bytes?: Uint8Array;
}
/** PDF-021: a drawing on a page, in the page's space as shown (points, y downwards). */
export interface PdfDrawing {
    page: number;
    drawing: Drawing;
    /** From the drawing's space to the page's (PDF user space). */
    matrix: [number, number, number, number, number, number];
    /** A picture of the drawing, used when it cannot be written as vectors. */
    png?: Uint8Array;
    author?: string;
    /** ISO 8601 date. */
    date?: string;
}
export type Stamp = {
    kind: 'image';
    page: number;
    x: number;
    y: number;
    width: number;
    height: number;
    png: Uint8Array;
} | {
    kind: 'text';
    page: number;
    x: number;
    y: number;
    width: number;
    height: number;
    text: string;
    size: number;
};
/** FORM-001: kinds of fields drawn on a PDF. */
export declare const NEW_FIELD_KINDS: readonly ["text", "multiline", "checkbox", "dropdown", "radio"];
export type NewFieldKind = (typeof NEW_FIELD_KINDS)[number];
/** FORM-001: a field drawn on a page, made a real AcroForm field on saving. */
export interface NewField {
    kind: NewFieldKind;
    name: string;
    page: number;
    /** [x, y, width, height] in PDF points, origin at the bottom-left of the page. */
    rect: [number, number, number, number];
    /** Choices of a drop-down list. */
    options?: string[];
    /** The value of this button of a radio group (its other buttons are other fields of the same name). */
    option?: string;
    required?: boolean;
    /** FORM-005: its other properties. */
    settings?: FieldSettings;
}
export interface PdfEdits {
    values: Record<string, string | boolean | string[]>;
    /** FORM-001: fields drawn, removed and renamed. */
    newFields?: NewField[];
    removedFields?: string[];
    renamedFields?: Record<string, string>;
    /** FORM-005: properties changed on fields of the file, by their name in the file. */
    fieldSettings?: Record<string, FieldSettings>;
    stamps: Stamp[];
    flatten: boolean;
    /** Highlights and notes (PDF-018). */
    notes?: PdfNote[];
    /** PDF-021: drawings and text boxes on the pages. */
    drawings?: PdfDrawing[];
}
export declare function inspectPdf(bytes: Uint8Array, options?: {
    drawings?: boolean;
}): Promise<PdfInfo>;
/**
 * DRAW-021: a drawing (a schematic…) as a PDF of one page its size, drawn
 * as vectors — text kept as text — or as `png` when given (what the
 * standard fonts cannot show).
 */
export declare function drawingPdf(d: Drawing, png?: Uint8Array): Promise<Uint8Array>;
export declare function applyEdits(bytes: Uint8Array, edits: PdfEdits): Promise<Uint8Array>;
/** FORM-005: the properties of a field, written as PDF readers read them. */
export declare function applySettings(field: PDFField, s: FieldSettings): void;

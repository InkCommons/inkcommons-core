export type DocumentFormat = 'docx' | 'odt' | 'md' | 'mdz' | 'tex' | 'texzip' | 'jl' | 'marimo' | 'xlsx' | 'ods' | 'csv' | 'pptx' | 'odp' | 'pdf' | 'text' | 'image' | 'sqlite' | 'kdbx';
/** `file`: text and source files (FILE-022) and pictures (FILE-023), which keep their own name and extension. */
export type DocumentKind = 'document' | 'spreadsheet' | 'presentation' | 'pdf' | 'file';
/** Maximum accepted file size (FILE-012). */
export declare const MAX_FILE_SIZE: number;
/** Maximum size of a ZIP archive opened as a folder (FILE-021); its files are read one at a time. */
export declare const MAX_ARCHIVE_SIZE: number;
export declare const MIME_TYPES: Record<DocumentFormat, string>;
/** Human-readable, translated format name. */
export declare function formatLabel(format: DocumentFormat): string;
/** DRAW-025: the start of an InkML file (its declaration and comments, then the ink element). */
export declare const INKML_START: RegExp;
/** File extensions accepted by the open dialog. */
export declare const ACCEPTED_EXTENSIONS: string[];
export declare function formatKind(format: DocumentFormat): DocumentKind;
/** Formats a document of the given kind can be saved to. */
/** Formats a document can be saved in, the preferred family first (FILE-016). */
export declare function saveFormatsFor(kind: DocumentKind, family?: 'open' | 'microsoft'): DocumentFormat[];
/** File extension used when saving a format. */
export declare function fileExtension(format: DocumentFormat): string;
/**
 * Detect a document format from its content, falling back to the file
 * extension for plain-text formats. Returns `null` when unsupported/corrupt.
 */
export declare function detectFormat(name: string, bytes: Uint8Array): DocumentFormat | null;
/** Whether a file name is the one of a text or source file (FILE-022). */
export declare const isTextName: (name: string) => boolean;
/**
 * A ZIP archive that is no document (OpenDocument, Office Open XML, MDZ, a
 * LaTeX project, a ZIP of Markdown notes): opened as a folder (FILE-021).
 */
export declare function isArchive(bytes: Uint8Array): boolean;

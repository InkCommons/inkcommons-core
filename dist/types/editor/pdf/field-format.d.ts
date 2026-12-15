/**
 * FORM-005: the format of a text field of a PDF form — a number, an integer,
 * a date, an e-mail address, a phone number or a pattern of one's own —
 * checked while filling it here, and written in the file as the JavaScript
 * actions of PDF forms (keystroke, format, validate) for the other readers.
 * The validate script starts with a comment holding the format, read back
 * when the file is opened again.
 */
export type FieldFormat = {
    kind: 'number';
    decimals: number;
} | {
    kind: 'integer';
} | {
    kind: 'date';
    pattern: string;
} | {
    kind: 'email';
} | {
    kind: 'phone';
} | {
    kind: 'regex';
    pattern: string;
    message?: string;
};
export type FormatKind = FieldFormat['kind'];
export declare const FORMAT_KINDS: FormatKind[];
export declare const DATE_PATTERNS: string[];
/** A pattern of one's own, or null when it is not a valid regular expression. */
export declare function userRegex(pattern: string): RegExp | null;
/** The day, month and year of a date written as the pattern says, or null. */
export declare function parseDate(pattern: string, value: string): {
    d: number;
    m: number;
    y: number;
} | null;
/** Whether a value suits the format; an empty value always does (required is another rule). */
export declare function checkValue(format: FieldFormat | undefined, value: string): boolean;
/** The pattern a browser input can check by itself (`pattern` attribute), when there is one. */
export declare function inputPattern(format: FieldFormat | undefined): string | undefined;
/**
 * The JavaScript actions of a field with this format, as PDF readers know
 * them: K (each keystroke), F (how the value is shown), V (whether it is
 * valid). The standard AFNumber / AFDate functions where they exist.
 */
export declare function formatActions(format: FieldFormat, invalid: string): {
    K?: string;
    F?: string;
    V: string;
};
/** The format of a field from its scripts: ours by its comment, else the standard number and date functions. */
export declare function parseFormatScripts(scripts: {
    K?: string;
    F?: string;
    V?: string;
}): FieldFormat | undefined;

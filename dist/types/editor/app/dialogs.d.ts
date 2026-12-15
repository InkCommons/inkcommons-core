/**
 * Questions asked in the page (EMBED-013), never with the browser's `prompt`,
 * `confirm` and `alert`: the window of a host application (a Tauri window,
 * for example) may refuse those, and they freeze the page while open.
 *
 * Each is a modal `<dialog>` of the page labelled by its question, in the
 * language of the interface: Enter answers, Escape and Cancel give up, and
 * nothing happens before the answer.
 */
export interface AskTextOptions {
    /** The value is a file name: select it without its extension. */
    fileName?: boolean;
    /** Label of the answer button (default: OK). */
    okLabel?: string;
}
/**
 * Ask for a text, as `prompt` did: the text typed (possibly empty), or null
 * when the user gives up.
 */
export declare function askText(label: string, value?: string, opts?: AskTextOptions): Promise<string | null>;
/** Ask a yes/no question, as `confirm` did: true when the user accepts. */
export declare function askConfirm(message: string, okLabel?: string, options?: {
    focusCancel?: boolean;
}): Promise<boolean>;
/**
 * Ask to pick one of `options`, the first checked: the index of the one
 * picked, or null when the user gives up.
 */
export declare function askChoice(message: string, options: string[], opts?: {
    okLabel?: string;
}): Promise<number | null>;
/** Tell something, as `alert` did; resolves once the user has closed it. */
export declare function tell(message: string): Promise<void>;

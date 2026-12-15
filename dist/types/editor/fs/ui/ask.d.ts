/**
 * Questions asked in the page (EMBED-013), in place of the browser's
 * `prompt`, `confirm` and `alert`: the window of a host application (a Tauri
 * window, for example) may refuse those, and they freeze the page while open.
 *
 * Each is a modal `<dialog>` labelled by its question: the answer button is
 * the form's submit button (Enter answers), Escape and Cancel give up, and
 * nothing is left in the page once answered. Without the interface's
 * messages, so that the explorer stays a library (FOLDER-004): the labels of
 * the buttons are given. The application asks through `src/app/dialogs.ts`.
 */
export interface AskLabels {
    /** The answer button. */
    ok: string;
    /** The button giving up the question. */
    cancel: string;
}
/**
 * Ask for a text, as `prompt` did: the text typed (possibly empty), or null
 * when the user gives up. A file name is selected without its extension.
 */
export declare function askTextIn(labels: AskLabels, label: string, value?: string, fileName?: boolean): Promise<string | null>;
/** Ask a yes/no question, as `confirm` did: true when the user accepts. */
export declare function askConfirmIn(labels: AskLabels, message: string, focusCancel?: boolean): Promise<boolean>;
/**
 * Ask to pick one of `options` (the first checked): the index of the one
 * picked, or null when the user gives up.
 */
export declare function askChoiceIn(labels: AskLabels, message: string, options: string[]): Promise<number | null>;
/** Tell something, as `alert` did; resolves once the user has read it. */
export declare function tellIn(ok: string, message: string): Promise<void>;

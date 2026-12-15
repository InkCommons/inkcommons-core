/** Minimal hyperscript-style DOM builder (no innerHTML, so no injection). */
type Attrs = Record<string, string | number | boolean | EventListener | undefined | null>;
type Child = Node | string | null | undefined | false;
export declare function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs, ...kids: Child[]): HTMLElementTagNameMap[K];
/** UI-019: a spinner turning before a text of work in progress, for a status line or a hint. */
export declare function busyText(text: string): Node[];
/**
 * UI-019: the text of a status line; a text of work in progress (ending with
 * "…": loading, checking, searching…) turns a spinner before it.
 */
export declare function setStatus(el: HTMLElement, text: string, error?: boolean): void;
/** Toolbar button helper with accessible label and optional tooltip. */
export declare function button(label: string, onClick: (ev: MouseEvent) => void, opts?: {
    title?: string;
    className?: string;
    text?: string;
    pressed?: boolean;
    icon?: string;
}): HTMLButtonElement;
export {};

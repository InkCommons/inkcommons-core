export interface ImmersiveParts {
    dialog: HTMLDialogElement;
    /** The title, an h2 with its id. */
    title: HTMLElement;
    /** Cancel and Done. */
    actions: HTMLElement;
    /** The rows of tools: toolbar, properties… */
    rows: HTMLElement[];
    /** What is edited, with its floating panels. */
    body: HTMLElement;
    /** The scrolled area, given `--draw-chrome`: the height of the tools over it. */
    scroller: HTMLElement;
}
export declare function immersive({ dialog, title, actions, rows, body, scroller }: ImmersiveParts): {
    setFolded(folded: boolean): void;
    relayout(): void;
};

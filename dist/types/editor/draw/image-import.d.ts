/** Read a user-selected bitmap without external requests. The result is self-contained. */
export declare function readBitmap(file: File): Promise<{
    href: string;
    width: number;
    height: number;
}>;

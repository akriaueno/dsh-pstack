export interface Frontmatter {
    readonly fields: Readonly<Record<string, string>>;
    readonly body: string;
}
/** Returns `undefined` when the file has no frontmatter block. */
export declare function splitFrontmatter(text: string): Frontmatter | undefined;
/** Returns `undefined` when the value is absent or not a boolean spelling. */
export declare function parseBoolean(value: string | undefined): boolean | undefined;

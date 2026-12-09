export interface WebResourceInput {
    title?: string;
    authors?: string;
    publisher?: string;
    url?: string;
}
/**
 * Formats an NPTEL course entry as "Title; Instructor; Institute; URL".
 */
export declare function formatNptelResource(w: WebResourceInput | null | undefined): string;
/**
 * Formats a general Web Resource entry.
 * Returns "Title: URL" when both are present, or whichever is provided.
 * Returns an empty string when no URL or title is entered.
 */
export declare function formatWebLinkResource(w: WebResourceInput | null | undefined): string;
//# sourceMappingURL=formatters.d.ts.map
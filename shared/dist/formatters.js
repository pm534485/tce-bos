// Shared formatting helpers for Learning Resources (NPTEL Courses and Web Resources)
/**
 * Formats an NPTEL course entry as "Title; Instructor; Institute; URL".
 */
export function formatNptelResource(w) {
    if (!w)
        return '';
    const parts = [];
    if (w.title && String(w.title).trim()) {
        parts.push(String(w.title).trim().replace(/;\s*$/, ''));
    }
    if (w.authors && String(w.authors).trim()) {
        parts.push(String(w.authors).trim().replace(/;\s*$/, ''));
    }
    if (w.publisher && String(w.publisher).trim()) {
        parts.push(String(w.publisher).trim().replace(/;\s*$/, ''));
    }
    if (w.url && String(w.url).trim()) {
        parts.push(String(w.url).trim());
    }
    return parts.join('; ');
}
/**
 * Formats a general Web Resource entry.
 * Returns "Title: URL" when both are present, or whichever is provided.
 * Returns an empty string when no URL or title is entered.
 */
export function formatWebLinkResource(w) {
    if (!w)
        return '';
    const title = w.title ? String(w.title).trim().replace(/[;:\-–\s]+$/, '') : '';
    const url = w.url ? String(w.url).trim() : '';
    if (title && url)
        return `${title}: ${url}`;
    return url || title;
}
//# sourceMappingURL=formatters.js.map
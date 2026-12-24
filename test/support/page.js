/**
 * Replaces the content of the test environment's document with a fixture page.
 *
 * @param {string} html
 */
export const usePage = (html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    document.head.replaceChildren(...parsed.head.childNodes);
    document.body.replaceChildren(...parsed.body.childNodes);
};

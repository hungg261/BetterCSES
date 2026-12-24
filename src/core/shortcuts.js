// The key combinations the extension listens for.

/** @typedef {Pick<KeyboardEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "key" | "code">} KeyPress */

/**
 * Ctrl+Enter, or Cmd+Enter on a Mac.
 *
 * @param {Pick<KeyPress, "ctrlKey" | "metaKey" | "key">} press
 */
export const isSubmitShortcut = ({ ctrlKey, metaKey, key }) => (ctrlKey || metaKey) && key === "Enter";

/**
 * Alt+Q, or Option+Q on a Mac. Ctrl rules it out because Windows reports AltGr as Ctrl+Alt.
 *
 * A layout that types Latin letters is matched by the letter, so that it is the key labelled Q on
 * AZERTY too. Other layouts, and macOS with Option held down, are matched by where that key sits.
 *
 * @param {KeyPress} press
 */
export const isQuickSubmitShortcut = ({ altKey, ctrlKey, metaKey, shiftKey, key, code }) => {
    if (!altKey || ctrlKey || metaKey || shiftKey) return false;
    return /^[a-z]$/i.test(key) ? key.toLowerCase() === "q" : code === "KeyQ";
};

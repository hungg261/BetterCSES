/**
 * Copies text when clicked and shows a confirmation in the label for a moment.
 *
 * @param {object} options
 * @param {HTMLElement} options.trigger element that reacts to the click
 * @param {HTMLElement} [options.label] element whose text changes, the trigger by default
 * @param {() => string} options.getText
 * @param {string} options.idleText
 * @param {string} options.copiedText
 * @param {number} options.resetAfterMs
 * @param {(text: string) => unknown} options.copyText
 */
export const bindCopyButton = ({ trigger, label = trigger, getText, idleText, copiedText, resetAfterMs, copyText }) => {
    trigger.addEventListener("click", () => {
        copyText(getText());
        label.textContent = copiedText;
        setTimeout(() => {
            label.textContent = idleText;
        }, resetAfterMs);
    });
};

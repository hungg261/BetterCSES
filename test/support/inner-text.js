// jsdom has no layout engine and therefore no innerText; textContent is close enough here.
Object.defineProperty(HTMLElement.prototype, "innerText", {
    configurable: true,
    get() {
        return this.textContent;
    },
    set(value) {
        this.textContent = value;
    },
});

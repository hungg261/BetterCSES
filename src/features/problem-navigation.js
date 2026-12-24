import { findCurrentProblemIndex } from "../core/routes.js";
import { createElement, queryElements } from "../ui/dom.js";
import { createFloatingButton } from "../ui/floating-button.js";

const REVEAL_DISTANCE_PX = 200;

/**
 * Previous/next buttons that fade in when the pointer comes close.
 *
 * @param {Pick<import("../types").Services, "window" | "document" | "navigate">} deps
 */
export const addProblemNavigation = ({ window, document, navigate }) => {
    const links = /** @type {HTMLAnchorElement[]} */ (queryElements(document, '.nav.sidebar a[href*="/task/"]'));
    const current = findCurrentProblemIndex(
        links.map((link) => ({ path: link.getAttribute("href") ?? "", current: link.classList.contains("current") })),
        window.location.pathname
    );
    if (current === -1) return;

    const container = createElement(document, "div", { className: "ext-problem-navigation" });
    Object.assign(container.style, {
        position: "fixed",
        bottom: "80px",
        right: "30px",
        display: "flex",
        gap: "5px",
        zIndex: "10000",
        opacity: "0",
        transition: "opacity 0.3s ease-in-out",
        pointerEvents: "none",
    });

    /**
     * @param {HTMLAnchorElement | undefined} link
     * @param {string} symbol
     * @param {string} title
     */
    const addButton = (link, symbol, title) => {
        if (!link) return;
        const url = link.href;
        container.appendChild(createFloatingButton(document, { symbol, title, onClick: () => navigate(url) }));
    };
    addButton(links[current - 1], "\u25C0", "Previous Problem");
    addButton(links[current + 1], "\u25B6", "Next Problem");

    if (container.children.length === 0) return;
    document.body.appendChild(container);

    document.addEventListener("mousemove", (event) => {
        const box = container.getBoundingClientRect();
        if (box.width === 0) return;

        const distance = Math.hypot(
            event.clientX - (box.left + box.width / 2),
            event.clientY - (box.top + box.height / 2)
        );
        const near = distance < REVEAL_DISTANCE_PX;
        container.style.opacity = near ? "1" : "0";
        container.style.pointerEvents = near ? "auto" : "none";
    });
};

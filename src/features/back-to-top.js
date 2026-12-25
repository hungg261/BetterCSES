import { createFloatingButton } from "../ui/floating-button.js";

const SHOW_BELOW_PX = 300;
const FADE_MS = 300;

/** @param {Pick<import("../types").Services, "window" | "document">} deps */
export const addBackToTopButton = ({ window, document }) => {
    const button = createFloatingButton(document, {
        symbol: "\u2191",
        title: "Back to Top",
        onClick: () => window.scrollTo({ top: 0, behavior: "smooth" }),
        style: {
            position: "fixed",
            bottom: "30px",
            right: "30px",
            fontWeight: "bold",
            display: "none",
            zIndex: "10000",
            transition: "opacity 0.3s ease-in-out",
        },
    });

    button.classList.add("ext-back-to-top");

    window.addEventListener("scroll", () => {
        if (window.scrollY > SHOW_BELOW_PX) {
            button.style.display = "block";
            setTimeout(() => {
                button.style.opacity = "1";
            }, 10);
        } else {
            button.style.opacity = "0";
            setTimeout(() => {
                if (window.scrollY <= SHOW_BELOW_PX) button.style.display = "none";
            }, FADE_MS);
        }
    });

    document.body.appendChild(button);
};

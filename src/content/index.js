// Entry point of the content script, bundled into js/main.js.

import { bootstrap } from "./bootstrap.js";
import { createServices } from "./services.js";

const start = () => bootstrap(createServices(window));

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();

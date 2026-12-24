// Entry point of the popup, bundled into js/popup.js.

import { initSearchForm } from "./search-form.js";

initSearchForm({ document, openTab: (url) => window.open(url, "_blank") });

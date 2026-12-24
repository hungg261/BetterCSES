// Firefox exposes the extension APIs as `browser`; Chrome only as `chrome`.
declare const browser: typeof chrome | undefined;

// Excalidraw loads its fonts from ./fonts next to this page instead of a CDN. This has to
// run before Excalidraw does, so main.jsx imports it first. It lives in a file, not in the
// page, because the page's Content-Security-Policy refuses inline scripts.
window.EXCALIDRAW_ASSET_PATH = new URL("./", window.location.href).href;

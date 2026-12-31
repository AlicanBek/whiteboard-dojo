// Where Excalidraw would draw its own library it asks for ours (see vite.config.js). Kept
// apart from LibraryPanel.jsx so Excalidraw's code doesn't have to import itself.
let render = null;

export function setLibraryPanel(fn) { render = fn; }
export function renderLibrary(app) { return render ? render(app) : null; }

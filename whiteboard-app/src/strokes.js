// Pen strokes that eraser.js cuts, and that Excalidraw's own eraser leaves alone (see
// vite.config.js). A dot has nothing to cut and a group goes as a whole, so those stay with
// Excalidraw.
export const isCuttable = (el) => el.type === "freedraw" && !el.locked && !el.groupIds?.length && el.points.length > 1;

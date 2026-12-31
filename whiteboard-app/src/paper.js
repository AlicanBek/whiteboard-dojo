// The board's paper: plain, squared, lined or dotted. Excalidraw has a grid of its own, but
// it's hidden in the right-click menu and makes shapes snap. This one is only drawn, so
// it never gets in the way of handwriting. vite.config.js has Excalidraw call drawPaper right
// after it fills the background, and addPaperToSvg when it exports an SVG.
export const PAPERS = ["plain", "grid", "lines", "dots"];

const STEP = { grid: 20, lines: 32, dots: 20 }; // board units; 20 is also Excalidraw's grid
const MIN_STEP = 9; // screen pixels; zoomed out further, every second line is left out
const COLOR = { grid: "rgba(110, 130, 165, 0.32)", lines: "rgba(90, 125, 180, 0.42)", dots: "rgba(95, 110, 140, 0.6)" };
const DOT = 1.7;
const EXPORT_NAME = "wd-paper:";

let shown = "plain";

export const validPaper = (paper) => (PAPERS.includes(paper) ? paper : "plain");

export function showPaper(paper) {
  shown = validPaper(paper);
}

// For exporting a board that isn't the open one: a setting Excalidraw passes through as is.
export const paperForExport = (paper) => ({ name: EXPORT_NAME + validPaper(paper) });

function paperOf(appState, exporting) {
  return exporting && appState.name?.startsWith(EXPORT_NAME) ? validPaper(appState.name.slice(EXPORT_NAME.length)) : shown;
}

// `context` is scaled so that one unit is one board unit; width and height are in the same units.
export function drawPaper(context, appState, width, height, exporting) {
  const paper = paperOf(appState, exporting);
  if (paper === "plain" || typeof appState.viewBackgroundColor !== "string") return;
  const zoom = appState.zoom.value;
  let step = STEP[paper];
  while (step * zoom < MIN_STEP) step *= 2;
  const x0 = (appState.scrollX % step) - step;
  const y0 = (appState.scrollY % step) - step;
  context.save();
  context.strokeStyle = COLOR[paper];
  context.lineWidth = 1 / Math.min(zoom, 1);
  context.beginPath();
  if (paper === "dots") {
    // Dashes of no length with round ends. Each row starts the pattern again.
    context.lineCap = "round";
    context.lineWidth = DOT / Math.min(zoom, 1);
    context.setLineDash([0, step]);
  }
  for (let y = y0; y < height + step; y += step) {
    context.moveTo(x0, y);
    context.lineTo(width + step, y);
  }
  if (paper === "grid") {
    for (let x = x0; x < width + step; x += step) {
      context.moveTo(x, y0);
      context.lineTo(x, height + step);
    }
  }
  context.stroke();
  context.restore();
}

export function addPaperToSvg(svg, appState, offsetX, offsetY, width, height) {
  const paper = paperOf(appState, true);
  if (paper === "plain") return;
  const step = STEP[paper];
  const add = (parent, name, attributes) => {
    const node = svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return parent.appendChild(node);
  };
  const half = step / 2;
  const pattern = add(svg, "pattern", {
    id: "wd-paper", width: step, height: step, patternUnits: "userSpaceOnUse",
    patternTransform: `translate(${offsetX - half} ${offsetY - half})`,
  });
  if (paper === "dots") add(pattern, "circle", { cx: half, cy: half, r: DOT / 2, fill: COLOR.dots });
  else add(pattern, "path", { d: `M0 ${half}H${step}${paper === "grid" ? `M${half} 0V${step}` : ""}`, stroke: COLOR[paper], fill: "none" });
  add(svg, "rect", { width, height, fill: "url(#wd-paper)" });
}

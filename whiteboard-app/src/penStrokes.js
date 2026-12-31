// How each kind of pen stroke looks. Excalidraw calls everything here except penOf and
// setPenForNewStrokes; see vite.config.js.
export const PENS = ["pen", "pencil", "highlighter"];

export const penOf = (el) => (PENS.includes(el.customData?.pen) ? el.customData.pen : "pen");

let forNewStrokes = null;
export function setPenForNewStrokes(pen) {
  forNewStrokes = pen === "pen" ? null : pen;
}
export const newStrokeData = () => (forNewStrokes ? { pen: forNewStrokes } : undefined);

const HIGHLIGHTER_ALPHA = 0.7;
const PENCIL_ALPHA = 0.9;

// Thickness on the board. Excalidraw leaves 12 times the stroke width around a stroke.
export function strokeSize(el) {
  if (penOf(el) === "highlighter") return 8 + el.strokeWidth * 6;
  if (penOf(el) === "pencil") return 1 + el.strokeWidth * 1.9;
  return el.strokeWidth * 4.25;
}

// Settings for perfect-freehand: how thick, and how much speed and pressure change that.
export function strokeOptions(el, options) {
  const pen = penOf(el);
  if (pen === "pen") return options;
  return { ...options, size: strokeSize(el), thinning: pen === "pencil" ? 0.35 : 0 };
}

// Graphite skips the low spots of the paper: a small tile of the stroke's color with holes.
const TILE = 96; // pixels, half as many board units
const grains = new Map(); // color -> tile

function grain(color) {
  let tile = grains.get(color);
  if (tile) return tile;
  tile = document.createElement("canvas");
  tile.width = TILE;
  tile.height = TILE;
  const context = tile.getContext("2d", { willReadFrequently: true });
  context.fillStyle = color;
  context.fillRect(0, 0, TILE, TILE);
  const image = context.getImageData(0, 0, TILE, TILE);
  let seed = 7; // the same grain every time, so a stroke doesn't shimmer when it's redrawn
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const noise = Float32Array.from({ length: TILE * TILE }, random);
  const at = (x, y) => noise[((y + TILE) % TILE) * TILE + ((x + TILE) % TILE)];
  for (let y = 0; y < TILE; y += 1) {
    for (let x = 0; x < TILE; x += 1) {
      const soft = (at(x, y) * 2 + at(x + 1, y) + at(x, y + 1) + at(x - 1, y) + at(x, y - 1)) / 6;
      image.data[(y * TILE + x) * 4 + 3] *= Math.min(1, Math.max(0.12, (soft - 0.2) * 2.6));
    }
  }
  context.putImageData(image, 0, 0);
  if (grains.size > 40) grains.clear();
  grains.set(color, tile);
  return tile;
}

// Sets the color a stroke is filled with.
export function setInk(context, el) {
  const pen = penOf(el);
  context.fillStyle = el.strokeColor;
  if (pen === "highlighter") context.globalAlpha *= HIGHLIGHTER_ALPHA;
  if (pen !== "pencil") return;
  context.globalAlpha *= PENCIL_ALPHA;
  const pattern = context.createPattern(grain(el.strokeColor), "repeat");
  pattern.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
  context.fillStyle = pattern;
}

// A highlighter darkens what is under it, so black text stays black. An exported picture in
// the dark theme is inverted while it's drawn, where the same thing is called "screen".
export function setBlend(context, el, exporting, theme) {
  if (penOf(el) !== "highlighter") return;
  const inverted = exporting && theme === "dark" && "filter" in CanvasRenderingContext2D.prototype;
  context.globalCompositeOperation = inverted ? "screen" : "multiply";
}

export function setSvgInk(path, group, svg, el) {
  const pen = penOf(el);
  if (pen === "highlighter") {
    path.setAttribute("opacity", HIGHLIGHTER_ALPHA);
    group.setAttribute("style", "mix-blend-mode:multiply");
  }
  if (pen !== "pencil") return;
  path.setAttribute("opacity", PENCIL_ALPHA);
  const id = `wd-pencil-${el.strokeColor.replace(/[^a-z0-9]/gi, "")}`;
  if (!svg.querySelector(`#${id}`)) {
    const make = (name, attributes) => {
      const node = svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg", name);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
      return node;
    };
    const size = TILE / 2;
    const pattern = make("pattern", { id, width: size, height: size, patternUnits: "userSpaceOnUse" });
    pattern.appendChild(make("image", { href: grain(el.strokeColor).toDataURL(), width: size, height: size }));
    svg.appendChild(pattern);
  }
  path.setAttribute("fill", `url(#${id})`);
}

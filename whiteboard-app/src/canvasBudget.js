// Excalidraw keeps a full-size bitmap of everything it has drawn and never lets go of it.
// With a few PDF pages that adds up to gigabytes, and an iPad closes the tab. This keeps the
// bitmaps used most recently and frees the rest; they're drawn again when they come back
// into view. vite.config.js connects it to Excalidraw's cache.
const LARGE = 500_000; // pixels; small shapes aren't worth tracking
const BUDGET = 40_000_000; // pixels, about 160 MB
const IN_USE_MS = 250; // never free what is on screen right now

const kept = new Map(); // element id -> { entry, cache, pixels, usedAt }, least recently used first
let total = 0;

function forget(id, free) {
  const item = kept.get(id);
  kept.delete(id);
  total -= item.pixels;
  if (!free) return;
  if (item.cache.get(item.entry.element) === item.entry) item.cache.delete(item.entry.element);
  item.entry.canvas.width = 0; // gives the memory back now, not at the next cleanup
  item.entry.canvas.height = 0;
}

// In the dark theme the whole board is inverted with CSS, and Excalidraw turns pictures back
// with a canvas filter. Safari has no canvas filters, so photos came out as negatives there.
const HAS_FILTER = "filter" in CanvasRenderingContext2D.prototype;

function turnBack(canvas) {
  const inverted = document.createElement("canvas");
  inverted.width = canvas.width;
  inverted.height = canvas.height;
  const context = inverted.getContext("2d");
  const draw = (mode, source) => {
    context.globalCompositeOperation = mode;
    if (source) context.drawImage(source, 0, 0);
    else context.fillRect(0, 0, inverted.width, inverted.height);
  };
  context.fillStyle = "#fff";
  draw("source-over", canvas);
  draw("difference"); // light and dark swap
  draw("color", canvas); // hues stay as they were
  draw("destination-in", canvas); // see-through parts stay see-through
  const target = canvas.getContext("2d");
  target.save();
  target.setTransform(1, 0, 0, 1, 0, 0);
  target.globalCompositeOperation = "copy";
  target.drawImage(inverted, 0, 0);
  target.restore();
  inverted.width = 0;
}

export function made(entry, cache, images) {
  const picture = entry.element.type === "image" && images?.get(entry.element.fileId);
  if (!HAS_FILTER && entry.theme === "dark" && picture && picture.mimeType !== "image/svg+xml" && !(picture.image instanceof Promise)) turnBack(entry.canvas);
  return remember(entry, cache);
}

export function remember(entry, cache) {
  if (!entry) return entry;
  const { id } = entry.element;
  const pixels = entry.canvas.width * entry.canvas.height;
  const previous = kept.get(id);
  if (previous) forget(id, previous.entry !== entry);
  if (pixels < LARGE) return entry;
  const now = performance.now();
  kept.set(id, { entry, cache, pixels, usedAt: now });
  total += pixels;
  for (const [oldId, item] of kept) {
    if (total <= BUDGET || now - item.usedAt < IN_USE_MS) break;
    forget(oldId, true);
  }
  return entry;
}

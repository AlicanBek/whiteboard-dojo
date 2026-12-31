// Small pictures of the boards for the boards browser. They're drawn in this browser from
// the saved board and kept next to it, so each one is only drawn again after an edit.
import { exportToBlob, restoreElements } from "@excalidraw/excalidraw";
import { normalizeLinear } from "./diagram.js";
import { paperForExport } from "./paper.js";
import { loadBoard, readThumbnail, saveCount, writeThumbnail } from "./storage.js";

const MAX_SIZE = 720;

// One at a time: drawing a big board keeps the page busy for a moment.
let queue = Promise.resolve();

// Resolves to a Blob, or null when there's nothing on the board.
export function boardThumbnail(id, dark) {
  const result = queue.then(() => draw(id, dark));
  queue = result.catch(() => {});
  return result;
}

async function draw(id, dark) {
  const cached = await readThumbnail(id, dark);
  if (cached instanceof Blob && cached.size) return cached;
  const count = saveCount(id);
  const data = await loadBoard(id);
  const elements = restoreElements((data?.elements || []).map(normalizeLinear), null).filter((el) => !el.isDeleted);
  if (!elements.length) return null;
  const blob = await exportToBlob({
    elements,
    files: data.files || null,
    appState: {
      exportBackground: true,
      exportWithDarkMode: dark,
      viewBackgroundColor: data.appState?.viewBackgroundColor || "#ffffff",
      ...paperForExport(data.paper?.kind),
    },
    exportPadding: 24,
    maxWidthOrHeight: MAX_SIZE,
    mimeType: "image/webp",
    quality: 0.85,
  });
  await writeThumbnail(id, dark, blob, count);
  return blob;
}

// PDFs are read and drawn in this browser. Each page becomes a picture on the board.
//
// pdf.js is large, so it only loads when someone actually opens a PDF.
import { convertToExcalidrawElements, getCommonBounds } from "@excalidraw/excalidraw";
import workerSrc from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

export const MAX_PDF_PAGES = 30; // per import, so a whole textbook can't freeze the board
const PAGE_WIDTH = 900; // on the board
const PAGE_GAP = 40;
const PIXELS_WIDE = 1600; // sharp when zoomed in, small enough for a live session
const PIXELS_MAX = 2600;
const MAX_IMAGE_BYTES = 900_000;

export function isPdf(file) {
  return file?.type === "application/pdf" || /\.pdf$/i.test(file?.name || "");
}

const readerError = (cause) => Object.assign(new Error("PDF reader didn't load", { cause }), { name: "ReaderError" });

// Throws { name: "PasswordException" } for a locked PDF and { name: "ReaderError" } when
// pdf.js itself couldn't be downloaded.
export async function openPdf(file) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.min.mjs").catch((e) => { throw readerError(e); });
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  const support = new URL("./pdf/", document.baseURI).href;
  const task = pdfjs.getDocument({
    data: await file.arrayBuffer(),
    // Character maps for Japanese, Chinese and Korean, and stand-ins for fonts a PDF doesn't include.
    cMapUrl: `${support}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${support}standard_fonts/`,
    wasmUrl: `${support}wasm/`,
    iccUrl: `${support}iccs/`,
  });
  const doc = await task.promise.catch((e) => { throw /worker/i.test(e?.message) ? readerError(e) : e; });
  return {
    pageCount: doc.numPages,
    renderPage: (number) => renderPage(doc, number),
    close: () => task.destroy(),
  };
}

async function renderPage(doc, number) {
  const page = await doc.getPage(number);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(PIXELS_WIDE / base.width, PIXELS_MAX / base.height);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvas, viewport, background: "#ffffff" }).promise;
  page.cleanup();
  // A thin edge, so a white page is visible on a white board.
  const context = canvas.getContext("2d");
  context.strokeStyle = "#c9ccd3";
  context.lineWidth = 3;
  context.strokeRect(1.5, 1.5, canvas.width - 3, canvas.height - 3);
  const blob = await compress(canvas);
  canvas.width = 0; // frees the memory right away on phones
  return {
    dataURL: await toDataUrl(blob),
    mimeType: blob.type,
    width: PAGE_WIDTH,
    height: Math.round((PAGE_WIDTH * base.height) / base.width),
  };
}

const toBlob = (canvas, type, quality) => new Promise((resolve, reject) => {
  canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Page could not be drawn"))), type, quality);
});

// WebP where the browser can write it, JPEG in Safari. Scanned pages come out heavy, so
// the quality, then the size, drops until the page is light enough to send in a live session.
async function compress(canvas) {
  let source = canvas;
  for (;;) {
    for (const quality of [0.85, 0.7, 0.5]) {
      let blob = await toBlob(source, "image/webp", quality);
      if (blob.type !== "image/webp") blob = await toBlob(source, "image/jpeg", quality);
      if (blob.size <= MAX_IMAGE_BYTES) return blob;
    }
    const smaller = document.createElement("canvas");
    smaller.width = Math.round(source.width * 0.75);
    smaller.height = Math.round(source.height * 0.75);
    smaller.getContext("2d").drawImage(source, 0, 0, smaller.width, smaller.height);
    source = smaller;
  }
}

const toDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

// Pages go under each other, locked, so writing and erasing on top never moves them.
// On a board that already has something they go to the right of it.
export function pageElements(pages, existing) {
  let x = 0;
  let y = 0;
  if (existing.length) {
    const [, minY, maxX] = getCommonBounds(existing);
    x = maxX + 100;
    y = minY;
  }
  const files = [];
  const skeleton = pages.map((page) => {
    const id = crypto.randomUUID();
    files.push({ id, dataURL: page.dataURL, mimeType: page.mimeType, created: Date.now() });
    const element = { type: "image", x, y, width: page.width, height: page.height, fileId: id, status: "saved", locked: true };
    y += page.height + PAGE_GAP;
    return element;
  });
  return { elements: convertToExcalidrawElements(skeleton), files };
}

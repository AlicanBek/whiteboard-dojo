import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { cpSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const fromHere = (path) => fileURLToPath(new URL(path, import.meta.url));
let outDir = fromHere("../whiteboard");

const useOutDir = {
  name: "use-out-dir",
  configResolved(config) { outDir = config.build.outDir; },
};

// Self-host Excalidraw's fonts next to the page instead of pulling them from a CDN.
const copyExcalidrawFonts = {
  name: "copy-excalidraw-fonts",
  closeBundle() {
    cpSync(fromHere("node_modules/@excalidraw/excalidraw/dist/prod/fonts"), `${outDir}/fonts`, { recursive: true });
  },
};

// What pdf.js fetches for some PDFs only: character maps, stand-in fonts, image decoders.
const copyPdfFiles = {
  name: "copy-pdf-files",
  closeBundle() {
    for (const folder of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
      cpSync(fromHere(`node_modules/pdfjs-dist/${folder}`), `${outDir}/pdf/${folder}`, {
        recursive: true,
        filter: (path) => !path.includes("quickjs"), // runs scripts inside PDFs, which the board never does
      });
    }
  },
};

// Fills in the offline worker: a version that changes with every build, and the files the
// page needs to start.
const writeServiceWorker = {
  name: "write-service-worker",
  closeBundle() {
    const page = readFileSync(`${outDir}/index.html`, "utf8");
    const entries = [...page.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((match) => match[1]);
    // The menus' font and the board's two default fonts, so text looks right offline too.
    for (const font of ["Assistant", "Nunito", "Excalifont"]) {
      entries.push(...readdirSync(`${outDir}/fonts/${font}`).map((file) => `./fonts/${font}/${file}`));
    }
    const source = readFileSync(fromHere("src/sw.js"), "utf8");
    const version = createHash("sha256").update(page + source).digest("hex").slice(0, 10);
    writeFileSync(`${outDir}/sw.js`, source.replace("__VERSION__", version).replace("__ENTRY_FILES__", JSON.stringify(entries)));
  },
};

// Connects src/canvasBudget.js to the bitmap cache inside Excalidraw, which has no setting
// for it. The build stops if an Excalidraw update moves this code.
const limitCanvasMemory = {
  name: "limit-canvas-memory",
  apply: "build",
  transform(code, id) {
    if (!/@excalidraw\/excalidraw\/dist\/prod\/chunk-[^/]+\.js$/.test(id) || !code.includes("containingFrameOpacity!==")) return null;
    let found = 0;
    const patched = code.replace(/let (\w+)=(\w+)\((\w+),(\w+),(\w+),(\w+),(\w+)\);return \1\?\((\w+)\.set\(\3,\1\),\1\):null\}return (\w+)\}/g, (_, made, draw, element, map, zoom, config, state, cache, kept) => {
      found += 1;
      return `let ${made}=${draw}(${element},${map},${zoom},${config},${state});return ${made}?(${cache}.set(${element},${made}),wdMade(${made},${cache},${config}?.imageCache)):null}return wdRemember(${kept},${cache})}`;
    });
    if (found !== 1) this.error(`Excalidraw's bitmap cache was found ${found} times, expected once`);
    limitCanvasMemory.done = true;
    return { code: `import{made as wdMade,remember as wdRemember}from${JSON.stringify(fromHere("src/canvasBudget.js"))};${patched}`, map: null };
  },
  buildEnd(error) {
    if (!error && !limitCanvasMemory.done) this.error("Excalidraw's bitmap cache wasn't found");
  },
};

export default defineConfig({
  base: "./",
  plugins: [react(), limitCanvasMemory, useOutDir, copyExcalidrawFonts, copyPdfFiles, writeServiceWorker],
  define: { "process.env.IS_PREACT": JSON.stringify("false") },
  // Schools keep iPads for a long time: iPadOS 15 is the last one for many of them.
  build: { outDir, emptyOutDir: true, target: ["es2021", "safari15", "chrome100", "firefox100"] },
});

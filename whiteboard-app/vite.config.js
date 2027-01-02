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

// The board reads things other people made: shared links, what others draw in a live session,
// imported files. This tells the browser to run scripts only from this site and the two
// analytics hosts, and never a script written into the page, so a hole in any of that can't
// turn into code running on someone's boards. Build only: the dev server needs inline scripts.
// 'unsafe-eval' stays because Excalidraw's font code (used when saving an SVG) builds
// functions at run time; without it the saved file loses its embedded fonts.
const CSP = [
  "script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ");
const contentSecurityPolicy = {
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml(html) {
    if (/<script(?![^>]*\b(src|type="application\/ld\+json"))[^>]*>/.test(html)) {
      throw new Error("index.html has an inline script, which the Content-Security-Policy would block");
    }
    return html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}">`);
  },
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

// Changes inside Excalidraw that it has no setting for. The build stops if an Excalidraw
// update moves this code.
const PATCHES = [
  {
    // Connects src/canvasBudget.js to its bitmap cache.
    file: /chunk-[^/]+\.js$/,
    has: "containingFrameOpacity!==",
    find: /let (\w+)=(\w+)\((\w+),(\w+),(\w+),(\w+),(\w+)\);return \1\?\((\w+)\.set\(\3,\1\),\1\):null\}return (\w+)\}/g,
    replace: (_, made, draw, element, map, zoom, config, state, cache, kept) => (
      `let ${made}=${draw}(${element},${map},${zoom},${config},${state});return ${made}?(${cache}.set(${element},${made}),wdMade(${made},${cache},${config}?.imageCache)):null}return wdRemember(${kept},${cache})}`
    ),
    head: `import{made as wdMade,remember as wdRemember}from${JSON.stringify(fromHere("src/canvasBudget.js"))};`,
  },
  {
    // Leaves pen strokes to src/eraser.js. On a slow device Excalidraw's eraser skips ahead
    // in a straight line and would take whole pieces that nobody rubbed over.
    file: /index\.js$/,
    has: "handleEraser",
    find: /if\((\w+)\.locked\)return;(?=if\(\w+\.altKey\?this\.elementsPendingErasure)/g,
    replace: (match, element) => `${match}if(wdIsStroke(${element}))continue;`,
    head: `import{isCuttable as wdIsStroke}from${JSON.stringify(fromHere("src/strokes.js"))};`,
  },
  {
    file: /index\.js$/,
    has: "handleEraser",
    find: /\.forEach\((\w+)=>this\.elementsPendingErasure\.add\(\1\.id\)\)/g,
    replace: (_, element) => `.forEach(${element}=>wdIsStroke(${element})||this.elementsPendingErasure.add(${element}.id))`,
    head: "",
  },
  // The board's paper, src/paper.js: on the canvas, then in an exported SVG.
  {
    file: /chunk-[^/]+\.js$/,
    has: "containingFrameOpacity!==",
    find: /isExporting:(\w+)\}=\w+,\[(\w+),(\w+)\]=.{0,220}?(\w+)\.scale\((\w+)\.zoom\.value,\5\.zoom\.value\),/g,
    replace: (match, exporting, width, height, context, state) => (
      `${match}wdDrawPaper(${context},${state},${width}/${state}.zoom.value,${height}/${state}.zoom.value,${exporting}),`
    ),
    head: `import{drawPaper as wdDrawPaper,addPaperToSvg as wdPaperSvg}from${JSON.stringify(fromHere("src/paper.js"))};`,
  },
  {
    file: /chunk-[^/]+\.js$/,
    has: "containingFrameOpacity!==",
    find: /(\w+)\.exportBackground&&\w+\)\{let (\w+)=(\w+)\.ownerDocument.{0,160}?"width",`\$\{(\w+)\}`.{0,40}?`\$\{(\w+)\}`\),\2\.setAttribute\("fill",\w+\),\3\.appendChild\(\2\)(?=\}.{0,200}?offsetX:(\w+),offsetY:(\w+))/g,
    replace: (match, state, rect, svg, width, height, x, y) => `${match},wdPaperSvg(${svg},${state},${x},${y},${width},${height})`,
    head: "",
  },
  {
    // Shows our library, src/LibraryPanel.jsx, in place of Excalidraw's.
    file: /index\.js$/,
    has: "handleEraser",
    find: /(\w+=\w+\(\(\)=>\{)(?=let (\w+)=(\w+)\(\),\{onInsertElements:\w+\}=\2,\w+=\w+\(\),)/g,
    replace: (match, start, app, useApp) => `${start}return wdLibrary(${useApp}());`,
    head: `import{renderLibrary as wdLibrary}from${JSON.stringify(fromHere("src/librarySlot.js"))};`,
  },
  // Pencil and highlighter, src/penStrokes.js: their shape, color and blending, the same
  // in an exported SVG, and the mark a new stroke gets.
  {
    file: /chunk-[^/]+\.js$/,
    has: "containingFrameOpacity!==",
    find: /=(\{simulatePressure:(\w+)\.simulatePressure,size:\2\.strokeWidth\*4\.25,.{0,160}?lastCommittedPoint\})/g,
    replace: (_, options, element) => `=wdStrokeOptions(${element},${options})`,
    head: `import{strokeOptions as wdStrokeOptions,setInk as wdSetInk,setBlend as wdSetBlend,setSvgInk as wdSvgInk}from${JSON.stringify(fromHere("src/penStrokes.js"))};`,
  },
  {
    file: /chunk-[^/]+\.js$/,
    has: "containingFrameOpacity!==",
    find: /(\w+)\.fillStyle=(\w+)\.strokeColor,(?=\1\.fill\(\w+\),\1\.restore\(\))/g,
    replace: (_, context, element) => `wdSetInk(${context},${element}),`,
    head: "",
  },
  {
    file: /chunk-[^/]+\.js$/,
    has: "containingFrameOpacity!==",
    find: /case"freedraw":\{if\((?=\w+\.generateElementShape\((\w+),null\),(\w+)\.isExporting\)\{.{0,400}?if\(!(\w+)\)return;\w+\(\3,(\w+),\2,(\w+),\w+\))/g,
    replace: (match, element, config, _, context, state) => `${match}wdSetBlend(${context},${element},${config}.isExporting,${state}.theme),`,
    head: "",
  },
  {
    file: /chunk-[^/]+\.js$/,
    has: "containingFrameOpacity!==",
    find: /(\w+)\.globalAlpha=1(?=\},\w+=new WeakMap\(\[\]\))/g,
    replace: (match, context) => `${match},${context}.globalCompositeOperation="source-over"`,
    head: "",
  },
  {
    file: /chunk-[^/]+\.js$/,
    has: "containingFrameOpacity!==",
    find: /let (\w+)=(\w+)\.ownerDocument\.createElementNS\(\w+,"path"\);\1\.setAttribute\("fill",(\w+)\.strokeColor\),\1\.setAttribute\("d",\w+\(\3\)\),(\w+)\.appendChild\(\1\);/g,
    replace: (match, path, svg, element, group) => `${match}wdSvgInk(${path},${group},${svg},${element});`,
    head: "",
  },
  {
    file: /index\.js$/,
    has: "handleEraser",
    find: /simulatePressure:(\w+),locked:!1,/g,
    replace: (match) => `${match}customData:wdNewStroke(),`,
    head: `import{newStrokeData as wdNewStroke}from${JSON.stringify(fromHere("src/penStrokes.js"))};`,
  },
];

const patchExcalidraw = {
  name: "patch-excalidraw",
  apply: "build",
  buildStart() { patchExcalidraw.applied = new Set(); },
  transform(code, id) {
    if (!id.includes("@excalidraw/excalidraw/dist/prod/")) return null;
    let patched = code;
    for (const patch of PATCHES) {
      if (!patch.file.test(id) || !code.includes(patch.has)) continue;
      let found = 0;
      patched = patched.replace(patch.find, (...match) => { found += 1; return patch.replace(...match); });
      if (found !== 1) this.error(`Excalidraw patch ${patch.find} matched ${found} times, expected once`);
      patched = patch.head + patched;
      patchExcalidraw.applied.add(patch);
    }
    return patched === code ? null : { code: patched, map: null };
  },
  buildEnd(error) {
    if (!error && patchExcalidraw.applied.size !== PATCHES.length) this.error("Not every Excalidraw patch was applied");
  },
};

export default defineConfig({
  base: "./",
  plugins: [react(), contentSecurityPolicy, patchExcalidraw, useOutDir, copyExcalidrawFonts, copyPdfFiles, writeServiceWorker],
  define: { "process.env.IS_PREACT": JSON.stringify("false") },
  // Schools keep iPads for a long time: iPadOS 15 is the last one for many of them.
  build: { outDir, emptyOutDir: true, target: ["es2021", "safari15", "chrome100", "firefox100"] },
});

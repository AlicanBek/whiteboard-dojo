// Diagram links: /whiteboard/#mermaid=<url-encoded Mermaid>&title=<optional title>
//
// AI assistants are good at writing Mermaid, so any of them can build one of these
// links without an integration. The diagram travels in the #fragment, which browsers
// never send to a server, and opens as a new board of real, editable shapes.

import { NORMAL_FONT_FAMILY } from "./challenge.js";

const MAX_SOURCE_CHARS = 20000;

// URLSearchParams would turn "+" into a space, which can break Mermaid, so the
// fragment is split and decoded by hand.
function readHashParams() {
  const params = {};
  for (const part of location.hash.slice(1).split("&")) {
    const eq = part.indexOf("=");
    if (eq < 1) continue;
    try {
      params[part.slice(0, eq)] = decodeURIComponent(part.slice(eq + 1));
    } catch {
      params[part.slice(0, eq)] = part.slice(eq + 1);
    }
  }
  return params;
}

export function readDiagramFromUrl() {
  const params = readHashParams();
  const source = params.mermaid?.trim();
  if (!source || source.length > MAX_SOURCE_CHARS) return null;
  const title = params.title?.trim().slice(0, 80) || null;
  return { source, title };
}

export function clearDiagramFromUrl() {
  history.replaceState(null, "", `${location.origin}${location.pathname}`);
}

// Same look as everything else on the board: the clean "Normal" font and straight lines.
function restyle(el) {
  const styled = { ...el, roughness: 0 };
  if (el.type === "text") styled.fontFamily = NORMAL_FONT_FAMILY;
  if (el.label) styled.label = { ...el.label, fontFamily: NORMAL_FONT_FAMILY };
  return styled;
}

// Excalidraw expects a line's first point at [0, 0], with x/y holding its position.
// The converter can leave it slightly off when it snaps bound arrows to shapes, and
// then dragging an endpoint makes the line vanish or jump. Shift it back into place.
export function normalizeLinear(el) {
  if ((el.type !== "arrow" && el.type !== "line") || !el.points?.length) return el;
  const [ox, oy] = el.points[0];
  if (ox === 0 && oy === 0) return el;
  return { ...el, x: el.x + ox, y: el.y + oy, points: el.points.map(([px, py]) => [px - ox, py - oy]) };
}

function convert(convertToExcalidrawElements, elements) {
  return convertToExcalidrawElements(elements.map(restyle), { regenerateIds: true }).map(normalizeLinear);
}

// Templates can also be drawn straight from Excalidraw element skeletons, for layouts
// Mermaid can't express (mind maps, Venn diagrams, wireframes, timelines).
async function skeletonElements(skeleton) {
  const { convertToExcalidrawElements } = await import("@excalidraw/excalidraw");
  return { elements: convert(convertToExcalidrawElements, skeleton), files: {} };
}

// The converter pulls in Mermaid, which is large, so it only loads when a link needs it.
// Accepts a Mermaid string, or a diagram object with either `source` or `skeleton`.
export async function diagramElements(diagram) {
  if (diagram && typeof diagram === "object") {
    if (Array.isArray(diagram.skeleton)) return skeletonElements(diagram.skeleton);
    diagram = diagram.source;
  }
  const source = diagram;
  const [{ parseMermaidToExcalidraw }, { convertToExcalidrawElements }] = await Promise.all([
    import("@excalidraw/mermaid-to-excalidraw"),
    import("@excalidraw/excalidraw"),
  ]);
  // Mermaid sizes each box around its text. Measuring with the board's own font keeps
  // longer labels from wrapping mid-word inside shapes that came out too narrow.
  const { elements, files } = await parseMermaidToExcalidraw(source, {
    fontFamily: "Nunito",
    themeVariables: { fontFamily: "Nunito" },
  });
  return {
    elements: convert(convertToExcalidrawElements, elements),
    files: files || {},
  };
}

// Template links: /whiteboard/#template=<slug> opens one of the built-in templates.
export function readTemplateSlugFromUrl() {
  const slug = readHashParams().template?.trim();
  return slug && /^[a-z0-9-]{1,40}$/.test(slug) ? slug : null;
}

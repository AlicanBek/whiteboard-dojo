// Pencil and highlighter, next to Excalidraw's own pen. A stroke remembers what it was
// drawn with in customData, which Excalidraw keeps when it saves, copies and sends elements.
// Older copies of the board show such a stroke as a normal pen stroke.
// vite.config.js connects the functions marked "for Excalidraw".
import { CaptureUpdateAction, newElementWith } from "@excalidraw/excalidraw";
import { PENS, penOf, setPenForNewStrokes } from "./penStrokes.js";
import { track } from "./track.js";

const HIGHLIGHTER_STYLE = { currentItemStrokeColor: "#ffd43b", currentItemStrokeWidth: 2, currentItemOpacity: 100 };
const STYLE_KEYS = Object.keys(HIGHLIGHTER_STYLE);
const pick = (appState) => Object.fromEntries(STYLE_KEYS.map((key) => [key, appState[key]]));

let pen = "pen"; // picked for the drawing tool
let highlighter = HIGHLIGHTER_STYLE; // its color and width, kept while other tools are used
let ordinary = null; // everything else's color and width, while the highlighter's are in place

const wantsHighlighter = (appState) => pen === "highlighter" && appState.activeTool.type === "freedraw";

// A highlighter is yellow, but nobody wants the next arrow or letter in that yellow. So it
// has its own color and width, swapped in only while it's in hand. Returns what to change.
function swapStyle(appState) {
  const wanted = wantsHighlighter(appState);
  if (wanted === Boolean(ordinary)) return null;
  if (wanted) {
    ordinary = pick(appState);
    return highlighter;
  }
  highlighter = pick(appState);
  const back = ordinary;
  ordinary = null;
  return back;
}

function setPen(value) {
  pen = value;
  setPenForNewStrokes(value);
}

// Called on every change of the board, which includes picking another tool.
export function followTool(api, appState) {
  const change = swapStyle(appState);
  if (change) api.updateScene({ appState: change, captureUpdate: CaptureUpdateAction.NEVER });
  // For the stroke being drawn, which sits on a layer of its own; see styles.css.
  document.documentElement.toggleAttribute("data-highlighting", wantsHighlighter(appState));
}

// What to save with a board: never the highlighter's color as everybody else's.
export const ordinaryStyle = (appState) => (ordinary ? { ...appState, ...ordinary } : appState);

// Another board is about to open, with colors of its own.
export function putPenDown() {
  const back = ordinary;
  ordinary = null;
  setPen("pen");
  return back;
}

// Excalidraw's side panel asks for an action with this name whenever pen strokes are being
// drawn or are selected, and shows nothing when there is none.
export function penAction(Picker) {
  const isStroke = (el, appState) => appState.selectedElementIds[el.id] && el.type === "freedraw" && !el.isDeleted;
  return {
    name: "changeStrokeShape",
    label: "wd.pen",
    trackEvent: false,
    perform(elements, appState, value) {
      if (!PENS.includes(value)) return false;
      track("pen_changed", { pen: value });
      const base = ordinary ?? pick(appState);
      let changed = false;
      const next = elements.map((el) => {
        if (!isStroke(el, appState) || penOf(el) === value) return el;
        changed = true;
        const color = value === "highlighter" ? highlighter.currentItemStrokeColor
          : penOf(el) === "highlighter" ? base.currentItemStrokeColor : el.strokeColor;
        const { pen: _, ...customData } = el.customData ?? {};
        return newElementWith(el, { strokeColor: color, customData: value === "pen" ? customData : { ...customData, pen: value } });
      });
      if (appState.activeTool.type === "freedraw") setPen(value);
      return {
        elements: next,
        appState: { ...appState, ...swapStyle(appState) },
        captureUpdate: changed ? CaptureUpdateAction.IMMEDIATELY : CaptureUpdateAction.EVENTUALLY,
      };
    },
    PanelComponent({ elements, appState, updateData }) {
      const kinds = new Set(elements.filter((el) => isStroke(el, appState)).map(penOf));
      const value = kinds.size ? (kinds.size === 1 ? [...kinds][0] : null) : pen;
      return <Picker value={value} onChange={updateData} />;
    },
  };
}

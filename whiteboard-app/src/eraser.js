// Lets the eraser rub out part of a pen stroke. Excalidraw's own eraser removes any stroke
// it touches as a whole.
//
// While the eraser moves, the strokes under it are cut just ahead of Excalidraw, so its
// eraser finds nothing there to remove. Shapes, text, images and grouped strokes still go
// the way they always did.
import { CaptureUpdateAction, newElementWith, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";

const RADIUS = 10; // screen pixels; Excalidraw's own reach is 8, so a cut always clears it
const STEP = 1.5; // how finely a stroke is measured near the eraser
const PINCH_MS = 400; // a second finger this soon means the first one was the start of a pinch
const MIN_LENGTH = 3; // crumbs shorter than this are dropped

function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const along = length ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - ax - along * dx, py - ay - along * dy);
}

// Stroke points on the board, with rotation applied: [x, y, pressure].
function boardPoints(el) {
  // Points can run left of or above the first one, so the middle comes from the points.
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of el.points) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const mx = el.x + (minX + maxX) / 2;
  const my = el.y + (minY + maxY) / 2;
  const cos = Math.cos(el.angle || 0);
  const sin = Math.sin(el.angle || 0);
  return el.points.map(([x, y], i) => {
    const dx = el.x + x - mx;
    const dy = el.y + y - my;
    return [mx + dx * cos - dy * sin, my + dx * sin + dy * cos, el.pressures?.[i] ?? 0.5];
  });
}

// What's left of a stroke after the eraser went from a to b: null if it wasn't touched,
// otherwise the remaining runs of points.
export function cutStroke(points, a, b, radius) {
  const inside = ([x, y]) => distanceToSegment(x, y, a.x, a.y, b.x, b.y) <= radius;
  const runs = [];
  let run = [];
  let touched = false;
  // Points measured in between are only kept where a cut ends. More of them would read as
  // slow drawing, and slow drawing comes out thicker.
  const end = () => {
    const kept = run.filter((point, i) => !point.between || i === 0 || i === run.length - 1);
    if (kept.length) runs.push(kept);
    run = [];
  };
  points.forEach((point, i) => {
    const previous = points[i - 1];
    if (previous) {
      const length = Math.hypot(point[0] - previous[0], point[1] - previous[1]);
      const middle = [(point[0] + previous[0]) / 2, (point[1] + previous[1]) / 2];
      if (distanceToSegment(middle[0], middle[1], a.x, a.y, b.x, b.y) <= radius + length / 2) {
        const steps = Math.ceil(length / Math.min(STEP, radius / 4));
        for (let s = 1; s < steps; s += 1) {
          const k = s / steps;
          const between = point.map((value, n) => previous[n] + (value - previous[n]) * k);
          between.between = true;
          if (inside(between)) { touched = true; end(); } else run.push(between);
        }
      }
    }
    if (inside(point)) { touched = true; end(); } else run.push(point);
  });
  end();
  return touched ? runs : null;
}

function runLength(run) {
  let total = 0;
  for (let i = 1; i < run.length; i += 1) total += Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]);
  return total;
}

function strokeShape(el, run) {
  const [x0, y0] = run[0];
  const points = run.map(([x, y]) => [x - x0, y - y0]);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return {
    x: x0,
    y: y0,
    angle: 0,
    points,
    pressures: el.simulatePressure ? [] : run.map((p) => p[2]),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
    lastCommittedPoint: points[points.length - 1], // without it the end is drawn short
  };
}

// Returns a function that removes the listeners.
export function installStrokeEraser(api) {
  let gesture = null; // { pointerId, pointerType, startedAt, last, start, originals: Map(id -> element), pieces: Set(id) }
  let spaceHeld = false;

  const boardPoint = (event) => viewportCoordsToSceneCoords(event, api.getAppState());

  const cut = (a, b) => {
    const zoom = api.getAppState().zoom.value;
    let changed = false;
    const next = [];
    for (const el of api.getSceneElementsIncludingDeleted()) {
      if (el.type !== "freedraw" || el.isDeleted || el.locked || el.groupIds.length || el.points.length < 2) {
        next.push(el);
        continue;
      }
      const radius = RADIUS / zoom + el.strokeWidth;
      const points = boardPoints(el);
      const runs = cutStroke(points, a, b, radius);
      if (!runs) {
        next.push(el);
        continue;
      }
      changed = true;
      if (!gesture.originals.has(el.id) && !gesture.pieces.has(el.id)) gesture.originals.set(el.id, el);
      const left = runs.filter((run) => run.length > 1 && runLength(run) >= MIN_LENGTH / zoom);
      if (!left.length) {
        next.push(newElementWith(el, { isDeleted: true }));
        continue;
      }
      // The first piece stays the same element, so rubbing along a stroke doesn't leave a
      // trail of deleted ones behind for a live session to carry.
      next.push(newElementWith(el, strokeShape(el, left[0])));
      for (const run of left.slice(1)) {
        const id = crypto.randomUUID();
        gesture.pieces.add(id);
        next.push({
          ...el,
          ...strokeShape(el, run),
          id,
          index: null,
          seed: Math.floor(Math.random() * 2 ** 31),
          version: 1,
          versionNonce: Math.floor(Math.random() * 2 ** 31),
          updated: Date.now(),
        });
      }
    }
    if (changed) api.updateScene({ elements: next, captureUpdate: CaptureUpdateAction.NEVER });
  };

  // The cuts so far aren't in the undo history. Going back to the start and forward again in
  // one go records the whole gesture as a single step.
  const finish = () => {
    const { originals, pieces } = gesture;
    gesture = null;
    if (!originals.size) return;
    const after = api.getSceneElementsIncludingDeleted();
    const before = after.filter((el) => !pieces.has(el.id)).map((el) => originals.get(el.id) ?? el);
    api.updateScene({ elements: before, captureUpdate: CaptureUpdateAction.NEVER });
    api.updateScene({ elements: after, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
  };

  // Puts everything back the way it was when the finger came down, including shapes that
  // Excalidraw's own eraser took. Versions go up, so people in a live session get it too.
  const restore = ({ start, pieces }) => {
    let changed = false;
    const elements = api.getSceneElementsIncludingDeleted().map((el) => {
      if (pieces.has(el.id)) { changed = true; return newElementWith(el, { isDeleted: true }); }
      const before = start.get(el.id);
      if (!before || before.isDeleted || (!el.isDeleted && el.points === before.points)) return el;
      changed = true;
      return { ...before, version: el.version + 1, versionNonce: Math.floor(Math.random() * 2 ** 31), updated: Date.now() };
    });
    if (changed) api.updateScene({ elements, captureUpdate: CaptureUpdateAction.NEVER });
  };

  const onDown = (event) => {
    // Once a pencil is used, Excalidraw stops drawing with fingers. A resting hand must not
    // erase either.
    if (event.pointerType === "touch" && api.getAppState().penMode) return;
    if (gesture) {
      const pinch = event.pointerType === "touch" && performance.now() - gesture.startedAt < PINCH_MS;
      const over = gesture;
      if (!pinch) return finish();
      gesture = null;
      setTimeout(() => restore(over)); // after Excalidraw has ended its own erasing
      return;
    }
    if (!event.target.closest?.(".excalidraw canvas") || spaceHeld || event.altKey) return;
    const penEraser = event.button === 5;
    const { activeTool, viewModeEnabled } = api.getAppState();
    if (viewModeEnabled || !(penEraser || (activeTool.type === "eraser" && event.button === 0))) return;
    const point = boardPoint(event);
    gesture = { pointerId: event.pointerId, pointerType: event.pointerType, startedAt: performance.now(), last: point, start: new Map(api.getSceneElementsIncludingDeleted().map((el) => [el.id, el])), originals: new Map(), pieces: new Set() };
    cut(point, point);
  };

  const onMove = (event) => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    if (event.altKey) { gesture.last = boardPoint(event); return; } // Alt brings things back in Excalidraw
    const point = boardPoint(event);
    cut(gesture.last, point);
    gesture.last = point;
  };

  const onUp = (event) => {
    if (gesture && event.pointerId === gesture.pointerId) finish();
  };

  const onKey = (event) => {
    if (event.code === "Space") spaceHeld = event.type === "keydown";
  };
  const onBlur = () => { spaceHeld = false; };

  const listeners = { pointerdown: onDown, pointermove: onMove, pointerup: onUp, pointercancel: onUp, keydown: onKey, keyup: onKey, blur: onBlur };
  for (const [type, handler] of Object.entries(listeners)) window.addEventListener(type, handler, true);
  return () => {
    for (const [type, handler] of Object.entries(listeners)) window.removeEventListener(type, handler, true);
  };
}

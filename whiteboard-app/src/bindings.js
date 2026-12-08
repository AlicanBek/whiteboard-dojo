// Excalidraw 0.18 keeps an arrow bound to its old shape when you drop that end onto the
// shape its other end is already attached to. The line then collapses, disappears while
// you edit it, and jumps back to the old shape the next time that shape moves.
// After each pointer up we look for arrow ends that sit far away from the shape they
// claim to be bound to, and let go of those bindings.

const SLACK = 12;

function rotate(x, y, cx, cy, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = x - cx;
  const dy = y - cy;
  return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
}

function endpoint(arrow, index) {
  const [px, py] = arrow.points[index];
  const x = arrow.x + px;
  const y = arrow.y + py;
  if (!arrow.angle) return [x, y];
  const xs = arrow.points.map((p) => arrow.x + p[0]);
  const ys = arrow.points.map((p) => arrow.y + p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return rotate(x, y, cx, cy, arrow.angle);
}

function isNear(shape, [x, y], gap) {
  const cx = shape.x + shape.width / 2;
  const cy = shape.y + shape.height / 2;
  const [lx, ly] = shape.angle ? rotate(x, y, cx, cy, -shape.angle) : [x, y];
  const pad = Math.max(gap || 0, 0) + SLACK + (shape.strokeWidth || 0);
  return (
    lx >= shape.x - pad &&
    lx <= shape.x + shape.width + pad &&
    ly >= shape.y - pad &&
    ly <= shape.y + shape.height + pad
  );
}

function bump(el, changes) {
  return { ...el, ...changes, version: el.version + 1, versionNonce: Math.floor(Math.random() * 2 ** 31), updated: Date.now() };
}

// Returns the elements to update, or null when every binding is fine.
export function staleBindingFixes(elements) {
  const byId = new Map(elements.map((el) => [el.id, el]));
  const arrowFixes = new Map();
  const dropped = new Map(); // shape id -> Set of arrow ids to drop from boundElements

  for (const el of elements) {
    if (el.isDeleted || el.type !== "arrow" || el.points.length < 2) continue;
    const ends = [
      ["startBinding", 0],
      ["endBinding", el.points.length - 1],
    ];
    for (const [key, index] of ends) {
      const binding = el[key];
      if (!binding) continue;
      const shape = byId.get(binding.elementId);
      if (shape && !shape.isDeleted && isNear(shape, endpoint(el, index), binding.gap)) continue;
      arrowFixes.set(el.id, { ...(arrowFixes.get(el.id) || {}), [key]: null });
      if (shape) {
        if (!dropped.has(shape.id)) dropped.set(shape.id, new Set());
        dropped.get(shape.id).add(el.id);
      }
    }
  }
  if (!arrowFixes.size) return null;

  const updates = [];
  for (const [id, changes] of arrowFixes) {
    const arrow = byId.get(id);
    // An arrow may still be bound to the same shape through its other end.
    const kept = [];
    if (arrow.startBinding && !("startBinding" in changes)) kept.push(arrow.startBinding.elementId);
    if (arrow.endBinding && !("endBinding" in changes)) kept.push(arrow.endBinding.elementId);
    updates.push(bump(arrow, changes));
    for (const shapeId of kept) dropped.get(shapeId)?.delete(id);
  }
  for (const [shapeId, arrowIds] of dropped) {
    if (!arrowIds.size) continue;
    const shape = byId.get(shapeId);
    updates.push(bump(shape, { boundElements: (shape.boundElements || []).filter((b) => !arrowIds.has(b.id)) }));
  }
  return updates;
}

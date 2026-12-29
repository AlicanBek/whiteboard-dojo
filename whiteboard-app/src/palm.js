// Writing with a pencil means resting a hand on the screen. Tablets hide most of those
// touches from the page, not all of them, and Excalidraw takes a hand plus a pencil for a
// two-finger pinch: the board slides away and the stroke is lost. While a pencil is on the
// board, touches don't count.
export function installPalmGuard() {
  const touches = new Map(); // pointerId -> canvas, fingers on the board
  const ignored = new Set(); // pointerIds hidden from the board until they lift
  let pencil = null; // pointerId

  const hide = (event) => event.stopImmediatePropagation();
  const onBoard = (event) => event.target.closest?.(".excalidraw") && event.target.tagName === "CANVAS";

  const onDown = (event) => {
    if (!onBoard(event)) return;
    if (event.pointerType === "pen") {
      // The hand often lands first. The board is told those touches are over.
      for (const [pointerId, canvas] of touches) {
        canvas.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId, pointerType: "touch" }));
        ignored.add(pointerId);
      }
      touches.clear();
      pencil = event.pointerId;
    } else if (event.pointerType === "touch") {
      ignored.delete(event.pointerId);
      if (pencil === null) touches.set(event.pointerId, event.target);
      else { ignored.add(event.pointerId); hide(event); }
    }
  };
  const onMove = (event) => { if (ignored.has(event.pointerId)) hide(event); };
  const onUp = (event) => {
    if (event.pointerId === pencil) pencil = null;
    touches.delete(event.pointerId);
    if (ignored.delete(event.pointerId)) hide(event);
  };
  const reset = () => { pencil = null; touches.clear(); ignored.clear(); };

  const listeners = { pointerdown: onDown, pointermove: onMove, pointerup: onUp, pointercancel: onUp, blur: reset };
  for (const [type, handler] of Object.entries(listeners)) window.addEventListener(type, handler, true);
  return () => {
    for (const [type, handler] of Object.entries(listeners)) window.removeEventListener(type, handler, true);
  };
}

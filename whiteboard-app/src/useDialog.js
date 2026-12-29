import { useEffect, useRef } from "react";

// Shared by the dialogs over the board: Escape closes them, and the keyboard belongs to the
// dialog while it's open and goes back to the canvas afterwards. Without that, Excalidraw
// keeps reading the keys as drawing shortcuts.
export function useDialog(onClose) {
  const dialog = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    dialog.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.querySelector(".excalidraw")?.focus({ preventScroll: true });
    };
  }, []);

  return dialog;
}

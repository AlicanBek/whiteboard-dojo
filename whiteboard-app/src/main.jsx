import "./asset-path.js";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@excalidraw/excalidraw/index.css";
import "./styles.css";
import App from "./App.jsx";
import { readHashParams } from "./hash.js";
import { keepForOffline } from "./offline.js";
import { loadLanguage, preferredLanguage, rememberLanguage } from "./i18n.js";

(async () => {
  const code = await loadLanguage(preferredLanguage());
  // Coming from a page in this language: keep it on the next visit too, and take it out
  // of the address so a reload doesn't undo a change made in the menu.
  if (readHashParams().lang) {
    rememberLanguage(code);
    const rest = location.hash.slice(1).split("&").filter((part) => !part.startsWith("lang="));
    history.replaceState(null, "", location.pathname + location.search + (rest.length ? `#${rest.join("&")}` : ""));
  }
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  keepForOffline();
})();

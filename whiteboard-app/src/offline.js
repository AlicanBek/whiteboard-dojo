// Keeps a copy of the board app in this browser, so it opens without a connection.
export function keepForOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const start = async () => {
    try {
      await navigator.serviceWorker.register("./sw.js");
      const { active } = await navigator.serviceWorker.ready;
      // Fonts and tools load as they're used, so look once more a little later.
      const send = () => active.postMessage({
        type: "keep",
        urls: [...new Set(performance.getEntriesByType("resource").map((entry) => entry.name))].filter((url) => url.startsWith(location.origin)),
      });
      send();
      setTimeout(send, 20000);
    } catch { /* private window or storage blocked: the board just needs a connection */ }
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}

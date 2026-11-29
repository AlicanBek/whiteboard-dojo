// Sends a Google Analytics event. Only names and small labels are sent, never board content.
// gtag comes from js/consent.js and only reports on the live site, after someone accepts cookies.
export function track(name, params = {}) {
  window.gtag?.("event", name, params);
}

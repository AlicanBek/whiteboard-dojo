// Reads "#key=value&key=value" from the address.
// URLSearchParams would turn "+" into a space, which can break Mermaid, so the
// fragment is split and decoded by hand.
export function readHashParams() {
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

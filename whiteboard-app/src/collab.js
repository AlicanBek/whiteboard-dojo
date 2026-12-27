// Live sessions: everyone in a room edits the same board in real time.
//
// The relay (collab-worker/) only forwards messages. Everything sent through it is
// encrypted here with AES-GCM, and the key only travels in the link's #fragment,
// which browsers never send to a server. So the relay can't read the board.

const RELAY_URL = import.meta.env.VITE_COLLAB_URL || "ws://localhost:8787";
const HASH_PREFIX = "#room=";
const RECONNECT_DELAYS_MS = [1000, 2000, 5000, 10000, 30000];
const UNREACHABLE_AFTER = 3; // failed tries before the dialog says so

function toBase64Url(bytes) {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text) {
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export function newRoom() {
  const roomId = toBase64Url(crypto.getRandomValues(new Uint8Array(15)));
  const key = toBase64Url(crypto.getRandomValues(new Uint8Array(16)));
  return { roomId, key };
}

export function readRoomFromUrl() {
  if (!location.hash.startsWith(HASH_PREFIX)) return null;
  const [roomId, key] = location.hash.slice(HASH_PREFIX.length).split(",");
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(roomId || "") || !key) return null;
  return { roomId, key };
}

export function roomLink({ roomId, key }) {
  return `${location.origin}${location.pathname}${HASH_PREFIX}${roomId},${key}`;
}

export function setRoomInUrl(room) {
  const url = room ? roomLink(room) : `${location.origin}${location.pathname}`;
  history.replaceState(null, "", url);
}

// Opens the room and keeps it open. Callbacks: onMessage(payload, from),
// onPeerJoined(id), onPeerLeft(id), onStatus("connecting" | "connected" | "full" | "unreachable" | "closed").
export class LiveSession {
  constructor(room, handlers) {
    this.room = room;
    this.handlers = handlers;
    this.selfId = null;
    this.peers = new Set();
    this.seniors = new Set(); // peers who were already here when this browser joined
    this.closed = false;
    this.attempt = 0;
    this.keyPromise = crypto.subtle.importKey("raw", fromBase64Url(room.key), "AES-GCM", false, [
      "encrypt",
      "decrypt",
    ]);
    this.connect();
  }

  connect() {
    if (this.closed) return;
    this.handlers.onStatus?.(this.attempt >= UNREACHABLE_AFTER ? "unreachable" : "connecting");
    const ws = new WebSocket(`${RELAY_URL}/room/${this.room.roomId}`);
    ws.binaryType = "arraybuffer";
    this.ws = ws;

    ws.onmessage = async (event) => {
      if (typeof event.data === "string") return this.onServerEvent(JSON.parse(event.data));
      try {
        const bytes = new Uint8Array(event.data);
        const plain = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: bytes.slice(0, 12) },
          await this.keyPromise,
          bytes.slice(12),
        );
        const { from, payload } = JSON.parse(new TextDecoder().decode(plain));
        this.handlers.onMessage?.(payload, from);
      } catch {
        // Wrong key or a damaged message: ignore it.
      }
    };

    ws.onclose = (event) => {
      if (this.ws !== ws) return;
      for (const id of this.peers) this.handlers.onPeerLeft?.(id);
      this.peers.clear();
      this.seniors.clear();
      if (this.closed) return this.handlers.onStatus?.("closed");
      if (event.code === 4001) {
        this.closed = true;
        return this.handlers.onStatus?.("full");
      }
      // Spread out, so a whole class doesn't come back in the same instant.
      const delay = RECONNECT_DELAYS_MS[Math.min(this.attempt, RECONNECT_DELAYS_MS.length - 1)] * (1 + Math.random() * 0.5);
      this.attempt += 1;
      this.selfId = null;
      setTimeout(() => this.connect(), delay);
    };
  }

  onServerEvent(event) {
    if (event.type === "welcome") {
      this.selfId = event.id;
      this.attempt = 0;
      this.peers = new Set(event.peers);
      this.seniors = new Set(event.peers);
      this.handlers.onStatus?.("connected");
      this.handlers.onWelcome?.(event.peers);
    } else if (event.type === "peer-joined") {
      this.peers.add(event.id);
      this.handlers.onPeerJoined?.(event.id);
    } else if (event.type === "peer-left") {
      this.peers.delete(event.id);
      this.seniors.delete(event.id);
      this.handlers.onPeerLeft?.(event.id);
    }
  }

  get isOpen() {
    return this.ws?.readyState === WebSocket.OPEN && this.selfId !== null;
  }

  async send(payload) {
    if (!this.isOpen || this.peers.size === 0) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify({ from: this.selfId, payload }));
    const cipher = new Uint8Array(
      await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await this.keyPromise, plain),
    );
    const message = new Uint8Array(iv.length + cipher.length);
    message.set(iv);
    message.set(cipher, iv.length);
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(message);
  }

  close() {
    this.closed = true;
    this.ws?.close();
  }
}

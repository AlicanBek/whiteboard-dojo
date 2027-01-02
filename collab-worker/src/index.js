// Live session relay for Whiteboard Dojo.
//
// Each room is a Durable Object. People in a room send end-to-end encrypted binary
// messages, and the room forwards them to everyone else in it. The key lives in the
// link's #fragment, so this code never sees what's on the board, and none of it is stored:
// when the last person leaves, the room is gone. All that's kept is one anonymous line per
// finished session: how many minutes it lasted and how many people were in it at most.
//
// Abuse limits keep usage inside the Workers Free plan. On that plan going over the
// daily quota only makes requests fail, it never creates a bill.

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?whiteboarddojo\.com$/,
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
];
const ROOM_ID = /^[A-Za-z0-9_-]{20,64}$/;
const MAX_PEERS = 32; // we promise 30; two spare for connections that dropped but haven't timed out
const MAX_MESSAGE_BYTES = 2 * 1024 * 1024; // room for a pasted image
const RATE_WINDOW_MS = 10_000;
const MAX_MESSAGES_PER_WINDOW = 300; // about 30 a second: cursors plus drawing
const MAX_BYTES_PER_WINDOW = 8 * 1024 * 1024;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/room\/([^/]+)$/);
    if (!match) return new Response("Not found", { status: 404 });
    if (!ROOM_ID.test(match[1])) return new Response("Bad room", { status: 400 });
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
    const origin = request.headers.get("Origin") || "";
    if (!ALLOWED_ORIGINS.some((re) => re.test(origin))) return new Response("Forbidden", { status: 403 });

    const room = env.ROOMS.get(env.ROOMS.idFromName(match[1]));
    return room.fetch(request);
  },
};

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request) {
    const sockets = this.state.getWebSockets();
    const { 0: client, 1: server } = new WebSocketPair();
    if (sockets.length >= MAX_PEERS) {
      // Accept just long enough to say why, so the board can show it instead of retrying.
      server.accept();
      server.close(4001, "Room is full");
      return new Response(null, { status: 101, webSocket: client });
    }

    const id = crypto.randomUUID().slice(0, 8);
    // Hibernation: the room costs nothing while people are connected but quiet.
    this.state.acceptWebSocket(server);

    // Every socket carries the session's start and peak, because the room itself forgets
    // its variables while it hibernates.
    const now = Date.now();
    const local = !/whiteboarddojo\.com$/.test(request.headers.get("Origin") || "");
    const session = { startedAt: now, people: sockets.length + 1, local };
    const infos = sockets.map((ws) => ws.deserializeAttachment()).filter((info) => info && !info.counted);
    for (const info of infos) {
      session.startedAt = Math.min(session.startedAt, info.startedAt ?? now);
      session.people = Math.max(session.people, info.people ?? 0);
    }
    sockets.forEach((ws) => {
      const info = ws.deserializeAttachment();
      if (info) ws.serializeAttachment({ ...info, startedAt: session.startedAt, people: session.people });
    });
    server.serializeAttachment({ id, windowStart: now, messages: 0, bytes: 0, ...session });

    const peers = infos.map((info) => info.id).filter(Boolean);
    server.send(JSON.stringify({ type: "welcome", id, peers }));
    this.broadcast(JSON.stringify({ type: "peer-joined", id }), server);

    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, message) {
    // Only encrypted binary payloads are relayed; the server's own events are text. The board
    // never sends text, so a socket that does is not the board: drop it before it can keep
    // waking the room for free.
    if (typeof message === "string") return ws.close(1003, "Binary only");
    const size = message.byteLength;
    if (size > MAX_MESSAGE_BYTES) return ws.close(1009, "Message too large");

    const info = ws.deserializeAttachment();
    if (!info) return ws.close(1011, "No session");
    const now = Date.now();
    if (now - info.windowStart > RATE_WINDOW_MS) {
      info.windowStart = now;
      info.messages = 0;
      info.bytes = 0;
    }
    info.messages += 1;
    info.bytes += size;
    ws.serializeAttachment(info);
    if (info.messages > MAX_MESSAGES_PER_WINDOW || info.bytes > MAX_BYTES_PER_WINDOW) {
      return ws.close(1008, "Too many messages");
    }

    this.broadcast(message, ws);
  }

  webSocketClose(ws) {
    return this.leave(ws);
  }

  webSocketError(ws) {
    return this.leave(ws);
  }

  async leave(ws) {
    const info = ws.deserializeAttachment();
    try { ws.close(); } catch { /* already closed */ }
    if (!info?.id) return;
    this.broadcast(JSON.stringify({ type: "peer-left", id: info.id }), ws);
    if (info.counted) return; // an error and a close can both arrive for the same socket
    ws.serializeAttachment({ ...info, counted: true });
    const othersHere = this.state.getWebSockets().some((other) => other !== ws && !other.deserializeAttachment()?.counted);
    if (!othersHere) await this.countSession(info);
  }

  // People reconnecting alone, or opening a link by mistake, aren't sessions worth counting.
  async countSession({ startedAt, people, local }) {
    const minutes = Math.round((Date.now() - startedAt) / 60_000);
    if (local || !startedAt || (people < 2 && minutes < 1)) return;
    try {
      await this.env.DB.prepare("INSERT INTO sessions (ended_at, minutes, people) VALUES (?, ?, ?)")
        .bind(new Date().toISOString(), minutes, people).run();
    } catch (error) {
      console.error("session not counted", error);
    }
  }

  broadcast(message, except) {
    for (const ws of this.state.getWebSockets()) {
      if (ws === except) continue;
      try { ws.send(message); } catch { /* closing */ }
    }
  }
}

// Collects the one-question survey shown on the whiteboard, and mails the answers.
//
// POST /answer saves what someone uses the board for, plus an optional message. A message
// is mailed right away; every Monday a summary of the week goes out, including how long
// live sessions lasted and how many people joined (written by collab-worker).
//
// No IP address, cookie or board content is stored. The daily caps keep a prankster from
// using up the free plan or flooding the inbox. Going over the plan never creates a bill.
import { EmailMessage } from "cloudflare:email";

const ALLOWED_ORIGIN = /^https:\/\/(www\.)?whiteboarddojo\.com$/;
const PURPOSES = {
  teach: "Ders vermek",
  learn: "Öğrenmek, ders çalışmak",
  work: "İş veya toplantı",
  interview: "Mülakat",
  personal: "Kişisel veya eğlence",
  other: "Başka bir şey",
};
const MAX_BODY_CHARS = 5000;
const MAX_MESSAGE_CHARS = 1000;
const MAX_ANSWERS_PER_DAY = 300; // a busy day so far is about ten
const MAX_MAILS_PER_DAY = 20; // anything past this still shows up in the Monday summary
const KEEP_MESSAGES_DAYS = 365;
const FROM = "survey@whiteboarddojo.com";
const DAY_MS = 86_400_000;

const daysAgo = (days) => new Date(Date.now() - days * DAY_MS).toISOString();

// Once a day is full, remember it here so a flood is turned away without asking the
// database again. Lives only as long as this copy of the Worker does.
let fullDay = "";

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    const allowed = ALLOWED_ORIGIN.test(origin) || (env.ALLOW_LOCAL === "yes" && /^http:\/\/localhost:\d+$/.test(origin));
    if (!allowed) return new Response("Forbidden", { status: 403 });
    const headers = { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
    const reply = (status) => new Response(null, { status, headers });

    if (new URL(request.url).pathname !== "/answer") return reply(404);
    if (request.method !== "POST") return reply(405);

    // The board sends plain text, so browsers skip the extra preflight request.
    const body = await request.text();
    if (body.length > MAX_BODY_CHARS) return reply(413);
    let data;
    try { data = JSON.parse(body); } catch { return reply(400); }
    const answer = readAnswer(data);
    if (!answer) return reply(400);

    const today = new Date().toISOString().slice(0, 10);
    if (fullDay === today) return reply(429);
    const { answers, messages } = await env.DB.prepare(
      "SELECT COUNT(*) AS answers, COUNT(message) AS messages FROM answers WHERE created_at >= ?",
    ).bind(today).first();
    if (answers >= MAX_ANSWERS_PER_DAY) {
      fullDay = today;
      return reply(429);
    }

    // The choice arrives first and the message, if any, a bit later with the same id.
    // A message is only ever added once, so one answer can't send more than one mail.
    const saved = await env.DB.prepare(
      `INSERT INTO answers (id, created_at, purpose, message, lang, country, live) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET message = excluded.message
       WHERE answers.message IS NULL AND excluded.message IS NOT NULL`,
    ).bind(
      answer.id, new Date().toISOString(), answer.purpose, answer.message,
      answer.lang, request.cf?.country ?? null, answer.live ? 1 : 0,
    ).run();

    if (answer.message && saved.meta.changes > 0 && messages < MAX_MAILS_PER_DAY) {
      const country = request.cf?.country ?? "?";
      ctx.waitUntil(sendMail(env, "Whiteboard Dojo: yeni mesaj", [
        answer.message,
        "",
        "---",
        `Ne için kullanıyor: ${PURPOSES[answer.purpose]}`,
        `Dil: ${answer.lang ?? "?"}, ülke: ${country}, canlı oturumda: ${answer.live ? "evet" : "hayır"}`,
        "Yanıt vermek için mesajda e-posta adresi varsa oraya yaz. Bu mailin kendisi yanıtlanamaz.",
      ].join("\n")).catch((error) => console.error("mail failed", error)));
    }
    return reply(204);
  },

  async scheduled(_event, env) {
    await env.DB.prepare("UPDATE answers SET message = NULL WHERE message IS NOT NULL AND created_at < ?")
      .bind(daysAgo(KEEP_MESSAGES_DAYS)).run();
    await sendMail(env, "Whiteboard Dojo: haftalık özet", await weeklySummary(env.DB));
  },
};

function readAnswer(data) {
  if (!data || typeof data !== "object") return null;
  if (!/^[0-9a-f-]{36}$/.test(data.id) || !Object.hasOwn(PURPOSES, data.purpose)) return null;
  const message = typeof data.message === "string" ? data.message.trim().slice(0, MAX_MESSAGE_CHARS) : "";
  const lang = /^[a-z]{2}$/.test(data.lang) ? data.lang : null;
  return { id: data.id, purpose: data.purpose, message: message || null, lang, live: data.live === true };
}

async function weeklySummary(db) {
  const since = daysAgo(7);
  const [week, total, sessions, messages] = await db.batch([
    db.prepare("SELECT purpose, COUNT(*) AS n FROM answers WHERE created_at >= ? GROUP BY purpose ORDER BY n DESC").bind(since),
    db.prepare("SELECT purpose, COUNT(*) AS n FROM answers GROUP BY purpose ORDER BY n DESC"),
    db.prepare("SELECT minutes, people FROM sessions WHERE ended_at >= ? AND people >= 2").bind(since),
    db.prepare("SELECT created_at, purpose, country, message FROM answers WHERE created_at >= ? AND message IS NOT NULL ORDER BY created_at LIMIT 100").bind(since),
  ]);
  const counts = (rows) => {
    const sum = rows.reduce((n, r) => n + r.n, 0);
    return rows.length
      ? rows.map((r) => `  ${PURPOSES[r.purpose]}: ${r.n} (%${Math.round((100 * r.n) / sum)})`)
      : ["  Henüz yanıt yok."];
  };
  const live = sessions.results;
  const size = (min, max) => live.filter((s) => s.people >= min && s.people <= max).length;
  return [
    "Bu hafta board'u ne için kullanmışlar:",
    ...counts(week.results),
    "",
    "Başından beri:",
    ...counts(total.results),
    "",
    `Bu hafta en az iki kişilik canlı oturum: ${live.length}`,
    ...(live.length
      ? [
          `  Tipik süre: ${median(live.map((s) => s.minutes))} dakika`,
          `  2 kişi: ${size(2, 2)}, 3-5 kişi: ${size(3, 5)}, 6-15 kişi: ${size(6, 15)}, 16 ve üstü: ${size(16, Infinity)}`,
        ]
      : []),
    "",
    `Bu haftanın mesajları: ${messages.results.length}`,
    ...messages.results.flatMap((m) => ["", `${m.created_at.slice(0, 10)}, ${PURPOSES[m.purpose]}, ${m.country ?? "?"}`, m.message]),
  ].join("\n");
}

function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function base64(text) {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// Plain text only, and the body is base64, so nothing in a message can add mail headers.
async function sendMail(env, subject, text) {
  const raw = [
    `From: Whiteboard Dojo <${FROM}>`,
    `To: <${env.MAIL_TO}>`,
    `Subject: =?UTF-8?B?${base64(subject)}?=`,
    `Message-ID: <${crypto.randomUUID()}@whiteboarddojo.com>`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64(text).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");
  await env.MAIL.send(new EmailMessage(FROM, env.MAIL_TO, raw));
}

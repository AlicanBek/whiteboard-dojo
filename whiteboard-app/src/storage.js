// All boards live in this browser's IndexedDB. No server, no accounts.
import { get, set, del } from "idb-keyval";
import { DEFAULT_TITLE } from "./i18n.js";

// A tab that comes back from the background on an iPad can find its connection to IndexedDB
// gone. Every save after that would fail, so a failed one tries again on a new connection.
let connection = null;

function connect() {
  const opening = new Promise((resolve, reject) => {
    const request = indexedDB.open("whiteboard-dojo");
    request.onupgradeneeded = () => request.result.createObjectStore("boards");
    request.onsuccess = () => {
      request.result.onclose = () => { if (connection === opening) connection = null; };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
  return opening;
}

async function store(mode, work) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      connection ??= connect();
      return await work((await connection).transaction("boards", mode).objectStore("boards"));
    } catch (error) {
      connection = null;
      if (attempt === 2) throw error;
    }
  }
}
const INDEX_KEY = "index";
const LAST_KEY = "wd-last-board";

// Serialize index writes so concurrent saves can't clobber each other.
let queue = Promise.resolve();
function updateIndex(fn) {
  queue = queue.catch(() => {}).then(async () => {
    const list = (await get(INDEX_KEY, store)) || [];
    const next = fn(list);
    await set(INDEX_KEY, next, store);
    return next;
  });
  return queue;
}

export async function listBoards() {
  await queue.catch(() => {});
  const list = (await get(INDEX_KEY, store)) || [];
  return [...list].sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function createBoard({
  title = DEFAULT_TITLE, scene = {}, challenge = null, diagram = null, createdAt = Date.now(), updatedAt = Date.now(), pinned = false,
} = {}) {
  const id = crypto.randomUUID();
  await set(`board:${id}`, { elements: [], appState: {}, files: {}, ...scene, challenge, diagram }, store);
  await updateIndex((list) => [{ id, title, createdAt, updatedAt, pinned }, ...list]);
  return id;
}

export function loadBoard(id) {
  return get(`board:${id}`, store);
}

// One at a time: each save adds to what the one before it stored.
let saving = Promise.resolve();
export function saveBoard(id, data, options) {
  const result = saving.then(() => save(id, data, options));
  saving = result.catch(() => {});
  return result;
}

async function save(id, data, { touch = true } = {}) {
  const prev = await get(`board:${id}`, store);
  if (!prev) return; // deleted while a save was pending
  await set(`board:${id}`, { ...prev, ...data }, store);
  if (data.elements || data.paper) await dropThumbnails(id);
  if (touch) await updateIndex((list) => list.map((b) => (b.id === id ? { ...b, updatedAt: Date.now() } : b)));
}

export function renameBoard(id, title) {
  return updateIndex((list) => list.map((b) => (b.id === id ? { ...b, title } : b)));
}

export function pinBoard(id, pinned) {
  return updateIndex((list) => list.map((b) => (b.id === id ? { ...b, pinned } : b)));
}

export async function duplicateBoard(id, title) {
  const data = await loadBoard(id);
  return data && createBoard({ title, scene: data, challenge: data.challenge, diagram: data.diagram });
}

// Returns everything restoreBoard needs to undo it.
export async function deleteBoard(id) {
  const data = await loadBoard(id);
  const entry = (await listBoards()).find((b) => b.id === id);
  await del(`board:${id}`, store);
  await dropThumbnails(id);
  await updateIndex((list) => list.filter((b) => b.id !== id));
  return { entry, data };
}

export async function restoreBoard({ entry, data }) {
  if (!entry || !data) return;
  await set(`board:${entry.id}`, data, store);
  await updateIndex((list) => [entry, ...list.filter((b) => b.id !== entry.id)]);
}

// Preview pictures are kept until the board is saved again. `saves` stops a picture that
// was still being drawn from the old version from being stored after a newer save.
const saves = new Map();
const thumbKey = (id, dark) => `thumb:${id}:${dark ? "dark" : "light"}`;

async function dropThumbnails(id) {
  saves.set(id, saveCount(id) + 1);
  await Promise.all([del(thumbKey(id, false), store), del(thumbKey(id, true), store)]);
}

export function saveCount(id) {
  return saves.get(id) ?? 0;
}

export function readThumbnail(id, dark) {
  return get(thumbKey(id, dark), store);
}

export async function writeThumbnail(id, dark, blob, count) {
  if (saveCount(id) === count) await set(thumbKey(id, dark), blob, store);
}

export function getLastBoardId() {
  try { return localStorage.getItem(LAST_KEY); } catch { return null; }
}

export function setLastBoardId(id) {
  try { localStorage.setItem(LAST_KEY, id); } catch { /* storage blocked */ }
}

// The shape library is shared by all boards. Excalidraw calls load/save itself.
export const libraryAdapter = {
  async load() {
    const libraryItems = await get("library", store);
    return libraryItems ? { libraryItems } : null;
  },
  async save({ libraryItems }) {
    await set("library", libraryItems, store);
  },
};

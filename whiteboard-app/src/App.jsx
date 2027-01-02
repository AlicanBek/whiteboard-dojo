import { useCallback, useEffect, useRef, useState } from "react";
import {
  CaptureUpdateAction,
  Excalidraw,
  MainMenu,
  WelcomeScreen,
  exportToBlob,
  getSceneVersion,
  loadFromBlob,
  reconcileElements,
  restoreElements,
  serializeAsJSON,
  useHandleLibrary,
} from "@excalidraw/excalidraw";
import {
  createBoard,
  deleteBoard,
  duplicateBoard,
  getLastBoardId,
  libraryAdapter,
  listBoards,
  loadBoard,
  pinBoard,
  renameBoard,
  restoreBoard,
  saveBoard,
  setLastBoardId,
} from "./storage.js";
import {
  challengeCardText,
  challengeElements,
  challengeTitle,
  clearChallengeFromUrl,
  NORMAL_FONT_FAMILY,
  readChallengeFromUrl,
  waitForCardFont,
} from "./challenge.js";
import BoardsBrowser from "./BoardsBrowser.jsx";
import ChallengeTimer from "./ChallengeTimer.jsx";
import LibraryPanel, { libraryChanged } from "./LibraryPanel.jsx";
import { setLibraryPanel } from "./librarySlot.js";
import LiveDialog from "./LiveDialog.jsx";
import Survey from "./Survey.jsx";
import { clearDiagramFromUrl, diagramElements, diagramText, normalizeLinear, readDiagramFromUrl, readTemplateSlugFromUrl } from "./diagram.js";
import TEMPLATE_GROUPS from "./templates.json";
import { staleBindingFixes } from "./bindings.js";
import { LiveSession, newRoom, readRoomFromUrl, roomLink, setRoomInUrl } from "./collab.js";
import {
  DEFAULT_TITLE,
  LANGUAGES,
  boardTitle,
  currentLanguage,
  loadLanguage,
  rememberLanguage,
  t,
  templateText,
  translateSkeleton,
} from "./i18n.js";
import { installStrokeEraser } from "./eraser.js";
import { installPalmGuard } from "./palm.js";
import { DiceIcon, FolderIcon, PdfIcon, PencilIcon, PeopleIcon, TemplateIcon } from "./icons.jsx";
import { paperForExport, showPaper, validPaper } from "./paper.js";
import PaperPicker from "./PaperPicker.jsx";
import { isPdf, pageElements } from "./pdf.js";
import PdfDialog from "./PdfDialog.jsx";
import PenPicker from "./PenPicker.jsx";
import { followTool, ordinaryStyle, penAction, putPenDown } from "./pens.jsx";
import TemplatesDialog from "./TemplatesDialog.jsx";
import { track } from "./track.js";

setLibraryPanel((app) => <LibraryPanel app={app} />);

const THEME_KEY = "wd-theme";
const SAVE_DELAY_MS = 600;
const NAME_KEY = "wd-name";
const BACKUP_TYPE = "whiteboard-dojo-backup";
const LIVE_BOARDS_KEY = "wd-live-boards"; // room id -> board id, so rejoining reopens the same board
const STARTED_ROOMS_KEY = "wd-live-started";
// One person drawing nonstop has to stay under the relay's 30 messages a second.
const SEND_DELAY_MS = 100;
const POINTER_DELAY_MS = 66;
// With a whole class in one room, each person sends less often, so the room as a whole
// stays light for everyone's browser and inside the relay's free daily quota.
const SEND_DELAY_PER_ACTIVE_MS = 25;
const POINTER_DELAY_PER_ACTIVE_MS = 20; // at most about 50 cursor messages a second per room
const ACTIVE_WINDOW_MS = 2000;
const FULL_SYNC_MS = 20000;
const FULL_SYNC_PER_PERSON_MS = 4000;
const NEWCOMER_REPLY_MS = 200;
const NEWCOMER_BACKUP_MS = 1500; // how long the next person in line waits before stepping in
const MAX_LIVE_MESSAGE_CHARS = 1_500_000; // the relay drops anything over 2 MB
// Pictures travel one per message and paced, so a long PDF stays under the relay's 8 MB in
// 10 seconds and drawing keeps getting through in between.
const FILE_CHARS_PER_MS = 500;
const FILE_GAP_MS = 150;
const MAX_UNSENT_BYTES = 400_000;
const FILE_QUIET_MS = 6000; // no picture for this long means the missing ones aren't on their way
// New boards start clean: the "Normal" font and straight "Architect" lines
// instead of Excalidraw's handwritten, sketchy defaults.
const EMPTY_VIEW = {
  scrollX: 0,
  scrollY: 0,
  zoom: { value: 1 },
  viewBackgroundColor: "#ffffff",
  currentItemFontFamily: NORMAL_FONT_FAMILY,
  currentItemRoughness: 0,
};

function findTemplate(slug) {
  for (const group of TEMPLATE_GROUPS) {
    const found = group.items.find((item) => item.slug === slug);
    if (found) return found;
  }
  return null;
}

function templateDiagram(template) {
  return template.skeleton ? { skeleton: translateSkeleton(template.slug, template.skeleton) } : { source: template.source };
}

function readName() {
  try { return localStorage.getItem(NAME_KEY) || ""; } catch { return ""; }
}

function readLiveBoards() {
  try { return JSON.parse(localStorage.getItem(LIVE_BOARDS_KEY)) || {}; } catch { return {}; }
}

function rememberLiveBoard(roomId, boardId) {
  try { localStorage.setItem(LIVE_BOARDS_KEY, JSON.stringify({ ...readLiveBoards(), [roomId]: boardId })); } catch { /* storage blocked */ }
}

// Rooms this browser started. Someone who opens their own link again isn't a late guest.
function readStartedRooms() {
  try { return JSON.parse(localStorage.getItem(STARTED_ROOMS_KEY)) || []; } catch { return []; }
}

function rememberStartedRoom(roomId) {
  try { localStorage.setItem(STARTED_ROOMS_KEY, JSON.stringify([...readStartedRooms(), roomId].slice(-50))); } catch { /* storage blocked */ }
}

function readTheme() {
  try { return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light"; } catch { return "light"; }
}

// Keep only what's worth persisting: drop transient UI state and files no element uses.
// The file serializer leaves out the viewport and tool styles, so those are added back.
function toStoredScene(elements, appState, files) {
  const { elements: storedElements, appState: fileAppState } = JSON.parse(
    serializeAsJSON(elements, appState, {}, "local"),
  );
  const storedAppState = { ...fileAppState, scrollX: appState.scrollX, scrollY: appState.scrollY, zoom: appState.zoom };
  for (const key of Object.keys(appState)) {
    if (key.startsWith("currentItem")) storedAppState[key] = appState[key];
  }
  const used = new Set(elements.filter((el) => !el.isDeleted && el.fileId).map((el) => el.fileId));
  const storedFiles = Object.fromEntries(Object.entries(files || {}).filter(([id]) => used.has(id)));
  return { elements: storedElements, appState: storedAppState, files: storedFiles };
}

// The paper a board file was saved with, in the form boards keep it.
function storedPaper(file) {
  return file?.paper ? { paper: { kind: validPaper(file.paper), at: Date.now() } } : null;
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function boardFileName(title) {
  return boardTitle(title).replace(/[\\/:*?"<>|]+/g, " ").trim() || "board";
}

// A file made by "Back up all boards", or null for anything else.
async function readBackup(file) {
  if (!/\.json$/i.test(file.name)) return null;
  try {
    const data = JSON.parse(await file.text());
    return data?.type === BACKUP_TYPE && Array.isArray(data.boards) ? data.boards : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [api, setApi] = useState(null);
  const apiRef = useRef(null);
  useEffect(() => { apiRef.current = api; }, [api]);
  const [boards, setBoards] = useState([]);
  const [current, setCurrent] = useState(null); // { id, data, isNew }
  const [theme, setTheme] = useState(readTheme);
  const [live, setLive] = useState(null); // { room, boardId, link, status, peerCount }
  const [liveDialog, setLiveDialog] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [boardsOpen, setBoardsOpen] = useState(false);
  const [pdfFile, setPdfFile] = useState(null); // the PDF being added
  const [notice, setNotice] = useState(null); // shown in the boards browser: { text, onUndo }
  const [name, setName] = useState(readName);
  const [language, setLanguage] = useState(currentLanguage);

  const pending = useRef(null);
  const saveTimer = useRef(null);
  const saveFailed = useRef(false);
  const baselineVersion = useRef(null);
  const shownBoardId = useRef(null); // the board the canvas is showing right now
  const initialData = useRef(null);
  const fileInput = useRef(null);
  const pdfInput = useRef(null);
  const editedThisSession = useRef(new Set());
  // True while a guest sits alone on an empty board: the drawing lives in the other
  // people's browsers, so there is nothing to show until one of them is back.
  const aloneGuest = useRef(false);
  const runningTimer = useRef(null); // board whose challenge clock was started on the Dojo page
  // Programmatic changes (loading a board, placing a challenge card, font refreshes) also
  // change the scene, so an edit only counts once the person has touched the page.
  const userInteracted = useRef(false);
  useEffect(() => {
    const mark = () => { userInteracted.current = true; };
    window.addEventListener("pointerdown", mark, true);
    window.addEventListener("keydown", mark, true);
    return () => {
      window.removeEventListener("pointerdown", mark, true);
      window.removeEventListener("keydown", mark, true);
    };
  }, []);

  // Keeps the shape library across reloads.
  useHandleLibrary({ excalidrawAPI: api, adapter: libraryAdapter });
  useEffect(libraryChanged, [language]);

  const refreshBoards = useCallback(async () => setBoards(await listBoards()), []);

  const flush = useCallback(async () => {
    clearTimeout(saveTimer.current);
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    if (p.changed) baselineVersion.current = p.version;
    try {
      await saveBoard(p.id, toStoredScene(p.elements, p.appState, p.files), { touch: p.changed });
    } catch {
      // Storage is full or blocked. Keep the change for the next try, and say so.
      pending.current ??= p;
      if (!saveFailed.current) apiRef.current?.setToast({ message: t("saveFailed"), closable: true, duration: Infinity });
      saveFailed.current = true;
      return;
    }
    if (saveFailed.current) apiRef.current?.setToast(null);
    saveFailed.current = false;
    if (p.changed) refreshBoards();
  }, [refreshBoards]);

  const openBoard = useCallback(async (id, { isNew = false } = {}) => {
    await flush();
    let data = await loadBoard(id);
    if (!data) {
      id = await createBoard();
      data = await loadBoard(id);
    }
    setLastBoardId(id);
    setCurrent({ id, data, isNew });
    refreshBoards();
  }, [flush, refreshBoards]);

  // First load: a live session link opens that session's board, a diagram link or a
  // challenge from the Dojo gets its own board, otherwise reopen the last one.
  const joinRoom = useRef(readRoomFromUrl());
  useEffect(() => {
    (async () => {
      const room = joinRoom.current;
      if (room) {
        const known = readLiveBoards()[room.roomId];
        const id = (known && (await loadBoard(known)) && known) || (await createBoard({ title: t("liveSession") }));
        rememberLiveBoard(room.roomId, id);
        track("live_session_joined");
        return openBoard(id, { isNew: true });
      }
      const templateSlug = readTemplateSlugFromUrl();
      const template = templateSlug && findTemplate(templateSlug);
      if (template) {
        const id = await createBoard({ title: templateText(template).title, diagram: templateDiagram(template) });
        track("board_created", { board_source: "template_link", template: template.slug });
        clearDiagramFromUrl();
        return openBoard(id, { isNew: true });
      }
      const diagram = readDiagramFromUrl();
      if (diagram) {
        const id = await createBoard({ title: diagram.title || t("diagram"), diagram: { source: diagram.source } });
        track("board_created", { board_source: "diagram_link" });
        clearDiagramFromUrl();
        return openBoard(id, { isNew: true });
      }
      const fromDojo = readChallengeFromUrl();
      if (fromDojo) {
        // Whether the clock was already running is about this visit, not the board.
        const { running, ...challenge } = fromDojo;
        const id = await createBoard({ title: challengeTitle(challenge), challenge });
        if (running) runningTimer.current = id;
        track("board_created", { board_source: "challenge" });
        clearChallengeFromUrl();
        return openBoard(id, { isNew: true });
      }
      const list = await listBoards();
      const last = getLastBoardId();
      let id = list.find((b) => b.id === last)?.id ?? list[0]?.id;
      if (!id) {
        id = await createBoard();
        track("board_created", { board_source: "first_visit" });
      }
      openBoard(id);
    })();
  }, [openBoard]);

  // Don't lose the last edits when the tab is hidden or closed.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, [flush]);

  // One Excalidraw instance for the whole session. The first board is its initialData
  // (Excalidraw applies that asynchronously after mount, so an earlier updateScene would
  // be overwritten); later switches swap the scene through the API.
  useEffect(() => {
    if (!api || !current || shownBoardId.current === current.id) return;
    const { elements = [], appState = {}, files = {} } = current.data;
    shownBoardId.current = current.id;
    baselineVersion.current = null;
    showPaper(current.data.paper?.kind);
    api.updateScene({
      elements: restoreElements(elements.map(normalizeLinear), null),
      appState: { ...EMPTY_VIEW, ...putPenDown(), ...appState },
      captureUpdate: CaptureUpdateAction.NEVER,
    });
    const fileList = Object.values(files);
    if (fileList.length) api.addFiles(fileList);
    api.history.clear();
    if (current.isNew && elements.length) api.scrollToContent(undefined, { fitToViewport: true, viewportZoomFactor: 0.8 });
  }, [api, current]);

  // The prompt card is added once the board is up: text measured before Excalidraw's
  // handwriting font has loaded comes out too narrow and gets clipped.
  const placingCard = useRef(null);
  useEffect(() => {
    const challenge = current?.data.challenge;
    if (!api || !challenge || challenge.placed || placingCard.current === current.id) return;
    placingCard.current = current.id;
    (async () => {
      await waitForCardFont(challengeCardText(challenge));
      const elements = [...api.getSceneElements(), ...challengeElements(challenge)];
      api.updateScene({ elements, captureUpdate: CaptureUpdateAction.NEVER });
      api.scrollToContent(elements, { fitToViewport: true, viewportZoomFactor: 0.6 });
      const placed = { ...challenge, placed: true };
      await saveBoard(current.id, { challenge: placed }, { touch: false });
      setCurrent((c) => (c.id === current.id ? { ...c, data: { ...c.data, challenge: placed } } : c));
    })();
  }, [api, current]);

  // ---- Paper ---------------------------------------------------------------------------
  // Saved with the board as { kind, at }. In a live session everyone sees the same paper, and
  // the latest pick wins.
  const paperRef = useRef(null);
  paperRef.current = current?.data.paper;

  const putPaper = useCallback((paper) => {
    const id = shownBoardId.current;
    paperRef.current = paper;
    showPaper(paper.kind);
    // The same elements again: that's what makes Excalidraw paint the board.
    api?.updateScene({ elements: api.getSceneElementsIncludingDeleted(), captureUpdate: CaptureUpdateAction.NEVER });
    setCurrent((c) => (c.id === id ? { ...c, data: { ...c.data, paper } } : c));
    saveBoard(id, { paper }).catch(() => {}); // full storage already shows its own warning
  }, [api]);

  const pickPaper = useCallback((kind) => {
    const paper = { kind, at: Date.now() };
    putPaper(paper);
    session.current?.send({ type: "paper", paper });
    track("paper_changed", { paper: kind });
  }, [putPaper]);

  // ---- Live session ----------------------------------------------------------------
  // Each element is sent when its version moves past what the room already has, and
  // incoming elements are merged with reconcileElements, the same way Excalidraw's own
  // collaboration does it.
  const session = useRef(null);
  const roomVersions = useRef(new Map()); // element id -> highest version sent or received
  const roomFiles = useRef(new Set()); // image file ids the room already has
  const collaborators = useRef(new Map());
  const sendTimer = useRef(null);
  const pointerTimer = useRef(null);
  const newcomerTimer = useRef(null);
  const collaboratorFrame = useRef(null);
  const fileQueue = useRef(new Set()); // picture ids waiting to be sent
  const fileTimer = useRef(null);
  const lastFileAt = useRef(0); // when a picture last arrived, or was last asked for
  const askRound = useRef(0);
  const activeAt = useRef(new Map()); // peer id -> when they last drew or moved
  const lastPointer = useRef(null);
  const warnedLarge = useRef(false);
  const nameRef = useRef(name);
  nameRef.current = name;

  // How many people are drawing or moving right now, this browser included.
  const activeCount = useCallback(() => {
    const since = Date.now() - ACTIVE_WINDOW_MS;
    let count = 1;
    for (const at of activeAt.current.values()) if (at > since) count += 1;
    return count;
  }, []);

  // Sends the waiting pictures one at a time. They go out as scene messages without
  // elements, which every version of the board understands.
  const pumpFiles = useCallback(() => {
    if (fileTimer.current) return;
    const s = session.current;
    if (!api || !s?.isOpen || !s.peers.size) return fileQueue.current.clear();
    const files = api.getFiles();
    let wait = FILE_GAP_MS;
    if (s.ws.bufferedAmount < MAX_UNSENT_BYTES) {
      const [id] = fileQueue.current;
      if (!id) return;
      fileQueue.current.delete(id);
      const size = files[id]?.dataURL.length ?? 0;
      if (size > MAX_LIVE_MESSAGE_CHARS) {
        if (!warnedLarge.current) {
          warnedLarge.current = true;
          window.alert(t("alertImages"));
        }
      } else if (size) {
        s.send({ type: "scene", full: false, elements: [], files: { [id]: files[id] } });
        wait += size / FILE_CHARS_PER_MS;
      }
    }
    fileTimer.current = setTimeout(() => {
      fileTimer.current = null;
      pumpFiles();
    }, wait);
  }, [api]);

  const queueFiles = useCallback((ids) => {
    for (const id of ids) fileQueue.current.add(id);
    if (fileQueue.current.size) pumpFiles();
  }, [pumpFiles]);

  // A full send carries every element. Pictures are the heavy part: each goes out once when
  // it's added, and again only when someone who doesn't have it asks.
  const sendScene = useCallback((full = false) => {
    const s = session.current;
    if (!api || !s?.isOpen) return;
    const elements = api.getSceneElementsIncludingDeleted().filter(
      (el) => full || el.version > (roomVersions.current.get(el.id) ?? -1),
    );
    const paper = full ? paperRef.current : undefined;
    if (!elements.length && !paper) return;
    s.send({ type: "scene", full, elements, files: {}, paper });
    for (const el of elements) roomVersions.current.set(el.id, Math.max(el.version, roomVersions.current.get(el.id) ?? -1));
    if (!s.peers.size) return;
    const files = api.getFiles();
    const fresh = elements.filter((el) => !el.isDeleted && el.fileId && files[el.fileId] && !roomFiles.current.has(el.fileId)).map((el) => el.fileId);
    for (const id of fresh) roomFiles.current.add(id);
    queueFiles(fresh);
  }, [api, queueFiles]);

  // After a full copy of the board arrives: ask for the pictures this browser doesn't have.
  // The person who has been here the longest answers. Each round without luck, the next in
  // line answers too.
  const askForFiles = useCallback(() => {
    const files = api.getFiles();
    const missing = [...new Set(api.getSceneElements().filter((el) => el.fileId && !files[el.fileId]).map((el) => el.fileId))];
    if (!missing.length) {
      askRound.current = 0;
      return;
    }
    if (Date.now() - lastFileAt.current < FILE_QUIET_MS) return;
    lastFileAt.current = Date.now();
    session.current?.send({ type: "need", ids: missing, round: askRound.current });
    askRound.current += 1;
  }, [api]);

  const scheduleSend = useCallback(() => {
    if (!session.current || sendTimer.current) return;
    sendTimer.current = setTimeout(() => {
      sendTimer.current = null;
      sendScene();
    }, Math.max(SEND_DELAY_MS, activeCount() * SEND_DELAY_PER_ACTIVE_MS));
  }, [sendScene, activeCount]);

  // Someone new needs the whole board, and one copy is enough. Whoever has been here the
  // longest sends it. If that browser is asleep, the next in line does it a bit later;
  // seeing a full copy go by cancels the rest.
  const answerNewcomer = useCallback(() => {
    if (newcomerTimer.current) return;
    const ahead = session.current?.seniors.size ?? 0;
    const wait = NEWCOMER_REPLY_MS + Math.min(ahead, 3) * NEWCOMER_BACKUP_MS + Math.max(ahead - 3, 0) * 200;
    newcomerTimer.current = setTimeout(() => {
      newcomerTimer.current = null;
      sendScene(true);
    }, wait);
  }, [sendScene]);

  const cancelAnswer = useCallback(() => {
    clearTimeout(newcomerTimer.current);
    newcomerTimer.current = null;
  }, []);

  // Cursors from many people arrive in bursts, so draw them once per frame.
  const showCollaborators = useCallback(() => {
    if (collaboratorFrame.current) return;
    collaboratorFrame.current = requestAnimationFrame(() => {
      collaboratorFrame.current = null;
      api?.updateScene({ collaborators: new Map(collaborators.current) });
    });
  }, [api]);

  const applyRemote = useCallback((payload, from) => {
    if (!api) return;
    if (payload.type === "need") {
      if ((session.current?.seniors.size ?? 0) > payload.round) return;
      const files = api.getFiles();
      return queueFiles(payload.ids.filter((id) => files[id]));
    }
    if (!payload.full) activeAt.current.set(from, Date.now());
    if (payload.paper?.at > (paperRef.current?.at ?? 0)) putPaper({ kind: validPaper(payload.paper.kind), at: payload.paper.at });
    if (payload.type === "scene") {
      if (payload.full) cancelAnswer();
      const remote = restoreElements(payload.elements, null);
      for (const el of remote) roomVersions.current.set(el.id, Math.max(el.version, roomVersions.current.get(el.id) ?? -1));
      const fileList = Object.values(payload.files || {});
      for (const f of fileList) roomFiles.current.add(f.id);
      if (fileList.length) {
        lastFileAt.current = Date.now();
        api.addFiles(fileList);
      }
      const merged = reconcileElements(api.getSceneElementsIncludingDeleted(), remote, api.getAppState());
      api.updateScene({ elements: merged, captureUpdate: CaptureUpdateAction.NEVER });
      if (payload.full) askForFiles();
    } else if (payload.type === "pointer") {
      collaborators.current.set(from, {
        id: from,
        socketId: from,
        username: payload.name || t("guest"),
        pointer: payload.pointer,
        button: payload.button,
        selectedElementIds: payload.selected || {},
      });
      showCollaborators();
    }
  }, [api, cancelAnswer, showCollaborators, queueFiles, askForFiles, putPaper]);

  const removeCollaborator = useCallback((id) => {
    activeAt.current.delete(id);
    if (collaborators.current.delete(id)) showCollaborators();
  }, [showCollaborators]);

  const startSession = useCallback((room, boardId) => {
    session.current?.close();
    cancelAnswer();
    activeAt.current = new Map();
    roomVersions.current = new Map();
    roomFiles.current = new Set();
    fileQueue.current.clear();
    lastFileAt.current = 0;
    askRound.current = 0;
    collaborators.current = new Map();
    setRoomInUrl(room);
    rememberLiveBoard(room.roomId, boardId);
    setLive({ room, boardId, link: roomLink(room), status: "connecting", peerCount: 0, alone: false });
    aloneGuest.current = false;
    const update = (patch) => setLive((l) => (l && l.room.roomId === room.roomId ? { ...l, ...patch } : l));
    const guest = !readStartedRooms().includes(room.roomId);
    session.current = new LiveSession(room, {
      onStatus: (status) => update({ status }),
      onWelcome: (peers) => {
        const alone = guest && !peers.length && !api?.getSceneElements().length;
        aloneGuest.current = alone;
        update({ peerCount: peers.length, alone });
        // After a dropped connection, share whatever was drawn while offline.
        if (peers.length) scheduleSend();
      },
      onPeerJoined: () => {
        aloneGuest.current = false;
        update({ peerCount: session.current.peers.size, alone: false });
        answerNewcomer();
      },
      onPeerLeft: (id) => {
        update({ peerCount: session.current?.peers.size ?? 0 });
        removeCollaborator(id);
      },
      onMessage: applyRemote,
    });
  }, [api, scheduleSend, answerNewcomer, cancelAnswer, applyRemote, removeCollaborator]);

  const stopSession = useCallback(() => {
    session.current?.close();
    session.current = null;
    aloneGuest.current = false;
    clearTimeout(sendTimer.current);
    sendTimer.current = null;
    cancelAnswer();
    collaborators.current = new Map();
    api?.updateScene({ collaborators: new Map() });
    setRoomInUrl(null);
    setLive(null);
  }, [api, cancelAnswer]);

  // Join the room from the link once its board is on screen.
  useEffect(() => {
    const room = joinRoom.current;
    if (!api || !room || !current || shownBoardId.current !== current.id) return;
    joinRoom.current = null;
    startSession(room, current.id);
  }, [api, current, startSession]);

  // Switching to another board ends the session for this browser.
  useEffect(() => {
    if (live && current && live.boardId !== current.id) stopSession();
  }, [live, current, stopSession]);

  // A periodic full sync repairs anything a dropped message missed. The more people, the
  // longer each waits.
  useEffect(() => {
    if (live?.status !== "connected") return;
    let timer;
    const next = () => {
      const people = (session.current?.peers.size ?? 0) + 1;
      const wait = Math.max(FULL_SYNC_MS, people * FULL_SYNC_PER_PERSON_MS) * (0.8 + Math.random() * 0.4);
      timer = setTimeout(() => {
        sendScene(true);
        next();
      }, wait);
    };
    next();
    return () => clearTimeout(timer);
  }, [live?.status, sendScene]);

  useEffect(() => () => session.current?.close(), []);

  const onPointerUpdate = useCallback(({ pointer, button }) => {
    if (!session.current) return;
    lastPointer.current = { pointer, button };
    if (pointerTimer.current) return;
    pointerTimer.current = setTimeout(() => {
      pointerTimer.current = null;
      const p = lastPointer.current;
      session.current?.send({
        type: "pointer",
        pointer: p.pointer,
        button: p.button,
        name: nameRef.current.trim(),
        selected: api?.getAppState().selectedElementIds,
      });
    }, Math.max(POINTER_DELAY_MS, activeCount() * POINTER_DELAY_PER_ACTIVE_MS));
  }, [api, activeCount]);

  const onNameChange = useCallback((value) => {
    setName(value);
    try { localStorage.setItem(NAME_KEY, value); } catch { /* storage blocked */ }
  }, []);

  const onStartLive = useCallback(() => {
    if (!current) return;
    track("live_session_started");
    const room = newRoom();
    rememberStartedRoom(room.roomId);
    startSession(room, current.id);
  }, [current, startSession]);

  // A diagram from a link is drawn once the board is up, for the same font reason as the
  // challenge card. If the Mermaid can't be drawn, the board stays empty and says so.
  const placingDiagram = useRef(null);
  useEffect(() => {
    const diagram = current?.data.diagram;
    if (!api || !diagram || diagram.placed || placingDiagram.current === current.id) return;
    placingDiagram.current = current.id;
    (async () => {
      const placed = { ...diagram, placed: true };
      try {
        // The font comes in one file per alphabet, so ask for the letters this diagram uses.
        await waitForCardFont(`Diagram ${diagramText(diagram)}`);
        const { elements, files } = await diagramElements(diagram);
        const fileList = Object.values(files);
        if (fileList.length) api.addFiles(fileList);
        api.updateScene({ elements: [...api.getSceneElements(), ...elements], captureUpdate: CaptureUpdateAction.NEVER });
        api.scrollToContent(elements, { fitToViewport: true, viewportZoomFactor: 0.8, maxZoom: 1 });
        track("diagram_opened");
      } catch {
        placed.failed = true;
        window.alert(t("alertDiagram"));
      }
      await saveBoard(current.id, { diagram: placed }, { touch: false });
      setCurrent((c) => (c.id === current.id ? { ...c, data: { ...c.data, diagram: placed } } : c));
    })();
  }, [api, current]);

  // Excalidraw finishes binding an arrow on pointer up, so check right after it.
  const onPointerUp = useCallback(() => {
    if (!api) return;
    setTimeout(() => {
      const fixes = staleBindingFixes(api.getSceneElementsIncludingDeleted());
      if (!fixes) return;
      const byId = new Map(fixes.map((el) => [el.id, el]));
      api.updateScene({
        elements: api.getSceneElementsIncludingDeleted().map((el) => byId.get(el.id) || el),
        captureUpdate: CaptureUpdateAction.EVENTUALLY,
      });
    }, 0);
  }, [api]);

  useEffect(() => {
    if (!api) return undefined;
    api.registerAction(penAction(PenPicker));
    const removers = [installPalmGuard(), installStrokeEraser(api)]; // in this order: the eraser never sees a resting hand
    return () => removers.forEach((remove) => remove());
  }, [api]);

  // A PDF dropped or pasted anywhere on the board. Excalidraw would only say it can't open it.
  useEffect(() => {
    const take = (event) => {
      const files = (event.dataTransfer || event.clipboardData)?.files;
      const pdf = files && [...files].find(isPdf);
      if (!pdf) return;
      event.preventDefault();
      event.stopPropagation();
      setBoardsOpen(false);
      setPdfFile(pdf);
    };
    window.addEventListener("drop", take, true);
    window.addEventListener("paste", take, true);
    return () => {
      window.removeEventListener("drop", take, true);
      window.removeEventListener("paste", take, true);
    };
  }, []);

  const closePdf = useCallback(() => setPdfFile(null), []);

  const addPdfPages = useCallback((pages) => {
    closePdf();
    const { elements, files } = pageElements(pages, api.getSceneElements());
    api.addFiles(files);
    api.updateScene({ elements: [...api.getSceneElementsIncludingDeleted(), ...elements], captureUpdate: CaptureUpdateAction.IMMEDIATELY });
    api.scrollToContent(elements[0], { fitToViewport: true, viewportZoomFactor: 0.85 });
    api.setToast({ message: t("pdfAdded"), closable: true, duration: 8000 });
    track("pdf_added", { pdf_pages: pages.length });
  }, [api, closePdf]);

  const onChange = useCallback((elements, appState, files) => {
    const boardId = shownBoardId.current;
    if (!boardId) return;
    followTool(api, appState);
    if (appState.theme !== theme) {
      setTheme(appState.theme);
      try { localStorage.setItem(THEME_KEY, appState.theme); } catch { /* storage blocked */ }
    }
    // Scrolling and zooming are saved too, but only real edits bump "last edited".
    const version = getSceneVersion(elements);
    if (baselineVersion.current === null) baselineVersion.current = version;
    const changed = version !== baselineVersion.current;
    if (changed && aloneGuest.current) {
      aloneGuest.current = false;
      setLive((l) => (l ? { ...l, alone: false } : l));
    }
    if (changed && userInteracted.current && !editedThisSession.current.has(boardId)) {
      editedThisSession.current.add(boardId);
      track("board_edited");
      // Asks the browser not to clear boards when the device runs low on space. Firefox would
      // show a permission question for it, so it's left out there.
      if (!/firefox/i.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {});
    }
    if (changed) scheduleSend();
    pending.current = { id: boardId, elements, appState: ordinaryStyle(appState), files, version, changed };
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, SAVE_DELAY_MS);
  }, [api, theme, flush, scheduleSend]);

  const newBoard = useCallback(async () => {
    const id = await createBoard();
    track("board_created", { board_source: "new" });
    openBoard(id, { isNew: true });
  }, [openBoard]);

  const onImportFile = useCallback(async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBoardsOpen(false);
    if (isPdf(file)) return setPdfFile(file);
    try {
      const backup = await readBackup(file);
      if (backup) {
        for (const board of backup) {
          const scene = await loadFromBlob(new Blob([JSON.stringify(board.scene)], { type: "application/json" }), null, null);
          await createBoard({
            title: String(board.title || DEFAULT_TITLE),
            createdAt: Number(board.createdAt) || undefined,
            updatedAt: Number(board.updatedAt) || undefined,
            pinned: board.pinned === true,
            scene: { ...toStoredScene(scene.elements, scene.appState, scene.files), ...storedPaper(board.scene) },
          });
        }
        await refreshBoards();
        track("boards_restored");
        setNotice({ text: t("boardsRestored", { count: backup.length }) });
        return setBoardsOpen(true);
      }
      const scene = await loadFromBlob(file, null, null);
      const paper = storedPaper(await file.text().then(JSON.parse).catch(() => null));
      const id = await createBoard({
        title: file.name.replace(/\.(excalidraw|json)$/i, "") || t("importedBoard"),
        scene: { ...toStoredScene(scene.elements, scene.appState, scene.files), ...paper },
      });
      track("board_created", { board_source: "import" });
      openBoard(id, { isNew: true });
    } catch {
      window.alert(t("alertFile"));
    }
  }, [openBoard, refreshBoards]);

  const importBoard = useCallback(() => fileInput.current?.click(), []);

  // A template opens as a new board and is drawn the same way a diagram link is.
  const openTemplate = useCallback(async (template) => {
    setTemplatesOpen(false);
    setBoardsOpen(false);
    const id = await createBoard({ title: templateText(template).title, diagram: templateDiagram(template) });
    track("board_created", { board_source: "template", template: template.slug });
    openBoard(id, { isNew: true });
  }, [openBoard]);

  // Downloads the whole board, images included, as one file. "Open board from file"
  // reads it back as a new board, on this browser or any other.
  const saveBoardToFile = useCallback(async (id) => {
    await flush();
    // What's still waiting here couldn't be stored, so it's newer than the stored board.
    const unsaved = pending.current?.id === id ? pending.current : null;
    const data = unsaved || await loadBoard(id);
    if (!data) return;
    const title = (await listBoards()).find((b) => b.id === id)?.title;
    const { paper } = id === shownBoardId.current ? { paper: paperRef.current } : data;
    const scene = JSON.parse(serializeAsJSON(data.elements, data.appState, data.files, "local"));
    const json = JSON.stringify({ ...scene, ...(paper && { paper: paper.kind }) }, null, 2);
    download(new Blob([json], { type: "application/json" }), `${boardFileName(title)}.excalidraw`);
    track("board_saved_to_file");
  }, [flush]);

  // Every board in one file. "Open from file" recognizes it and brings them all back.
  const backUpBoards = useCallback(async () => {
    await flush();
    const saved = [];
    for (const { id, title, createdAt, updatedAt, pinned } of await listBoards()) {
      const data = await loadBoard(id);
      if (!data) continue;
      const scene = JSON.parse(serializeAsJSON(data.elements, data.appState, data.files, "local"));
      if (data.paper) scene.paper = data.paper.kind;
      saved.push({ title, createdAt, updatedAt, pinned, scene });
    }
    const json = JSON.stringify({ type: BACKUP_TYPE, version: 1, boards: saved });
    download(new Blob([json], { type: "application/json" }), `whiteboard-dojo-${new Date().toISOString().slice(0, 10)}.json`);
    track("boards_backed_up");
  }, [flush]);

  // The open board gets the full export dialog (PNG, SVG, clipboard), the others a PNG.
  const exportBoardImage = useCallback(async (id) => {
    if (id === current?.id) {
      setBoardsOpen(false);
      return api?.updateScene({ appState: { openDialog: { name: "imageExport" } } });
    }
    const data = await loadBoard(id);
    const elements = restoreElements(data?.elements, null).filter((el) => !el.isDeleted);
    if (!elements.length) return setNotice({ text: t("emptyBoard") });
    const title = boards.find((b) => b.id === id)?.title;
    const blob = await exportToBlob({
      elements,
      files: data.files,
      appState: { exportBackground: true, viewBackgroundColor: data.appState?.viewBackgroundColor || "#ffffff", ...paperForExport(data.paper?.kind) },
      exportPadding: 24,
      mimeType: "image/png",
      getDimensions: (width, height) => ({ width: width * 2, height: height * 2, scale: 2 }),
    });
    download(blob, `${boardFileName(title)}.png`);
  }, [api, boards, current]);

  const onRename = useCallback(async (id, title) => {
    await renameBoard(id, title.trim() || DEFAULT_TITLE);
    refreshBoards();
  }, [refreshBoards]);

  const onDuplicate = useCallback(async (id) => {
    await flush();
    const title = boardTitle(boards.find((b) => b.id === id)?.title);
    await duplicateBoard(id, t("copyOf", { title }));
    track("board_created", { board_source: "duplicate" });
    refreshBoards();
  }, [boards, flush, refreshBoards]);

  const onPin = useCallback(async (id, pinned) => {
    await pinBoard(id, pinned);
    refreshBoards();
  }, [refreshBoards]);

  // Deleting is undone from the notice, so it only asks first when it would end a session.
  const onDelete = useCallback(async (id) => {
    const title = boardTitle(boards.find((b) => b.id === id)?.title);
    if (live && id === current?.id && !window.confirm(t("deleteLiveConfirm", { title }))) return;
    await flush();
    if (id === current?.id) pending.current = null;
    const deleted = await deleteBoard(id);
    const list = await listBoards();
    setBoards(list);
    if (id === current?.id) await openBoard(list[0]?.id ?? (await createBoard()));
    setNotice({
      text: t("deletedNote", { title }),
      onUndo: async () => {
        await restoreBoard(deleted);
        setNotice(null);
        refreshBoards();
      },
    });
  }, [boards, live, current, flush, openBoard, refreshBoards]);

  const setChallengeHidden = useCallback(async (hidden) => {
    if (!current?.data.challenge) return;
    const challenge = { ...current.data.challenge, hidden };
    await saveBoard(current.id, { challenge }, { touch: false });
    setCurrent((c) => ({ ...c, data: { ...c.data, challenge } }));
  }, [current]);

  const onLanguageChange = useCallback(async (code) => {
    const loaded = await loadLanguage(code);
    rememberLanguage(loaded);
    setLanguage(currentLanguage());
    track("language_changed", { board_language: loaded });
  }, []);

  // Saves first, so the previews and dates are up to date.
  const showBoards = useCallback(async () => {
    await flush();
    await refreshBoards();
    setNotice(null);
    setBoardsOpen(true);
  }, [flush, refreshBoards]);

  if (!current) return null;

  if (!initialData.current) {
    const { elements = [], appState = {}, files = {} } = current.data;
    showPaper(current.data.paper?.kind);
    initialData.current = {
      elements: elements.map(normalizeLinear),
      appState: { ...EMPTY_VIEW, ...appState, theme },
      files,
      scrollToContent: current.isNew,
    };
    shownBoardId.current = current.id;
  }

  const title = boardTitle(boards.find((b) => b.id === current.id)?.title);
  const challenge = current.data.challenge;

  return (
    <div className="wd-app" data-theme={theme} data-lang={language.code}>
      <Excalidraw
        excalidrawAPI={setApi}
        autoFocus // so "press 1 to 9" and the other shortcuts work before the first click
        langCode={language.excalidraw}
        initialData={initialData.current}
        onChange={onChange}
        onPointerUpdate={onPointerUpdate}
        onPointerUp={onPointerUp}
        onLibraryChange={libraryChanged}
        isCollaborating={Boolean(live)}
        UIOptions={{ canvasActions: { loadScene: false } }}
        // Phones get no room up there; "Live session" and "My boards" are in the menu instead.
        renderTopRightUI={(isMobile) => !isMobile && (
          <>
            <button
              className={`wd-share-btn${live ? " is-live" : ""}`}
              onClick={() => setLiveDialog(true)}
              title={t(live ? "liveSettings" : "inviteTitle")}
            >
              {live ? <span className="wd-live-dot" aria-hidden="true" /> : <PeopleIcon />}
              <span>{t(live ? "live" : "drawTogether")}</span>
              {live?.peerCount > 0 && <span className="wd-share-count">{live.peerCount + 1}</span>}
            </button>
            <button className="wd-board-pill" onClick={showBoards} title={t("myBoards")}>
              <span className="wd-board-pill-title">{title}</span>
              <span aria-hidden="true">▾</span>
            </button>
          </>
        )}
      >
        <MainMenu>
          <MainMenu.Item onSelect={newBoard}>{t("newBoard")}</MainMenu.Item>
          <MainMenu.Item onSelect={() => setTemplatesOpen(true)}>{t("templates")}</MainMenu.Item>
          <MainMenu.Item onSelect={showBoards}>{t("myBoards")}</MainMenu.Item>
          <MainMenu.Item onSelect={() => setLiveDialog(true)}>{t(live ? "liveSession" : "startLive")}</MainMenu.Item>
          <MainMenu.Separator />
          <MainMenu.Item onSelect={() => saveBoardToFile(current.id)}>{t("saveToFile")}</MainMenu.Item>
          <MainMenu.Item onSelect={importBoard}>{t("openFromFile")}</MainMenu.Item>
          <MainMenu.Item onSelect={() => pdfInput.current?.click()}>{t("addPdf")}</MainMenu.Item>
          <MainMenu.DefaultItems.SaveAsImage />
          <MainMenu.Separator />
          {challenge?.hidden && (
            <MainMenu.Item onSelect={() => setChallengeHidden(false)}>{t("showTimer")}</MainMenu.Item>
          )}
          <MainMenu.ItemLink href="../dojo/">{t("getChallenge")}</MainMenu.ItemLink>
          <MainMenu.ItemLink href="../">{t("home")}</MainMenu.ItemLink>
          <MainMenu.Separator />
          <MainMenu.DefaultItems.ClearCanvas />
          <MainMenu.DefaultItems.ToggleTheme />
          <MainMenu.ItemCustom className="wd-menu-paper">
            <PaperPicker value={validPaper(current.data.paper?.kind)} onChange={pickPaper} />
          </MainMenu.ItemCustom>
          <MainMenu.DefaultItems.ChangeCanvasBackground />
          <MainMenu.ItemCustom className="wd-menu-language">
            <label>
              <span>{t("language")}</span>
              <select value={language.code} onChange={(e) => onLanguageChange(e.target.value)}>
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </label>
          </MainMenu.ItemCustom>
          <MainMenu.DefaultItems.Help />
        </MainMenu>

        <WelcomeScreen>
          <WelcomeScreen.Center>
            <WelcomeScreen.Center.Logo>
              <span className="wd-welcome-logo">
                <img src="../images/logo.svg" alt="" />
                Whiteboard Dojo
              </span>
            </WelcomeScreen.Center.Logo>
            <WelcomeScreen.Center.Heading>
              {t("welcome")}
            </WelcomeScreen.Center.Heading>
            <WelcomeScreen.Center.Menu>
              <WelcomeScreen.Center.MenuItem
                className="wd-welcome-start"
                onSelect={() => {
                  api?.setActiveTool({ type: "freedraw" });
                  track("start_drawing");
                }}
                icon={<PencilIcon />}
                shortcut="P"
              >
                {t("startDrawing")}
              </WelcomeScreen.Center.MenuItem>
              <WelcomeScreen.Center.MenuItem onSelect={() => setTemplatesOpen(true)} icon={<TemplateIcon />}>
                {t("startFromTemplate")}
              </WelcomeScreen.Center.MenuItem>
              <WelcomeScreen.Center.MenuItem
                onSelect={() => {
                  setLiveDialog(true);
                  track("welcome_invite");
                }}
                icon={<PeopleIcon />}
              >
                {t("inviteOthers")}
              </WelcomeScreen.Center.MenuItem>
              <WelcomeScreen.Center.MenuItem onSelect={() => pdfInput.current?.click()} icon={<PdfIcon />}>
                {t("writeOnPdf")}
              </WelcomeScreen.Center.MenuItem>
              <WelcomeScreen.Center.MenuItemLink href="../dojo/" icon={<DiceIcon />}>
                {t("getChallenge")}
              </WelcomeScreen.Center.MenuItemLink>
              <WelcomeScreen.Center.MenuItem
                onSelect={() => {
                  showBoards();
                  track("welcome_boards");
                }}
                icon={<FolderIcon />}
              >
                {t("openSaved")}
              </WelcomeScreen.Center.MenuItem>
              <WelcomeScreen.Center.MenuItemHelp />
            </WelcomeScreen.Center.Menu>
            <p className="wd-welcome-tips">
              {t("tips")}
            </p>
          </WelcomeScreen.Center>
        </WelcomeScreen>
      </Excalidraw>

      {live?.alone && live.status === "connected" && (
        <p className="wd-alone" role="status">
          <PeopleIcon />
          <span>{t("liveAlone")}</span>
        </p>
      )}

      <a className="wd-brand" href="../" title={t("home")}>
        <img src="../images/logo.svg" alt="" />
        <span>Whiteboard Dojo</span>
      </a>

      {challenge && !challenge.hidden && (
        <ChallengeTimer
          key={current.id}
          challenge={challenge}
          autoStart={runningTimer.current === current.id}
          onAutoStart={() => { runningTimer.current = null; }}
          onClose={() => setChallengeHidden(true)}
        />
      )}

      {boardsOpen && (
        <BoardsBrowser
          boards={boards}
          currentId={current.id}
          live={Boolean(live)}
          dark={theme === "dark"}
          notice={notice}
          onClose={() => setBoardsOpen(false)}
          onOpen={(id) => { setBoardsOpen(false); if (id !== current.id) openBoard(id); }}
          onNew={() => { setBoardsOpen(false); newBoard(); }}
          onImport={importBoard}
          onTemplates={() => { setBoardsOpen(false); setTemplatesOpen(true); }}
          onPickTemplate={(slug) => openTemplate(findTemplate(slug))}
          onDrawTogether={async (id) => {
            setBoardsOpen(false);
            if (id !== current.id) await openBoard(id);
            setLiveDialog(true);
          }}
          onRename={onRename}
          onDuplicate={onDuplicate}
          onPin={onPin}
          onSave={saveBoardToFile}
          onExportImage={exportBoardImage}
          onBackup={backUpBoards}
          onDelete={onDelete}
        />
      )}

      {templatesOpen && <TemplatesDialog onPick={openTemplate} onClose={() => setTemplatesOpen(false)} />}

      {liveDialog && (
        <LiveDialog
          live={live}
          name={name}
          onNameChange={onNameChange}
          onStart={onStartLive}
          onStop={() => { stopSession(); setLiveDialog(false); }}
          onClose={() => setLiveDialog(false)}
        />
      )}

      <Survey
        api={api}
        hasEdited={() => editedThisSession.current.size > 0}
        busy={liveDialog || templatesOpen || boardsOpen || Boolean(pdfFile)}
        live={live?.peerCount > 0}
      />

      {pdfFile && api && <PdfDialog key={`${pdfFile.name}:${pdfFile.lastModified}`} file={pdfFile} onAdd={addPdfPages} onClose={closePdf} />}

      <input
        ref={pdfInput}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) setPdfFile(file);
        }}
      />
      <input
        ref={fileInput}
        type="file"
        accept=".excalidraw,.json,application/json,.pdf,application/pdf"
        hidden
        onChange={onImportFile}
      />
    </div>
  );
}

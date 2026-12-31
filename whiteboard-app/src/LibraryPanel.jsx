// The library: your own saved pieces first, then ready-made ones. Takes the place of
// Excalidraw's library list, but keeps using its storage, so "Add to library" in the
// right-click menu and .excalidrawlib files work as before.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { exportToSvg, loadLibraryFromBlob, serializeLibraryAsJSON } from "@excalidraw/excalidraw";
import { PlusIcon, TrashIcon } from "./icons.jsx";
import { drawSkeleton } from "./diagram.js";
import { currentLanguage, t } from "./i18n.js";
import { PIECE_GROUPS, pieceSkeleton } from "./pieces.js";
import { track } from "./track.js";

const DRAG_TYPE = "application/vnd.excalidrawlib+json";
const isSelected = (state) => Object.values(state.selectedElementIds).some(Boolean);

// A small picture of some elements, drawn once.
function Preview({ elements, dark }) {
  const holder = useRef(null);
  useEffect(() => {
    let current = true;
    exportToSvg({
      elements,
      files: null,
      exportPadding: 6,
      skipInliningFonts: true,
      appState: { exportBackground: false, exportWithDarkMode: dark },
    }).then((svg) => {
      if (!current) return;
      svg.removeAttribute("width");
      svg.removeAttribute("height");
      holder.current?.replaceChildren(svg);
    }).catch(() => {});
    return () => { current = false; };
  }, [elements, dark]);
  return <span className="wd-piece-picture" ref={holder} aria-hidden="true" />;
}

function Piece({ name, item, dark, onAdd, onRemove }) {
  return (
    <div className="wd-piece">
      <button
        type="button"
        className="wd-piece-add"
        title={name}
        aria-label={name}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(DRAG_TYPE, serializeLibraryAsJSON([item]));
          e.dataTransfer.effectAllowed = "copy";
        }}
        onClick={() => onAdd(item)}
      >
        <Preview elements={item.elements} dark={dark} />
      </button>
      {onRemove && (
        <button type="button" className="wd-piece-remove" title={t("libraryRemove")} aria-label={t("libraryRemove")} onClick={() => onRemove(item)}>
          <TrashIcon />
        </button>
      )}
    </div>
  );
}

export default function LibraryPanel({ app }) {
  const [saved, setSaved] = useState([]);
  const [selected, setSelected] = useState(() => isSelected(app.state));
  const [dark, setDark] = useState(app.state.theme === "dark");
  const [removed, setRemoved] = useState(null);
  const [failed, setFailed] = useState(false);
  const [pieces, setPieces] = useState([]);
  const file = useRef(null);
  const language = currentLanguage().code;

  const refresh = useCallback(() => app.library.getLatestLibrary().then(setSaved), [app]);
  useEffect(() => {
    refresh();
    return onLibrary(refresh);
  }, [refresh]);

  useEffect(() => app.onChangeEmitter.on((_, state) => {
    setSelected(isSelected(state));
    setDark(state.theme === "dark");
  }), [app]);

  useEffect(() => {
    let current = true;
    Promise.all(PIECE_GROUPS.map(async (group) => ({
      name: group.name,
      items: await Promise.all(group.items.map(async (piece) => ({
        id: piece.name,
        status: "unpublished",
        created: 0,
        elements: (await drawSkeleton(pieceSkeleton(piece, t))).elements,
      }))),
    }))).then((groups) => current && setPieces(groups));
    return () => { current = false; };
  }, [language]); // a button says "Button" in the board's language

  useEffect(() => {
    if (!removed) return undefined;
    const timer = setTimeout(() => setRemoved(null), 8000);
    return () => clearTimeout(timer);
  }, [removed]);

  const add = (kind) => (item) => {
    track("library_piece_added", { piece: kind === "own" ? "own" : item.id });
    app.onInsertElements(item.elements);
  };
  const saveSelection = () => {
    const { actionManager } = app;
    actionManager.executeAction(actionManager.actions.addToLibrary, "ui");
    track("library_saved");
  };
  const remove = async (item) => {
    const items = await app.library.getLatestLibrary();
    setRemoved({ item, at: items.findIndex(({ id }) => id === item.id) });
    await app.library.setLibrary(items.filter(({ id }) => id !== item.id));
  };
  const undoRemove = async () => {
    const items = await app.library.getLatestLibrary();
    items.splice(removed.at, 0, removed.item);
    setRemoved(null);
    await app.library.setLibrary(items);
  };
  const openFile = async (event) => {
    const [chosen] = event.target.files;
    event.target.value = "";
    if (!chosen) return;
    try {
      const libraryItems = await loadLibraryFromBlob(chosen, "unpublished");
      await app.library.updateLibrary({ libraryItems, merge: true });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  const saveFile = () => {
    const url = URL.createObjectURL(new Blob([serializeLibraryAsJSON(saved)], { type: "application/json" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "whiteboard-dojo.excalidrawlib" });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const own = useMemo(() => saved.filter((item) => item.elements.length), [saved]);

  return (
    <div className="wd-library">
      <h2>{t("library")}</h2>
      <p className="wd-library-hint">{t("libraryHint")}</p>

      <section>
        <h3>{t("libraryOwn")}</h3>
        {own.length > 0 && (
          <div className="wd-pieces">
            {own.map((item, i) => (
              <Piece key={item.id} name={item.name || t("libraryItem", { number: i + 1 })} item={item} dark={dark} onAdd={add("own")} onRemove={remove} />
            ))}
          </div>
        )}
        {selected ? (
          <button type="button" className="wd-library-save" onClick={saveSelection}><PlusIcon />{t("librarySave")}</button>
        ) : !own.length && <p className="wd-library-empty">{t("libraryEmpty")}</p>}
        {removed && (
          <p className="wd-library-undo" role="status">
            {t("libraryRemoved")} <button type="button" onClick={undoRemove}>{t("undo")}</button>
          </p>
        )}
      </section>

      {pieces.map((group) => (
        <section key={group.name}>
          <h3>{t(group.name)}</h3>
          <div className="wd-pieces is-ready">
            {group.items.map((item) => <Piece key={item.id} name={t(item.id)} item={item} dark={dark} onAdd={add("ready")} />)}
          </div>
        </section>
      ))}

      <div className="wd-library-files">
        <button type="button" onClick={() => file.current.click()}>{t("libraryOpenFile")}</button>
        {own.length > 0 && <button type="button" onClick={saveFile}>{t("librarySaveFile")}</button>}
        {failed && <p role="alert">{t("libraryFileFailed")}</p>}
        <input ref={file} type="file" hidden onChange={openFile} />
      </div>
    </div>
  );
}

// App.jsx calls this when the library or the language changes.
const listeners = new Set();
function onLibrary(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function libraryChanged() { listeners.forEach((listener) => listener()); }

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { boardTitle, currentLanguage, t, templateText } from "./i18n.js";
import {
  CopyIcon, DownloadIcon, ImageIcon, MoreIcon, OpenIcon, PeopleIcon, PinIcon, PlusIcon, RenameIcon, SearchIcon,
  TemplateIcon, TrashIcon, UploadIcon,
} from "./icons.jsx";
import TEMPLATE_GROUPS from "./templates.json";
import { boardThumbnail } from "./thumbnails.js";

// Every browser on an iPhone or iPad is Safari underneath and clears storage the same way.
const SAFARI = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);

const SORTS = {
  edited: ["sortEdited", (a, b) => b.updatedAt - a.updatedAt],
  created: ["sortCreated", (a, b) => b.createdAt - a.createdAt],
  name: ["sortName", (a, b) => boardTitle(a.title).localeCompare(boardTitle(b.title), currentLanguage().code, { numeric: true })],
};
const STARTER_TEMPLATES = ["mind-map", "tutoring-lesson", "kanban", "wireframe-landing"];
const MENU_GAP = 4;

let lastSort = "edited"; // remembered until the page is reloaded

function relativeTime(ms) {
  const format = new Intl.RelativeTimeFormat(currentLanguage().code, { numeric: "auto" });
  const minutes = Math.round((ms - Date.now()) / 60000);
  if (Math.abs(minutes) < 1) return t("justNow");
  if (Math.abs(minutes) < 60) return format.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return format.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 14) return format.format(days, "day");
  if (Math.abs(days) < 60) return format.format(Math.round(days / 7), "week");
  return format.format(Math.round(days / 30), "month");
}

const searchable = (text) => text.toLocaleLowerCase(currentLanguage().code).normalize("NFD").replace(/\p{M}/gu, "");

// Everything saved in this browser: the open board on top with its actions spelled out,
// the rest as a grid of previews with the same actions in a menu.
export default function BoardsBrowser(props) {
  const { boards, currentId, live, dark, notice, onClose, onOpen, onRename } = props;
  const dialog = useRef(null);
  const menu = useRef(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(lastSort);
  const [editingId, setEditingId] = useState(null);
  const [menuFor, setMenuFor] = useState(null); // { board, button }
  const titleId = useId();

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    el.focus(); // not the first button, which would look selected
    return () => el.close();
  }, []);

  const current = boards.find((b) => b.id === currentId);
  const shown = useMemo(() => {
    const wanted = searchable(query.trim());
    return boards
      .filter((b) => (wanted ? searchable(boardTitle(b.title)).includes(wanted) : b.id !== currentId))
      .sort((a, b) => Boolean(b.pinned) - Boolean(a.pinned) || SORTS[sort][1](a, b));
  }, [boards, currentId, query, sort]);

  // The menu sits next to the button that opened it, above it when there's no room below.
  useEffect(() => {
    if (!menuFor) return;
    const el = menu.current;
    el.showPopover();
    const button = menuFor.button.getBoundingClientRect();
    const { width, height } = el.getBoundingClientRect();
    const below = button.bottom + MENU_GAP;
    const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, button.top - MENU_GAP - height);
    el.style.top = `${top}px`;
    el.style.left = `${Math.max(8, Math.min(button.right - width, window.innerWidth - width - 8))}px`;
    el.querySelector("button")?.focus();
    const onToggle = (e) => {
      if (e.newState !== "closed") return;
      setMenuFor(null);
      if (el.contains(document.activeElement) || document.activeElement === document.body) menuFor.button.focus();
    };
    el.addEventListener("toggle", onToggle);
    return () => el.removeEventListener("toggle", onToggle);
  }, [menuFor]);

  const closeMenu = () => menu.current?.hidePopover();

  const onKeyDown = (e) => {
    e.stopPropagation(); // keep Excalidraw's shortcuts out of here
    if (e.key !== "Escape") return;
    e.preventDefault();
    if (menuFor) closeMenu();
    else if (query && e.target.type === "search") setQuery("");
    else onClose();
  };

  const onMenuKeyDown = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...menu.current.querySelectorAll("button")];
    const step = e.key === "ArrowDown" ? 1 : -1;
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  };

  const rename = (id, title) => {
    setEditingId(null);
    if (title !== null) onRename(id, title);
  };

  return (
    <dialog
      ref={dialog}
      className="wd-browser"
      tabIndex={-1}
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="wd-browser-body">
        <header className="wd-browser-head">
          <h2 id={titleId}>{t("myBoards")} <span className="wd-browser-count">{boards.length}</span></h2>
          <div className="wd-browser-create">
            <button className="wd-btn wd-btn-icon" onClick={props.onImport}><UploadIcon />{t("fromFile")}</button>
            <button className="wd-btn wd-btn-icon" onClick={props.onTemplates}><TemplateIcon />{t("fromTemplate")}</button>
            <button className="wd-btn wd-btn-icon wd-btn-primary" onClick={props.onNew}><PlusIcon />{t("newBoard")}</button>
          </div>
          <button className="wd-dialog-close" onClick={onClose} aria-label={t("close")}>×</button>
        </header>

        <div className="wd-browser-scroll">
          {current && !query.trim() && (
            <section className="wd-now" aria-label={t("thisBoard")}>
              <button className="wd-now-preview" onClick={() => onOpen(current.id)} aria-label={`${t("open")}: ${boardTitle(current.title)}`}>
                <Thumbnail board={current} dark={dark} />
              </button>
              <div className="wd-now-info">
                <p className="wd-now-label">{t("thisBoard")}</p>
                {editingId === current.id ? (
                  <TitleInput board={current} onDone={(title) => rename(current.id, title)} />
                ) : (
                  <div className="wd-now-title">
                    <h3>{boardTitle(current.title)}</h3>
                    <button className="wd-icon-btn" onClick={() => setEditingId(current.id)} aria-label={t("rename")} title={t("rename")}><RenameIcon /></button>
                  </div>
                )}
                <p className="wd-browser-meta">{t("edited", { when: relativeTime(current.updatedAt) })}</p>
                <div className="wd-now-actions">
                  <button className="wd-btn wd-btn-icon wd-btn-danger" onClick={() => props.onDrawTogether(current.id)}><PeopleIcon />{t(live ? "liveSession" : "drawTogether")}</button>
                  <button className="wd-btn wd-btn-icon" onClick={() => props.onSave(current.id)}><DownloadIcon />{t("saveToFile")}</button>
                  <button className="wd-btn wd-btn-icon" onClick={() => props.onExportImage(current.id)}><ImageIcon />{t("exportImage")}</button>
                  <button className="wd-btn wd-btn-icon" onClick={() => props.onDuplicate(current.id)}><CopyIcon />{t("duplicate")}</button>
                  <button className="wd-btn wd-btn-icon" onClick={() => props.onDelete(current.id)}><TrashIcon />{t("delete")}</button>
                </div>
              </div>
            </section>
          )}

          {boards.length > 1 ? (
            <>
              <div className="wd-browser-tools">
                <label className="wd-search">
                  <SearchIcon />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("searchBoards")}
                    aria-label={t("searchBoards")}
                  />
                </label>
                <label className="wd-sort">
                  <span>{t("sortBy")}</span>
                  <select value={sort} onChange={(e) => { lastSort = e.target.value; setSort(e.target.value); }}>
                    {Object.entries(SORTS).map(([key, [label]]) => <option key={key} value={key}>{t(label)}</option>)}
                  </select>
                </label>
              </div>
              {shown.length ? (
                <ul className="wd-cards" aria-label={t(query.trim() ? "myBoards" : "otherBoards")}>
                  {shown.map((board) => (
                    <li key={board.id} className="wd-card">
                      <button className="wd-card-preview" onClick={() => onOpen(board.id)} aria-label={`${t("open")}: ${boardTitle(board.title)}`}>
                        <Thumbnail board={board} dark={dark} />
                      </button>
                      {board.pinned && <span className="wd-card-pin" title={t("pinned")}><PinIcon /><span className="wd-visually-hidden">{t("pinned")}</span></span>}
                      <div className="wd-card-foot">
                        <div className="wd-card-text">
                          {editingId === board.id ? (
                            <TitleInput board={board} onDone={(title) => rename(board.id, title)} />
                          ) : (
                            <p className="wd-card-title" title={boardTitle(board.title)}>{boardTitle(board.title)}</p>
                          )}
                          <p className="wd-browser-meta">{t("edited", { when: relativeTime(board.updatedAt) })}</p>
                        </div>
                        <button
                          className="wd-icon-btn"
                          aria-label={t("moreActions", { title: boardTitle(board.title) })}
                          aria-haspopup="menu"
                          aria-expanded={menuFor?.board.id === board.id}
                          onClick={(e) => setMenuFor({ board, button: e.currentTarget })}
                        >
                          <MoreIcon />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="wd-browser-empty" role="status">{t("noMatches", { query: query.trim() })}</p>
              )}
            </>
          ) : (
            <section>
              <p className="wd-browser-hint">{t("tryTemplate")}</p>
              <ul className="wd-cards">
                {STARTER_TEMPLATES.map((slug) => <StarterCard key={slug} slug={slug} onPick={props.onPickTemplate} />)}
              </ul>
            </section>
          )}
        </div>

        <footer className="wd-browser-foot">
          <p>{t("boardsNote")}{SAFARI && ` ${t("safariNote")}`}</p>
          <button className="wd-btn wd-btn-icon" onClick={props.onBackup}><DownloadIcon />{t("backUpAll")}</button>
        </footer>

        {notice && (
          <div className="wd-notice" role="status">
            <span>{notice.text}</span>
            {notice.onUndo && <button onClick={notice.onUndo}>{t("undo")}</button>}
          </div>
        )}

        <div ref={menu} popover="auto" className="wd-menu" role="menu" onKeyDown={onMenuKeyDown}>
          {menuFor && (
            <BoardMenu
              board={menuFor.board}
              actions={props}
              onRename={() => setEditingId(menuFor.board.id)}
              onPicked={closeMenu}
            />
          )}
        </div>
      </div>
    </dialog>
  );
}

function BoardMenu({ board, actions, onRename, onPicked }) {
  const { id } = board;
  const item = (icon, label, run, className) => (
    <button role="menuitem" className={className} onClick={() => { onPicked(); run(id); }}>{icon}{t(label)}</button>
  );
  return (
    <>
      {item(<OpenIcon />, "open", actions.onOpen)}
      {item(<PeopleIcon />, "drawTogether", actions.onDrawTogether)}
      <hr />
      {item(<RenameIcon />, "rename", onRename)}
      {item(<CopyIcon />, "duplicate", actions.onDuplicate)}
      {item(<PinIcon />, board.pinned ? "unpin" : "pin", () => actions.onPin(id, !board.pinned))}
      <hr />
      {item(<DownloadIcon />, "saveToFile", actions.onSave)}
      {item(<ImageIcon />, "exportImage", actions.onExportImage)}
      <hr />
      {item(<TrashIcon />, "delete", actions.onDelete, "is-danger")}
    </>
  );
}

function TitleInput({ board, onDone }) {
  const [draft, setDraft] = useState(boardTitle(board.title));
  const finished = useRef(false);
  const finish = (title) => {
    if (finished.current) return; // Enter and Escape also blur the field
    finished.current = true;
    onDone(title);
  };
  return (
    <input
      className="wd-title-input"
      value={draft}
      maxLength={120}
      aria-label={t("rename")}
      ref={(el) => { if (el && !el.dataset.ready) { el.dataset.ready = "1"; el.focus(); el.select(); } }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => finish(draft)}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return; // Enter that confirms Japanese input
        if (e.key === "Enter") finish(draft);
        if (e.key === "Escape") finish(null);
        if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); }
      }}
    />
  );
}

function StarterCard({ slug, onPick }) {
  const template = TEMPLATE_GROUPS.flatMap((g) => g.items).find((i) => i.slug === slug);
  const { title } = templateText(template);
  return (
    <li className="wd-card">
      <button className="wd-card-preview is-template" onClick={() => onPick(slug)} aria-label={title}>
        <img src={`../images/templates/${slug}.webp`} alt="" loading="lazy" />
      </button>
      <div className="wd-card-foot"><p className="wd-card-title">{title}</p></div>
    </li>
  );
}

// Drawn when it scrolls into view. Until then the space is a quiet placeholder.
function Thumbnail({ board, dark }) {
  const holder = useRef(null);
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let url = null;
    let gone = false;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const blob = await boardThumbnail(board.id, dark);
        if (gone) return;
        if (!blob) return setState({ status: "empty" });
        url = URL.createObjectURL(blob);
        setState({ status: "ready", url });
      } catch {
        if (!gone) setState({ status: "failed" });
      }
    }, { rootMargin: "200px" });
    observer.observe(holder.current);
    return () => {
      gone = true;
      observer.disconnect();
      if (url) URL.revokeObjectURL(url);
    };
  }, [board.id, board.updatedAt, dark]);

  return (
    <span ref={holder} className={`wd-thumb is-${state.status}`}>
      {state.status === "ready" && <img src={state.url} alt="" />}
      {state.status === "empty" && <span>{t("emptyBoard")}</span>}
      {state.status === "failed" && <ImageIcon />}
    </span>
  );
}

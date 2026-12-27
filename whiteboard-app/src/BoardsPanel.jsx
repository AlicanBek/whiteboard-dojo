import { useState } from "react";
import { boardTitle, currentLanguage, t } from "./i18n.js";
import { DownloadIcon, ImageIcon, PeopleIcon, RenameIcon, TemplateIcon, UploadIcon } from "./icons.jsx";

function relativeTime(ms) {
  const timeFormat = new Intl.RelativeTimeFormat(currentLanguage().code, { numeric: "auto" });
  const minutes = Math.round((ms - Date.now()) / 60000);
  if (Math.abs(minutes) < 1) return t("justNow");
  if (Math.abs(minutes) < 60) return timeFormat.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return timeFormat.format(hours, "hour");
  return timeFormat.format(Math.round(hours / 24), "day");
}

export default function BoardsPanel({
  boards,
  currentId,
  live,
  onOpen,
  onNew,
  onImport,
  onTemplates,
  onSave,
  onExportImage,
  onDrawTogether,
  onRename,
  onDelete,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");

  const startRename = (board) => {
    setEditingId(board.id);
    setDraft(boardTitle(board.title));
  };

  const commitRename = () => {
    if (editingId) onRename(editingId, draft);
    setEditingId(null);
  };

  return (
    <div className="wd-boards">
      <div className="wd-boards-section">
        <h3 className="wd-boards-heading">{t("thisBoard")}</h3>
        <button className="wd-boards-item" onClick={onDrawTogether}>
          <PeopleIcon />
          {t(live ? "liveSession" : "drawTogether")}
        </button>
        <button className="wd-boards-item" onClick={onSave}>
          <DownloadIcon />
          {t("saveToFile")}
        </button>
        <button className="wd-boards-item" onClick={onExportImage}>
          <ImageIcon />
          {t("exportImage")}
        </button>
        <button className="wd-boards-item" onClick={() => {
          const board = boards.find((b) => b.id === currentId);
          if (board) startRename(board);
        }}>
          <RenameIcon />
          {t("rename")}
        </button>
      </div>

      <div className="wd-boards-section">
        <h3 className="wd-boards-heading">{t("allBoards")}</h3>
        <div className="wd-boards-actions">
          <button className="wd-btn wd-btn-primary wd-boards-new" onClick={onNew}>{t("newBoard")}</button>
          <button className="wd-btn wd-btn-icon" onClick={onTemplates}><TemplateIcon />{t("fromTemplate")}</button>
          <button className="wd-btn wd-btn-icon" onClick={onImport}><UploadIcon />{t("fromFile")}</button>
        </div>
      </div>

      <ul className="wd-boards-list">
        {boards.map((board) => (
          <li key={board.id} className={board.id === currentId ? "wd-board is-current" : "wd-board"}>
            {editingId === board.id ? (
              <input
                className="wd-board-input"
                value={draft}
                autoFocus
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitRename();
                  if (e.key === "Escape") setEditingId(null);
                  e.stopPropagation(); // keep Excalidraw shortcuts out of the input
                }}
              />
            ) : (
              <button className="wd-board-open" onClick={() => onOpen(board.id)} onDoubleClick={() => startRename(board)}>
                <span className="wd-board-title">{boardTitle(board.title)}</span>
                <span className="wd-board-meta">{t("edited", { when: relativeTime(board.updatedAt) })}</span>
              </button>
            )}
            <div className="wd-board-tools">
              <button className="wd-icon-btn" title={t("rename")} onClick={() => startRename(board)}>✎</button>
              <button
                className="wd-icon-btn"
                title={t("delete")}
                onClick={() => window.confirm(t("deleteConfirm", { title: boardTitle(board.title) })) && onDelete(board.id)}
              >
                🗑
              </button>
            </div>
          </li>
        ))}
      </ul>

      <p className="wd-boards-note">
        {t("boardsNote")}
      </p>
    </div>
  );
}

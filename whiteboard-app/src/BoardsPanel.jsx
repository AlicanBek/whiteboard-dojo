import { useState } from "react";
import { DownloadIcon, ImageIcon, PeopleIcon, RenameIcon, TemplateIcon, UploadIcon } from "./icons.jsx";

const timeFormat = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

function relativeTime(ms) {
  const minutes = Math.round((ms - Date.now()) / 60000);
  if (Math.abs(minutes) < 1) return "just now";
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
    setDraft(board.title);
  };

  const commitRename = () => {
    if (editingId) onRename(editingId, draft);
    setEditingId(null);
  };

  return (
    <div className="wd-boards">
      <div className="wd-boards-section">
        <h3 className="wd-boards-heading">This board</h3>
        <button className="wd-boards-item" onClick={onDrawTogether}>
          <PeopleIcon />
          {live ? "Live session" : "Draw together"}
        </button>
        <button className="wd-boards-item" onClick={onSave}>
          <DownloadIcon />
          Save board to file
        </button>
        <button className="wd-boards-item" onClick={onExportImage}>
          <ImageIcon />
          Export as image
        </button>
        <button className="wd-boards-item" onClick={() => {
          const board = boards.find((b) => b.id === currentId);
          if (board) startRename(board);
        }}>
          <RenameIcon />
          Rename
        </button>
      </div>

      <div className="wd-boards-section">
        <h3 className="wd-boards-heading">All boards</h3>
        <div className="wd-boards-actions">
          <button className="wd-btn wd-btn-primary" onClick={onNew}>New board</button>
          <button className="wd-btn wd-btn-icon" onClick={onImport}><UploadIcon />Open from file…</button>
        </div>
        <button className="wd-boards-item" onClick={onTemplates}>
          <TemplateIcon />
          Start from a template
        </button>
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
                <span className="wd-board-title">{board.title}</span>
                <span className="wd-board-meta">Edited {relativeTime(board.updatedAt)}</span>
              </button>
            )}
            <div className="wd-board-tools">
              <button className="wd-icon-btn" title="Rename" onClick={() => startRename(board)}>✎</button>
              <button
                className="wd-icon-btn"
                title="Delete"
                onClick={() => window.confirm(`Delete “${board.title}”? This can't be undone.`) && onDelete(board.id)}
              >
                🗑
              </button>
            </div>
          </li>
        ))}
      </ul>

      <p className="wd-boards-note">
        Boards are stored only in this browser. Save a board to a file to keep a backup or open it on another device.
      </p>
    </div>
  );
}

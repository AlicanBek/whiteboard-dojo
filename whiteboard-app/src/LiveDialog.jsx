import { useEffect, useRef, useState } from "react";

const STATUS_TEXT = {
  connecting: "Connecting…",
  unreachable: "Can't reach the live service right now. Your board is safe in this browser, and we'll keep trying.",
  closed: "Disconnected",
  full: "This session is full. Up to 30 people can join one session.",
};

function peopleText(count) {
  if (count <= 1) return "Connected. Waiting for others to join.";
  return `Connected. ${count} people are here.`;
}

export default function LiveDialog({ live, name, onNameChange, onStart, onStop, onClose }) {
  const [copied, setCopied] = useState(false);
  const linkInput = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(live.link);
    } catch {
      linkInput.current?.select();
      document.execCommand("copy");
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="wd-dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="wd-dialog" role="dialog" aria-modal="true" aria-labelledby="wd-live-title">
        <button className="wd-dialog-close" onClick={onClose} aria-label="Close">×</button>
        <h2 id="wd-live-title">{live ? "You are live" : "Draw together, live"}</h2>

        {!live ? (
          <>
            <p>
              Send a link and draw on this board together in real time. Everyone sees each other's cursors and
              changes instantly. No accounts needed, and the session is end-to-end encrypted, so not even
              Whiteboard Dojo can see the board.
            </p>
            <NameField name={name} onNameChange={onNameChange} />
            <button className="wd-btn wd-btn-primary" onClick={onStart}>Start and get the link</button>
          </>
        ) : (
          <>
            <label className="wd-field">
              <span>Share this link</span>
              <div className="wd-link-row">
                <input ref={linkInput} value={live.link} readOnly onFocus={(e) => e.target.select()} />
                <button className="wd-btn wd-btn-primary" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
              </div>
            </label>
            <p className={`wd-live-status is-${live.status}`}>
              {live.status === "connected" ? peopleText(live.peerCount + 1) : STATUS_TEXT[live.status]}
            </p>
            <NameField name={name} onNameChange={onNameChange} />
            <p className="wd-dialog-note">
              Anyone with the link can join and edit. When you stop, the board stays saved in this browser.
            </p>
            <button className="wd-btn wd-btn-danger" onClick={onStop}>Stop session</button>
          </>
        )}
      </div>
    </div>
  );
}

function NameField({ name, onNameChange }) {
  return (
    <label className="wd-field">
      <span>Your name</span>
      <input value={name} maxLength={30} onChange={(e) => onNameChange(e.target.value)} placeholder="Guest" />
    </label>
  );
}

import { useEffect, useRef, useState } from "react";
import { t } from "./i18n.js";

const STATUS_KEYS = {
  connecting: "statusConnecting",
  unreachable: "statusUnreachable",
  closed: "statusClosed",
  full: "statusFull",
};

function statusText(status, people) {
  if (status !== "connected") return t(STATUS_KEYS[status]);
  return people <= 1 ? t("statusWaiting") : t("statusPeople", { count: people });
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
        <button className="wd-dialog-close" onClick={onClose} aria-label={t("close")}>×</button>
        <h2 id="wd-live-title">{t(live ? "youAreLive" : "liveTitle")}</h2>

        {!live ? (
          <>
            <p>{t("liveIntro")}</p>
            <NameField name={name} onNameChange={onNameChange} />
            <button className="wd-btn wd-btn-primary" onClick={onStart}>{t("startAndGetLink")}</button>
          </>
        ) : (
          <>
            <label className="wd-field">
              <span>{t("shareThisLink")}</span>
              <div className="wd-link-row">
                <input ref={linkInput} value={live.link} readOnly onFocus={(e) => e.target.select()} />
                <button className="wd-btn wd-btn-primary" onClick={copy}>{t(copied ? "copied" : "copyLink")}</button>
              </div>
            </label>
            <p className={`wd-live-status is-${live.status}`}>
              {statusText(live.status, live.peerCount + 1)}
            </p>
            <NameField name={name} onNameChange={onNameChange} />
            <p className="wd-dialog-note">{t("liveNote")}</p>
            <button className="wd-btn wd-btn-danger" onClick={onStop}>{t("stopSession")}</button>
          </>
        )}
      </div>
    </div>
  );
}

function NameField({ name, onNameChange }) {
  return (
    <label className="wd-field">
      <span>{t("yourName")}</span>
      <input value={name} maxLength={30} onChange={(e) => onNameChange(e.target.value)} placeholder={t("guest")} />
    </label>
  );
}

import { useEffect, useState } from "react";
import { t } from "./i18n.js";
import { track } from "./track.js";

const STEP_SECONDS = 60;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ChallengeTimer({ challenge, autoStart, onAutoStart, onClose }) {
  const [total, setTotal] = useState(challenge.timer);
  const [left, setLeft] = useState(challenge.timer);
  // A clock started on the Dojo page keeps going here, once; reopening the board later doesn't restart it.
  const [running, setRunning] = useState(Boolean(autoStart));

  useEffect(() => {
    if (!autoStart) return;
    track("challenge_timer_started", { minutes: Math.round(challenge.timer / 60), carried_over: true });
    onAutoStart?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => {
      setLeft((seconds) => {
        if (seconds <= 1) {
          setRunning(false);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [running]);

  useEffect(() => {
    if (left === 0) track("challenge_timer_finished", { minutes: Math.round(total / 60) });
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  const adjust = (delta) => {
    const next = Math.max(STEP_SECONDS, total + delta);
    setTotal(next);
    setLeft((seconds) => Math.max(0, seconds + (next - total)));
  };

  const reset = () => {
    setRunning(false);
    setLeft(total);
  };

  const timeUp = left === 0;

  return (
    <div className={timeUp ? "wd-timer is-up" : "wd-timer"} role="timer" aria-live="polite">
      <div className="wd-timer-brief" title={`Design ${challenge.design} for ${challenge.for} to help ${challenge.toHelp}`}>
        <span className="wd-timer-label">{t("challenge")}</span>
        <span className="wd-timer-design">Design {challenge.design}</span>
      </div>
      <div className="wd-timer-clock">
        <button className="wd-icon-btn" onClick={() => adjust(-STEP_SECONDS)} disabled={running} title={t("minuteLess")}>−</button>
        <span className="wd-timer-time">{timeUp ? t("timeUp") : formatTime(left)}</span>
        <button className="wd-icon-btn" onClick={() => adjust(STEP_SECONDS)} disabled={running} title={t("minuteMore")}>+</button>
      </div>
      <div className="wd-timer-actions">
        {timeUp ? (
          <button className="wd-btn" onClick={reset}>{t("restart")}</button>
        ) : (
          <button
            className="wd-btn wd-btn-primary"
            onClick={() => {
              if (!running && left === total) track("challenge_timer_started", { minutes: Math.round(total / 60) });
              setRunning((r) => !r);
            }}
          >
            {t(running ? "pause" : left === total ? "start" : "resume")}
          </button>
        )}
        {!timeUp && left !== total && <button className="wd-btn" onClick={reset}>{t("reset")}</button>}
        <button className="wd-icon-btn" onClick={onClose} title={t("hideTimer")}>✕</button>
      </div>
    </div>
  );
}

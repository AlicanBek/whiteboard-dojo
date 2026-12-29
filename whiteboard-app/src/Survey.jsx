import { useEffect, useRef, useState } from "react";
import { currentLanguage, t } from "./i18n.js";

// One question, asked once, after someone has really used the board: what is it for?
// Then an optional message. survey-worker/ saves the answer. Nothing from the board is sent.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8789";
const STORE_KEY = "wd-survey"; // { active: seconds of use, shown: times shown, done: true }
const ASK_AFTER_S = 2 * 60;
const TICK_S = 5;
const IDLE_AFTER_MS = 60_000;
const MAX_SHOWN = 2; // ignored twice means no
const THANKS_MS = 3000;

const PURPOSES = [
  ["teach", "askTeach"],
  ["learn", "askLearn"],
  ["work", "askWork"],
  ["interview", "askInterview"],
  ["personal", "askPersonal"],
  ["other", "askOther"],
];

function readStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return { done: true }; }
}

function writeStore(patch) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ ...readStore(), ...patch })); } catch { /* storage blocked */ }
}

async function send(answer) {
  // Plain text on purpose: it spares the browser an extra permission request.
  const response = await fetch(`${API_URL}/answer`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(answer),
    keepalive: true,
  });
  if (!response.ok) throw new Error(String(response.status));
}

export default function Survey({ api, hasEdited, busy, live }) {
  const [step, setStep] = useState(null); // null | "ask" | "message" | "sent"
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const answer = useRef(null);
  const messageBox = useRef(null);
  const latest = useRef(null);
  latest.current = { api, hasEdited, busy };

  // Counts time only while the person is active in a visible tab, across visits.
  useEffect(() => {
    const store = readStore();
    if (store.done || (store.shown ?? 0) >= MAX_SHOWN) return;
    let lastInput = 0;
    const mark = () => { lastInput = Date.now(); };
    const events = ["pointerdown", "pointermove", "keydown"];
    for (const name of events) window.addEventListener(name, mark, { capture: true, passive: true });

    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || Date.now() - lastInput > IDLE_AFTER_MS) return;
      const active = (readStore().active ?? 0) + TICK_S;
      writeStore({ active });
      const now = latest.current;
      if (active < ASK_AFTER_S || !now.hasEdited() || now.busy || !isCalm(now.api)) return;
      const { done, shown = 0 } = readStore(); // another tab may have asked meanwhile
      stop();
      if (done || shown >= MAX_SHOWN) return;
      writeStore({ shown: shown + 1 });
      setStep("ask");
    }, TICK_S * 1000);

    function stop() {
      clearInterval(timer);
      for (const name of events) window.removeEventListener(name, mark, { capture: true });
    }
    return stop;
  }, []);

  useEffect(() => {
    // On touch screens, focusing would push the keyboard up uninvited.
    if (step === "message" && window.matchMedia("(pointer: fine)").matches) messageBox.current?.focus();
    if (step !== "sent") return;
    const timer = setTimeout(() => setStep(null), THANKS_MS);
    return () => clearTimeout(timer);
  }, [step]);

  if (!step) return null;

  const close = () => {
    writeStore({ done: true });
    setStep(null);
  };

  const choose = (purpose) => {
    writeStore({ done: true });
    answer.current = { id: crypto.randomUUID(), purpose, lang: currentLanguage().code, live: Boolean(live) };
    send(answer.current).catch(() => { /* a message sent afterwards carries the choice too */ });
    setStep("message");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!message.trim()) return close();
    setSending(true);
    setFailed(false);
    try {
      await send({ ...answer.current, message });
      setStep("sent");
    } catch {
      setFailed(true);
    }
    setSending(false);
  };

  return (
    <section
      className="wd-survey"
      aria-labelledby="wd-survey-title"
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      {step !== "sent" && <button className="wd-dialog-close" onClick={close} aria-label={t("close")}>×</button>}

      {step === "ask" && (
        <>
          <h2 id="wd-survey-title">{t("askTitle")}</h2>
          <div className="wd-survey-options">
            {PURPOSES.map(([purpose, key]) => (
              <button key={purpose} className="wd-survey-option" onClick={() => choose(purpose)}>{t(key)}</button>
            ))}
          </div>
          <p className="wd-survey-note">{t("askNote")}</p>
        </>
      )}

      {step === "message" && (
        <form onSubmit={submit}>
          <h2 id="wd-survey-title">{t("askThanks")}</h2>
          <label htmlFor="wd-survey-message">{t("askMessage")}</label>
          <textarea
            id="wd-survey-message"
            ref={messageBox}
            rows={3}
            maxLength={1000}
            value={message}
            placeholder={t("askPlaceholder")}
            aria-describedby="wd-survey-reply"
            onChange={(e) => setMessage(e.target.value)}
          />
          <p className="wd-survey-note" id="wd-survey-reply">{t("askReply")}</p>
          {failed && <p className="wd-survey-error" role="alert">{t("askFailed")}</p>}
          <button className="wd-btn wd-btn-primary" type="submit" disabled={sending}>{t("askSend")}</button>
        </form>
      )}

      {step === "sent" && <h2 id="wd-survey-title" role="status">{t("askSent")}</h2>}
    </section>
  );
}

// Never pop up mid-stroke, while typing, or on top of something else that's open.
function isCalm(api) {
  if (!api || document.querySelector(".wd-consent")) return false;
  const s = api.getAppState();
  return !(
    s.newElement || s.multiElement || s.editingTextElement || s.selectedElementsAreBeingDragged ||
    s.isResizing || s.openDialog || s.openMenu || s.openSidebar || s.openPopup || s.cursorButton === "down"
  );
}

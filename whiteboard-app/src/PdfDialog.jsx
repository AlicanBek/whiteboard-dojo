import { useEffect, useRef, useState } from "react";
import { t } from "./i18n.js";
import { MAX_PDF_PAGES, openPdf } from "./pdf.js";
import { useDialog } from "./useDialog.js";

// Asks which pages to add. A one-page PDF goes straight onto the board.
export default function PdfDialog({ file, onAdd, onClose }) {
  const [pdf, setPdf] = useState(null);
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("1");
  const [progress, setProgress] = useState(null); // { done, total } while pages are drawn
  const [error, setError] = useState(null);
  const cancelled = useRef(false);

  const add = async (doc, first, last) => {
    const total = last - first + 1;
    try {
      const pages = [];
      for (let number = first; number <= last; number += 1) {
        setProgress({ done: number - first, total });
        pages.push(await doc.renderPage(number));
        if (cancelled.current) return;
      }
      onAdd(pages);
    } catch {
      if (cancelled.current) return;
      setProgress(null);
      setError(t("pdfFailed"));
    }
  };

  useEffect(() => {
    cancelled.current = false;
    let doc;
    (async () => {
      try {
        doc = await openPdf(file);
        if (cancelled.current) return doc.close();
        setPdf(doc);
        setTo(String(Math.min(doc.pageCount, MAX_PDF_PAGES)));
        if (doc.pageCount === 1) add(doc, 1, 1);
      } catch (e) {
        if (!cancelled.current) setError(t({ PasswordException: "pdfLocked", ReaderError: "pdfNoReader" }[e?.name] ?? "pdfFailed"));
      }
    })();
    return () => {
      cancelled.current = true;
      doc?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const dialog = useDialog(onClose);

  const first = Number(from);
  const last = Number(to);
  const inRange = pdf && Number.isInteger(first) && Number.isInteger(last) && first >= 1 && last >= first && last <= pdf.pageCount;
  const tooMany = inRange && last - first + 1 > MAX_PDF_PAGES;
  const choosing = pdf && pdf.pageCount > 1 && !progress && !error;

  return (
    <div className="wd-dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && !progress && onClose()}>
      <div className="wd-dialog" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="wd-pdf-title">
        <button className="wd-dialog-close" onClick={onClose} aria-label={t("close")}>×</button>
        <h2 id="wd-pdf-title">{t("pdfTitle")}</h2>
        <p className="wd-pdf-name">{file.name}</p>
        {error && <p className="wd-pdf-error" role="alert">{error}</p>}
        {!error && !choosing && (
          <div className="wd-pdf-progress" role="status">
            <span>{progress ? t("pdfAdding", { page: progress.done + 1, total: progress.total }) : t("pdfReading")}</span>
            <progress max={progress?.total ?? 1} value={progress ? progress.done : undefined} />
          </div>
        )}
        {choosing && (
          <form onSubmit={(e) => { e.preventDefault(); if (inRange && !tooMany) add(pdf, first, last); }}>
            <p>{t("pdfWhich", { count: pdf.pageCount })}</p>
            <div className="wd-pdf-range">
              <label className="wd-field">
                <span>{t("pdfFrom")}</span>
                <input type="number" inputMode="numeric" min="1" max={pdf.pageCount} value={from} onChange={(e) => setFrom(e.target.value)} aria-describedby="wd-pdf-hint" />
              </label>
              <label className="wd-field">
                <span>{t("pdfTo")}</span>
                <input type="number" inputMode="numeric" min="1" max={pdf.pageCount} value={to} onChange={(e) => setTo(e.target.value)} aria-describedby="wd-pdf-hint" />
              </label>
            </div>
            <p id="wd-pdf-hint" className={`wd-dialog-note${tooMany ? " is-warning" : ""}`}>
              {tooMany || pdf.pageCount > MAX_PDF_PAGES ? `${t("pdfLimit", { max: MAX_PDF_PAGES })} ` : ""}{t("pdfPrivate")}
            </p>
            <button className="wd-btn wd-btn-primary" disabled={!inRange || tooMany}>{t("pdfAdd")}</button>
          </form>
        )}
      </div>
    </div>
  );
}

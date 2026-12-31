import { PAPERS } from "./paper.js";
import { t } from "./i18n.js";

const NAMES = { plain: "paperPlain", grid: "paperGrid", lines: "paperLines", dots: "paperDots" };

export default function PaperPicker({ value, onChange }) {
  return (
    <div className="wd-papers" role="radiogroup" aria-label={t("paper")}>
      <span className="wd-papers-title">{t("paper")}</span>
      <div className="wd-papers-row">
        {PAPERS.map((paper) => (
          <button
            key={paper}
            type="button"
            role="radio"
            aria-checked={value === paper}
            className="wd-paper-btn"
            onClick={() => onChange(paper)}
          >
            <span className={`wd-paper-sample is-${paper}`} aria-hidden="true" />
            <span>{t(NAMES[paper])}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

import { HighlighterIcon, PencilIcon, PenIcon } from "./icons.jsx";
import { t } from "./i18n.js";

const OPTIONS = [
  { value: "pen", Icon: PenIcon },
  { value: "pencil", Icon: PencilIcon },
  { value: "highlighter", Icon: HighlighterIcon },
];

// Uses the class names of Excalidraw's side panel, where it's shown.
export default function PenPicker({ value, onChange }) {
  return (
    <fieldset className="wd-pens">
      <legend>{t("pens")}</legend>
      <div className="buttonList">
        {OPTIONS.map(({ value: option, Icon }) => (
          <label key={option} className={value === option ? "active" : ""} title={t(option)}>
            <input type="radio" name="wd-pen" checked={value === option} onChange={() => onChange(option)} aria-label={t(option)} />
            <Icon />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

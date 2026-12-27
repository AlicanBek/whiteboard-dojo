import { useEffect } from "react";
import { t, templateGroup, templateText } from "./i18n.js";
import TEMPLATE_GROUPS from "./templates.json";

// Ready-made diagrams. Picking one opens it as a new board of editable shapes, the same
// way a diagram link does. The previews are shared with the /ai page.
export default function TemplatesDialog({ onPick, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="wd-dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="wd-dialog wd-dialog-wide" role="dialog" aria-modal="true" aria-labelledby="wd-templates-title">
        <button className="wd-dialog-close" onClick={onClose} aria-label={t("close")}>×</button>
        <h2 id="wd-templates-title">{t("startFromTemplate")}</h2>
        <p>{t("templatesIntro")}</p>
        <div className="wd-templates">
          {TEMPLATE_GROUPS.map((group) => (
            <section key={group.group}>
              <h3 className="wd-templates-group">{templateGroup(group.group)}</h3>
              <div className="wd-templates-grid">
                {group.items.map((template) => {
                  const { title, description } = templateText(template);
                  return (
                    <button key={template.slug} className="wd-template" onClick={() => onPick(template)}>
                      <img src={`../images/templates/${template.slug}.webp`} alt="" loading="lazy" width="1200" height="750" />
                      <span className="wd-template-title">{title}</span>
                      <span className="wd-template-desc">{description}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

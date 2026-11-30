import { useEffect } from "react";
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
        <button className="wd-dialog-close" onClick={onClose} aria-label="Close">×</button>
        <h2 id="wd-templates-title">Start from a template</h2>
        <p>Each one opens as a new board. Every box and arrow can be moved, renamed or deleted.</p>
        <div className="wd-templates">
          {TEMPLATE_GROUPS.map((group) => (
            <section key={group.group}>
              <h3 className="wd-templates-group">{group.group}</h3>
              <div className="wd-templates-grid">
                {group.items.map((t) => (
                  <button key={t.slug} className="wd-template" onClick={() => onPick(t)}>
                    <img src={`../images/templates/${t.slug}.webp`} alt="" loading="lazy" width="1200" height="750" />
                    <span className="wd-template-title">{t.title}</span>
                    <span className="wd-template-desc">{t.description}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

(function () {
    var PRESETS = {
        flowchart: [
            "flowchart LR",
            "  A([Visitor lands]) --> B{Has an account?}",
            "  B -- Yes --> L[Log in]",
            "  B -- No --> S[Sign up]",
            "  S --> V[Verify email]",
            "  V --> O[Onboarding]",
            "  L --> H[Home]",
            "  O --> H",
            "  classDef brand fill:#fde8e8,stroke:#e32727",
            "  classDef ask fill:#fff4d6,stroke:#c98a00",
            "  class A brand",
            "  class B ask"
        ].join("\n"),
        sequence: [
            "sequenceDiagram",
            "  participant U as User",
            "  participant A as App",
            "  participant S as Server",
            "  U->>A: Enter email and password",
            "  A->>S: POST /login",
            "  S-->>A: Session token",
            "  A-->>U: Show dashboard"
        ].join("\n"),
        "class": [
            "classDiagram",
            "  class Order {",
            "    +id",
            "    +total",
            "    +pay()",
            "  }",
            "  class Customer {",
            "    +name",
            "    +email",
            "  }",
            "  class Item {",
            "    +title",
            "    +price",
            "  }",
            "  Customer \"1\" --> \"*\" Order",
            "  Order \"1\" --> \"*\" Item"
        ].join("\n"),
        state: [
            "stateDiagram-v2",
            "  [*] --> Draft",
            "  Draft --> InReview: submit",
            "  InReview --> Draft: changes requested",
            "  InReview --> Published: approve",
            "  Published --> [*]"
        ].join("\n")
    };
    var STORE = "wd-mermaid-code";
    var BOARD = "../whiteboard/";

    var code = document.getElementById("mm-code");
    var preview = document.getElementById("mm-preview");
    var status = document.getElementById("mm-status");
    var openBtn = document.getElementById("mm-open");
    var copyBtn = document.getElementById("mm-copy");
    var svgBtn = document.getElementById("mm-svg");
    var lastSvg = "";
    var seq = 0;
    var timer;

    function track(name, params) {
        if (typeof window.gtag === "function") window.gtag("event", name, params || {});
    }

    function titleFor(src) {
        var first = (src.trim().split("\n")[0] || "").trim().split(/\s+/)[0];
        var map = { flowchart: "Flowchart", graph: "Flowchart", sequenceDiagram: "Sequence diagram", classDiagram: "Class diagram" };
        return map[first] || "Mermaid diagram";
    }

    function boardHref(src) {
        return BOARD + "#mermaid=" + encodeURIComponent(src.trim()) + "&title=" + encodeURIComponent(titleFor(src));
    }

    function setStatus(text, isError) {
        status.textContent = text;
        status.classList.toggle("is-error", !!isError);
    }

    // The board can only draw code that parses, so the two board buttons wait for that.
    var canOpen = true;

    function setCanOpen(ok) {
        canOpen = ok;
        openBtn.classList.toggle("is-disabled", !ok);
        if (ok) openBtn.removeAttribute("aria-disabled"); else openBtn.setAttribute("aria-disabled", "true");
        copyBtn.disabled = !ok;
        updateLink();
    }

    function updateLink() {
        if (canOpen) openBtn.href = boardHref(code.value); else openBtn.removeAttribute("href");
    }

    async function render() {
        var src = code.value;
        try { localStorage.setItem(STORE, src); } catch (e) {}
        updateLink();
        if (!src.trim()) {
            preview.innerHTML = '<p class="mm-hint">Type some Mermaid code to see it here.</p>';
            lastSvg = "";
            setStatus("");
            setCanOpen(false);
            return;
        }
        if (!window.mermaid) { setCanOpen(true); return; }
        var id = "mm-render-" + (++seq);
        var mine = seq;
        try {
            await window.mermaid.parse(src);
            var out = await window.mermaid.render(id, src);
            if (mine !== seq) return;
            preview.innerHTML = out.svg;
            lastSvg = out.svg;
            setStatus("");
            setCanOpen(true);
        } catch (err) {
            if (mine !== seq) return;
            setCanOpen(false);
            var leftover = document.getElementById("d" + id) || document.getElementById(id);
            if (leftover) leftover.remove();
            var msg = (err && (err.message || err.str)) ? String(err.message || err.str) : "Mermaid couldn't read this code.";
            setStatus(msg.split("\n").slice(0, 4).join(" "), true);
        }
    }

    function schedule() {
        clearTimeout(timer);
        timer = setTimeout(render, 300);
    }

    function openInNewTab(e) {
        e.preventDefault();
        if (!canOpen) return;
        track("mermaid_open_board", { diagram: titleFor(code.value) });
        var w = window.open(openBtn.href, "_blank", "noopener");
        if (!w) window.location.href = openBtn.href;
    }

    async function copyLink() {
        if (!canOpen) return;
        var url = new URL(boardHref(code.value), window.location.href).href;
        try {
            await navigator.clipboard.writeText(url);
            setStatus("Board link copied. Anyone who opens it gets their own editable copy.");
        } catch (e) {
            window.prompt("Copy this link:", url);
        }
        track("mermaid_copy_link");
    }

    function downloadSvg() {
        if (!lastSvg) { setStatus("Fix the code first so there's something to download.", true); return; }
        var blob = new Blob([lastSvg], { type: "image/svg+xml" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "mermaid-diagram.svg";
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
        track("mermaid_download_svg");
    }

    var saved = null;
    try { saved = localStorage.getItem(STORE); } catch (e) {}
    code.value = saved && saved.trim() ? saved : PRESETS.flowchart;
    updateLink();

    document.querySelectorAll("[data-preset]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            code.value = PRESETS[btn.getAttribute("data-preset")];
            track("mermaid_preset", { preset: btn.getAttribute("data-preset") });
            render();
        });
    });
    code.addEventListener("input", schedule);
    openBtn.addEventListener("click", openInNewTab);
    copyBtn.addEventListener("click", copyLink);
    svgBtn.addEventListener("click", downloadSvg);

    function start() {
        if (!window.mermaid) { setStatus("The preview couldn't load. You can still open the code on the board.", true); return; }
        window.mermaid.initialize({ startOnLoad: false, theme: "default", securityLevel: "strict", fontFamily: "Inter, sans-serif" });
        render();
    }
    if (window.mermaid) start(); else window.addEventListener("load", start);
})();

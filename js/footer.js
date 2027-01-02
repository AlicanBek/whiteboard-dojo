// Centralized footer for Whiteboard Dojo
// Add this script to any page with: <div id="footer-container"></div>

function createFooter() {
    const container = document.getElementById('footer-container');
    if (!container) return;

    // Calculate base path using the script's own location
    // This script is always at js/footer.js relative to the project root
    let basePath = '';

    // Use the script tag that loaded this file to determine the base
    const scripts = document.getElementsByTagName('script');
    for (let script of scripts) {
        if (script.src.includes('footer.js')) {
            // Get the src attribute which is relative to the HTML file
            const src = script.getAttribute('src');
            if (src.startsWith('../../js/')) {
                basePath = '../../';
            } else if (src.startsWith('../js/')) {
                basePath = '../';
            } else if (src.startsWith('js/')) {
                basePath = '';
            }
            break;
        }
    }

    const pageLang = (document.documentElement.lang || 'en').slice(0, 2);
    const boardHash = pageLang === 'en' ? '' : '#lang=' + pageLang;

    const footerHTML = `
    <footer class="footer">
        <div class="footer-content">
            <div class="footer-about">
                <div class="footer-title">
                    <img src="${basePath}images/logo.svg" alt="Whiteboard Dojo Logo" class="footer-logo-image">
                    Whiteboard Dojo
                </div>
                <p class="footer-description">
                    Practice with purpose. Sharpen your skills with real whiteboard challenges.
                </p>
            </div>

            <div class="footer-section">
                <h3 class="footer-section-title">Quick Links</h3>
                <ul class="footer-links">
                    <li><a href="${basePath}whiteboard/${boardHash}" class="footer-link">Whiteboard</a></li>
                    <li><a href="${basePath}dojo/" class="footer-link">Dojo</a></li>
                    <li><a href="${basePath}docs/" class="footer-link">Docs</a></li>
                    <li><a href="${basePath}ai/" class="footer-link">AI diagrams</a></li>
                    <li><a href="${basePath}" class="footer-link">Home</a></li>
                    <li><a href="${basePath}pt/" class="footer-link" hreflang="pt" lang="pt">Português</a></li>
                    <li><a href="${basePath}es/" class="footer-link" hreflang="es" lang="es">Español</a></li>
                    <li><a href="${basePath}de/" class="footer-link" hreflang="de" lang="de">Deutsch</a></li>
                    <li><a href="${basePath}ja/" class="footer-link" hreflang="ja" lang="ja">日本語</a></li>
                    <li><a href="${basePath}ru/" class="footer-link" hreflang="ru" lang="ru">Русский</a></li>
                </ul>
            </div>

            <div class="footer-section">
                <h3 class="footer-section-title">Free Tools</h3>
                <ul class="footer-links">
                    <li><a href="${basePath}templates/" class="footer-link">All templates</a></li>
                    <li><a href="${basePath}docs/free-flowchart-maker" class="footer-link">Flowchart maker</a></li>
                    <li><a href="${basePath}docs/mind-map-maker" class="footer-link">Mind map maker</a></li>
                    <li><a href="${basePath}docs/org-chart-maker" class="footer-link">Org chart maker</a></li>
                    <li><a href="${basePath}docs/timeline-maker" class="footer-link">Timeline maker</a></li>
                    <li><a href="${basePath}docs/venn-diagram-maker" class="footer-link">Venn diagram maker</a></li>
                    <li><a href="${basePath}docs/free-wireframing-tool" class="footer-link">Wireframing tool</a></li>
                    <li><a href="${basePath}mermaid/" class="footer-link">Mermaid live editor</a></li>
                    <li><a href="${basePath}docs/annotate-pdf-online" class="footer-link">Write on a PDF</a></li>
                    <li><a href="${basePath}docs/online-whiteboard-for-teachers" class="footer-link">Whiteboard for teachers</a></li>
                    <li><a href="${basePath}docs/online-whiteboard-for-tutoring" class="footer-link">Whiteboard for tutoring</a></li>
                </ul>
            </div>

            <div class="footer-section">
                <h3 class="footer-section-title">Connect & Feedback</h3>
                <ul class="footer-links">
                    <li><a href="mailto:hello@whiteboarddojo.com" class="footer-link" data-track="footer_email">hello@whiteboarddojo.com</a></li>
                </ul>
            </div>
        </div>

        <div class="footer-bottom">
            <p>&copy; ${new Date().getFullYear()} Whiteboard Dojo. Built with love for the craft of building ❤️</p>
            <p class="footer-legal">
                <a href="${basePath}changelog/" class="footer-link">What's new</a> ·
                <a href="${basePath}privacy/" class="footer-link">Privacy</a> ·
                <a href="${basePath}terms/" class="footer-link">Terms</a> ·
                <a href="#" class="footer-link" onclick="window.wdCookieSettings && window.wdCookieSettings(); return false;">Cookie settings</a>
            </p>
        </div>
    </footer>
    `;

    container.innerHTML = footerHTML;
}

// Run when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createFooter);
} else {
    createFooter();
}

// Board shortcuts for content pages: a quick start box under the title of
// English docs, and a floating "open the whiteboard" button on every content page.
(function boardShortcuts() {
    const path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '/index');
    const slug = path.split('/').pop();
    const inDocs = /\/docs\//.test(path);
    const inTemplates = /\/templates\//.test(path);
    const isContent = !!document.querySelector('main.doc-container') || (inDocs && slug === 'index');
    if (!isContent || /\/(mermaid|privacy)\//.test(path)) return;

    const src = (document.querySelector('script[src*="footer.js"]') || {}).getAttribute?.('src') || '';
    const base = src.startsWith('../../') ? '../../' : src.startsWith('../') ? '../' : '';
    const lang = (document.documentElement.lang || 'en').slice(0, 2);
    // The board opens in the language of the page the visitor came from
    const board = base + 'whiteboard/' + (lang === 'en' ? '' : '#lang=' + lang);
    const openLabel = { pt: 'Abrir o quadro branco', es: 'Abrir la pizarra', de: 'Whiteboard öffnen', ja: 'ホワイトボードを開く', ru: 'Открыть доску' }[lang] || 'Open the whiteboard';
    const challenge = { href: base + 'dojo/', label: 'Get a practice challenge', track: 'challenge' };
    const extras = {
        'kanban-board': { tpl: 'kanban', label: 'Open the template', first: true },
        'customer-journey-map': { tpl: 'customer-journey', label: 'Open the template', first: true },
        'sprint-retrospective': { tpl: 'retro', label: 'Open the template', first: true },
        'product-roadmap': { tpl: 'roadmap', label: 'Open the template', first: true },
        'decision-tree': { tpl: 'feature-decision', label: 'Open the template', first: true },
        'user-flow': { tpl: 'signup-flow', label: 'Open the template', first: true },
        'sequence-diagram': { tpl: 'login-sequence', label: 'Open the template', first: true },
        'architecture-diagram': { tpl: 'architecture', label: 'Open the template', first: true },
        'product-launch-plan': { tpl: 'launch-plan', label: 'Open the template', first: true },
        'customer-support-flowchart': { tpl: 'support-flow', label: 'Open the template', first: true },
        'free-flowchart-maker': { tpl: 'signup-flow', label: 'Start from a flowchart' },
        'mind-map-maker': { tpl: 'mind-map', label: 'Start from a mind map' },
        'org-chart-maker': { tpl: 'org-chart', label: 'Start from an org chart' },
        'timeline-maker': { tpl: 'timeline', label: 'Start from a timeline' },
        'venn-diagram-maker': { tpl: 'venn-two', label: 'Start from a Venn diagram' },
        'free-wireframing-tool': { tpl: 'wireframe-landing', label: 'Start from a wireframe' },
        'free-collaborative-whiteboard': { tpl: 'brainstorm', label: 'Start from a brainstorm board' },
        'free-miro-alternatives': { tpl: 'kanban', label: 'Start from a kanban board' },
        'miro-lite-alternative': { tpl: 'kanban', label: 'Start from a kanban board' },
        'is-miro-free': { tpl: 'kanban', label: 'Start from a kanban board' },
        'online-drawing-whiteboard': { tpl: 'brainstorm', label: 'Start from a brainstorm board' },
        'online-dry-erase-board': { tpl: 'brainstorm', label: 'Start from a brainstorm board' },
        'annotate-pdf-online': { tpl: 'tutoring-lesson', label: 'Start from the tutoring board' },
        'online-whiteboard-for-tutoring': { tpl: 'tutoring-lesson', label: 'Start from the tutoring board' },
        'online-whiteboard-for-teachers': { tpl: 'class-answers', label: 'Start from the class board' },
        'running-team-practice-sessions': { tpl: 'retro', label: 'Start from a retro board' },
        'team-assessment-after-challenge': { tpl: 'retro', label: 'Start from a retro board' },
    };

    function link(href, text, cls, track) {
        const a = document.createElement('a');
        a.href = href;
        a.className = cls;
        a.textContent = text;
        a.target = '_blank';
        a.rel = 'noopener';
        a.setAttribute('data-track', track);
        return a;
    }

    // Quick start row inside the title block (English docs only; the localized pages have their own).
    const pen = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    const header = document.querySelector('.doc-header');
    if (header && (inDocs || (inTemplates && slug !== 'index')) && lang === 'en') {
        const row = document.createElement('div');
        row.className = 'doc-quickstart';
        const extra = extras[slug];
        // On a template's own page the template is the main button, elsewhere the blank board is
        const main = extra && extra.first
            ? link(board + '#template=' + extra.tpl, extra.label, 'doc-quickstart-main', 'quickstart_template_' + slug)
            : link(board, 'Open a blank board', 'doc-quickstart-main', 'quickstart_board_' + slug);
        main.insertAdjacentHTML('afterbegin', pen);
        row.appendChild(main);
        const alt = extra && extra.first
            ? link(board, 'Or a blank board \u2192', 'doc-quickstart-alt', 'quickstart_board_' + slug)
            : extra
                ? link(board + '#template=' + extra.tpl, extra.label + ' \u2192', 'doc-quickstart-alt', 'quickstart_template_' + slug)
                : link(challenge.href, challenge.label + ' \u2192', 'doc-quickstart-alt', 'quickstart_challenge_' + slug);
        row.appendChild(alt);
        const note = document.createElement('span');
        note.className = 'doc-quickstart-note';
        note.textContent = 'Free, no sign-up';
        row.appendChild(note);
        header.appendChild(row);
    }

    // Floating button, shown once the top call to action has scrolled away.
    const fab = link(board, openLabel, 'board-fab', 'fab_board_' + (lang === 'en' ? slug : lang + '_' + slug));
    fab.insertAdjacentHTML('afterbegin', pen);
    document.body.appendChild(fab);
    const ctas = () => document.querySelectorAll('.doc-quickstart, .doc-cta, .footer');
    let ticking = false;
    function update() {
        ticking = false;
        const h = window.innerHeight;
        let covered = false;
        ctas().forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.bottom > 0 && r.top < h) covered = true;
        });
        fab.classList.toggle('is-visible', window.scrollY > 320 && !covered);
    }
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
})();

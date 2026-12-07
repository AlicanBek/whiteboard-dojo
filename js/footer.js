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
                    <li><a href="${basePath}whiteboard/" class="footer-link">Whiteboard</a></li>
                    <li><a href="${basePath}dojo/" class="footer-link">Dojo</a></li>
                    <li><a href="${basePath}docs/" class="footer-link">Docs</a></li>
                    <li><a href="${basePath}ai/" class="footer-link">AI diagrams</a></li>
                    <li><a href="${basePath}" class="footer-link">Home</a></li>
                    <li><a href="${basePath}pt/" class="footer-link" hreflang="pt" lang="pt">Português</a></li>
                    <li><a href="${basePath}de/" class="footer-link" hreflang="de" lang="de">Deutsch</a></li>
                    <li><a href="${basePath}ja/" class="footer-link" hreflang="ja" lang="ja">日本語</a></li>
                </ul>
            </div>

            <div class="footer-section">
                <h3 class="footer-section-title">Free Tools</h3>
                <ul class="footer-links">
                    <li><a href="${basePath}docs/free-flowchart-maker" class="footer-link">Flowchart maker</a></li>
                    <li><a href="${basePath}docs/mind-map-maker" class="footer-link">Mind map maker</a></li>
                    <li><a href="${basePath}docs/org-chart-maker" class="footer-link">Org chart maker</a></li>
                    <li><a href="${basePath}docs/timeline-maker" class="footer-link">Timeline maker</a></li>
                    <li><a href="${basePath}docs/venn-diagram-maker" class="footer-link">Venn diagram maker</a></li>
                    <li><a href="${basePath}docs/free-wireframing-tool" class="footer-link">Wireframing tool</a></li>
                    <li><a href="${basePath}mermaid/" class="footer-link">Mermaid live editor</a></li>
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
            <p>&copy; 2026 Whiteboard Dojo. Built with love for the craft of building ❤️</p>
            <p class="footer-legal">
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

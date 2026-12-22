// Analytics and the cookie banner, shared by every page.
//
// Cloudflare Web Analytics is cookieless, so it runs for everyone on the live site.
// Google Analytics sets cookies. Visitors in Europe (EU, EEA, UK, Switzerland and the rest of
// the Europe/* time zones) and Brazil see the banner and GA only loads after Accept. Everyone else gets GA
// by default and can turn it off with "Cookie settings" in the footer.
// Neither runs on localhost, so local testing is never counted.
(function () {
    var LIVE = /(^|\.)whiteboarddojo\.com$/.test(location.hostname);
    var CONSENT_KEY = 'wd-consent';
    var GA_ID = 'G-ZWR4FHPSWG';
    var CF_TOKEN = '0bc448df1c1e4eec969e32ba484edea8';

    // Pages and the whiteboard call gtag() freely. Until Google Analytics loads, the calls
    // just wait in dataLayer and nothing leaves the browser.
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };

    function readConsent() {
        try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
    }

    function writeConsent(value) {
        try { localStorage.setItem(CONSENT_KEY, value); } catch (e) { /* storage blocked */ }
    }

    var gaLoaded = false;
    function loadGoogleAnalytics() {
        if (gaLoaded || !LIVE) return;
        gaLoaded = true;
        var script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
        document.head.appendChild(script);
        gtag('js', new Date());
        gtag('config', GA_ID);
    }

    if (LIVE) {
        var beacon = document.createElement('script');
        beacon.defer = true;
        beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
        beacon.setAttribute('data-cf-beacon', JSON.stringify({ token: CF_TOKEN }));
        document.head.appendChild(beacon);
    }

    // Rough region check from the browser's time zone. No lookup, nothing leaves the browser.
    // Unknown time zone counts as Europe, so the banner errs on the side of asking.
    function needsBanner() {
        var tz = '';
        try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* old browser */ }
        if (!tz) return true;
        return /^Europe\//.test(tz) ||
            /^Atlantic\/(Azores|Madeira|Canary|Reykjavik|Faroe|Faeroe)$/.test(tz) ||
            tz === 'Arctic/Longyearbyen' ||
            // Brazil (LGPD)
            /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Maceio|Araguaina|Santarem|Manaus|Boa_Vista|Porto_Velho|Rio_Branco|Eirunepe|Cuiaba|Campo_Grande|Noronha)$/.test(tz) ||
            /^Brazil\//.test(tz);
    }
    var ASK = needsBanner();

    var stored = readConsent();
    if (stored === 'granted' || (!stored && !ASK)) loadGoogleAnalytics();

    // Any element with data-track="name" reports a cta_click event when clicked.
    document.addEventListener('click', function (e) {
        var el = e.target.closest && e.target.closest('[data-track]');
        if (el) gtag('event', 'cta_click', { cta: el.getAttribute('data-track'), page_path: location.pathname });
    });

    // Works from any depth: /, /docs/x, /whiteboard/ ...
    function sitePath(path) {
        var src = document.currentScript && document.currentScript.getAttribute('src');
        var base = src ? src.replace(/js\/consent\.js.*$/, '') : '/';
        return base + path;
    }
    var privacyHref = sitePath('privacy/');

    var STYLE = '' +
        '.wd-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:560px;margin:0 auto;' +
        'display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:14px 16px;border-radius:12px;' +
        'background:#18181b;color:#f4f4f5;border:1px solid #3f3f46;box-shadow:0 8px 30px rgba(0,0,0,.35);' +
        'font:14px/1.5 Inter,system-ui,-apple-system,sans-serif}' +
        '.wd-consent p{margin:0;flex:1 1 260px}' +
        '.wd-consent a{color:#f4f4f5;text-decoration:underline;text-underline-offset:2px}' +
        '.wd-consent-buttons{display:flex;gap:8px}' +
        '.wd-consent button{height:34px;padding:0 14px;border-radius:8px;border:1px solid #52525b;background:transparent;' +
        'color:#f4f4f5;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}' +
        '.wd-consent button:hover{background:#27272a}' +
        '.wd-consent .wd-consent-accept{background:#f4f4f5;color:#18181b;border-color:#f4f4f5}' +
        '.wd-consent .wd-consent-accept:hover{background:#e4e4e7}' +
        '.wd-consent.on-board{bottom:72px}';

    var bannerEl = null;
    function showBanner() {
        if (bannerEl) return;
        if (!document.getElementById('wd-consent-style')) {
            var style = document.createElement('style');
            style.id = 'wd-consent-style';
            style.textContent = STYLE;
            document.head.appendChild(style);
        }
        bannerEl = document.createElement('div');
        bannerEl.className = 'wd-consent' + (/\/whiteboard\//.test(location.pathname) ? ' on-board' : '');
        bannerEl.setAttribute('role', 'region');
        bannerEl.setAttribute('aria-label', 'Cookie choice');
        bannerEl.innerHTML =
            '<p>We use Google Analytics cookies to see which parts of the site people use. ' +
            'Your boards are never tracked. <a href="' + privacyHref + '">Privacy</a></p>' +
            '<div class="wd-consent-buttons">' +
            '<button type="button" class="wd-consent-decline">Decline</button>' +
            '<button type="button" class="wd-consent-accept">Accept</button>' +
            '</div>';
        bannerEl.querySelector('.wd-consent-accept').addEventListener('click', function () { choose('granted'); });
        bannerEl.querySelector('.wd-consent-decline').addEventListener('click', function () { choose('denied'); });
        document.body.appendChild(bannerEl);
    }

    function choose(value) {
        writeConsent(value);
        if (bannerEl) bannerEl.remove();
        bannerEl = null;
        if (value === 'granted') {
            loadGoogleAnalytics();
        } else if (gaLoaded) {
            // Already loaded on this page: stop it and clear its cookies, then start fresh.
            window['ga-disable-' + GA_ID] = true;
            document.cookie.split(';').forEach(function (c) {
                var name = c.split('=')[0].trim();
                if (/^_ga/.test(name)) {
                    document.cookie = name + '=; Max-Age=0; path=/; domain=.whiteboarddojo.com';
                    document.cookie = name + '=; Max-Age=0; path=/';
                }
            });
        }
    }

    // Lets the footer's "Cookie settings" link reopen the banner.
    window.wdCookieSettings = showBanner;

    function init() {
        if (!readConsent() && ASK) showBanner();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();

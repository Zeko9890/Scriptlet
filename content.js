// Guard: prevent duplicate listener registration on multiple injections
if (window.__microActionsLoaded) {
    // Already initialized — do nothing
} else {
    window.__microActionsLoaded = true;

    // ── FUNCTION 1: Extract Links ─────────────────────────────────────────────
    const extractLinks = () => {
        const anchors = Array.from(document.querySelectorAll('a[href]'));
        const hrefs = anchors
            .map(a => a.href)
            .filter(href => href.startsWith('http://') || href.startsWith('https://'));

        const urls = [...new Set(hrefs)];

        console.log(`[Scriptlet - Debug] Extracted ${urls.length} unique links.`);
        return { success: true, data: urls, count: urls.length };
    };

    // ── FUNCTION 2: Toggle Dark Mode ──────────────────────────────────────────
    const enableDarkMode = () => {
        const existing = document.getElementById('__ma_dark');

        if (existing) {
            existing.remove();
            console.log('[Scriptlet - Debug] Dark mode disabled (style tag removed).');
            return { success: true, message: 'Dark mode disabled' };
        }

        const style = document.createElement('style');
        style.id = '__ma_dark';
        style.textContent = `
html { 
    filter: invert(1) hue-rotate(180deg) !important; 
}
img, video, iframe, canvas, svg, picture { 
    filter: invert(1) hue-rotate(180deg) !important; 
}
        `.trim();

        document.head.appendChild(style);
        console.log('[Scriptlet - Debug] Dark mode enabled (global filter applied).');
        return { success: true, message: 'Dark mode enabled' };
    };

    // ── FUNCTION 3: Remove Popups ─────────────────────────────────────────────
    const removePopups = () => {
        const SAFE_TAGS = new Set([
            'HTML', 'BODY', 'HEADER', 'NAV', 'MAIN',
            'FOOTER', 'SCRIPT', 'STYLE', 'LINK', 'META',
        ]);

        const targets = Array.from(document.querySelectorAll(
            '[role="dialog"], [aria-modal="true"], ' +
            '[class*="overlay"], [class*="backdrop"], [class*="modal-backdrop"], [id*="overlay"]'
        )).filter(el => {
            const tag = el.tagName.toUpperCase();
            // Do not remove essential structural elements
            if (SAFE_TAGS.has(tag)) return false;
            
            // Check if it looks like a search bar or form
            if (tag === 'INPUT' || tag === 'FORM') return false;
            
            return true;
        });

        targets.forEach(el => {
            const className = typeof el.className === 'string' ? el.className : '';
            console.log(`[Scriptlet - Debug] Removed popup element: <${el.tagName.toLowerCase()} class="${className}" id="${el.id}">`);
            el.remove();
        });

        // Attempt to clean up hidden overflow on body often left by modals
        if (document.body.style.overflow === 'hidden') {
            console.log(`[Scriptlet - Debug] Restored document frame scrolling; changed body overflow from 'hidden' to 'auto'.`);
            document.body.style.overflow = 'auto';
        }

        console.log(`[Scriptlet - Debug] Remove Popups action completed. Total removed: ${targets.length}`);
        return { success: true, message: `Removed ${targets.length} popup elements` };
    };

    // ── FUNCTION 4: Remove Ads ────────────────────────────────────────────────
    const removeAds = () => {
        const SAFE_TAGS = new Set([
            'HTML', 'BODY', 'HEADER', 'NAV', 'MAIN',
            'FOOTER', 'SCRIPT', 'STYLE', 'LINK', 'META',
        ]);

        let count = 0;
        
        // Scope down strictly via query selector to elements matching common ad patterns.
        // Prevents querying the entire DOM structure globally.
        const adCandidates = document.querySelectorAll(
            '[class*="ad"], [class*="ads"], [class*="banner"], [class*="sponsor"], ' +
            '[id*="ad"], [id*="ads"], [id*="banner"], [id*="sponsor"]'
        );
        
        for (const el of Array.from(adCandidates)) {
            const tag = el.tagName.toUpperCase();
            if (SAFE_TAGS.has(tag)) continue;
            
            const id = (el.id || '').toLowerCase();
            const className = (typeof el.className === 'string' ? el.className : '').toLowerCase();
            
            // Use regex to match exact words or delimited strings (strictly avoiding subsets like "download" inside "ad")
            const adRegex = /(^|\b|_|-)(ad|ads|banner|sponsor)(\b|_|-|$)/;
            
            if (adRegex.test(id) || adRegex.test(className)) {
                // Safe checks have cleared. Log it out cleanly.
                console.log(`[Scriptlet - Debug] Removed ad element: <${tag.toLowerCase()} class="${className}" id="${id}">`);
                el.remove();
                count++;
            }
        }

        console.log(`[Scriptlet - Debug] Remove Ads action completed. Total removed: ${count}`);
        return { success: true, message: `Removed ${count} ad elements` };
    };

    // ── MESSAGE ROUTER ────────────────────────────────────────────────────────
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
        const actions = {
            extractLinks:  extractLinks,
            darkMode:      enableDarkMode,
            removePopups:  removePopups,
            removeAds:     removeAds,
        };

        const handler = actions[msg.action];

        if (!handler) {
            console.error(`[Scriptlet - Error] Unknown action dispatched: ${msg.action}`);
            sendResponse({ success: false, error: `Unknown action: ${msg.action}` });
            return true;
        }

        try {
            console.log(`[Scriptlet - Debug] Executing handler for action: ${msg.action}`);
            const result = handler();
            sendResponse(result);
        } catch (err) {
            console.error(`[Scriptlet - Error] Handler error for action ${msg.action}: ${err.message}`);
            sendResponse({ success: false, error: err.message });
        }

        return true; // Keep message channel open
    });
    
    console.log('[Scriptlet - Debug] Content scripts loaded and listener attached.');
}

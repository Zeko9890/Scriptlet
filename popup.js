document.addEventListener('DOMContentLoaded', () => {
    const actionButtons  = document.querySelectorAll('.action-btn');
    const actionsGrid    = document.getElementById('actions-grid');
    const resultsContainer = document.getElementById('results-container');
    const resultsList    = document.getElementById('results-list');
    const resultsCount   = document.getElementById('results-count');
    const copyAllBtn     = document.getElementById('copy-all-btn');
    const statusBar      = document.getElementById('status-bar');

    // ── Status helper ────────────────────────────────────────────────────────
    function setStatus(message, type) {
        statusBar.textContent = message;
        statusBar.classList.remove('error', 'success');
        if (type) statusBar.classList.add(type);
    }

    // ── Render list results ──────────────────────────────────────────────────
    function renderList(items, label) {
        resultsList.textContent = ''; // clear safely

        resultsCount.textContent = `${items.length} ${label} found`;

        for (const item of items) {
            const div = document.createElement('div');
            div.className = 'result-item';
            
            const textSpan = document.createElement('span');
            textSpan.className = 'result-text';
            textSpan.textContent = item;
            
            const btn = document.createElement('button');
            btn.className = 'copy-item-btn';
            btn.textContent = 'Copy';
            btn.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(item);
                    btn.textContent = 'Done!';
                    setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
                } catch (err) {
                    setStatus('Fail: ' + err.message, 'error');
                }
            });
            
            div.appendChild(textSpan);
            div.appendChild(btn);
            resultsList.appendChild(div);
        }

        resultsContainer.style.display = '';
    }

    // ── Copy-all button ──────────────────────────────────────────────────────
    copyAllBtn.addEventListener('click', async () => {
        const items = resultsList.querySelectorAll('.result-text');
        const text  = Array.from(items).map(el => el.textContent).join('\n');

        try {
            await navigator.clipboard.writeText(text);
            copyAllBtn.textContent = 'Copied!';
            setTimeout(() => { copyAllBtn.textContent = 'Copy all'; }, 1500);
        } catch (err) {
            setStatus('Failed to copy: ' + err.message, 'error');
        }
    });

    // ── Delegated click handler on actions grid ───────────────────────────────
    actionsGrid.addEventListener('click', async (e) => {
        const btn = e.target.closest('.action-btn');
        if (!btn) return;

        const actionName = btn.dataset.action;

        // Determine friendly label for list-type actions
        const listLabels = {
            extractLinks:  'links',
        };
        const label = listLabels[actionName] ?? null;

        // Disable button while working
        btn.disabled = true;
        btn.classList.add('loading');
        setStatus('Running…');

        try {
            // ── Get active tab ─────────────────────────────────────────────
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            const blockedPrefixes = ['chrome://', 'edge://', 'about:'];
            if (blockedPrefixes.some(prefix => tab.url.startsWith(prefix))) {
                setStatus('Cannot run on browser system pages', 'error');
                return;
            }

            // ── Inject content script ──────────────────────────────────────
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['content.js'],
            });

            // ── Send message and await response ────────────────────────────
            const response = await chrome.tabs.sendMessage(tab.id, { action: actionName });

            if (!response) {
                setStatus('No response from page', 'error');
                return;
            }

            if (!response.success) {
                setStatus(response.error ?? 'Unknown error', 'error');
                return;
            }

            // List-type action
            if (Array.isArray(response.data)) {
                if (response.data.length > 0) {
                    renderList(response.data, label ?? 'results');
                    setStatus('Done', 'success');
                } else {
                    resultsContainer.style.display = 'none';
                    setStatus(`No ${label ?? 'results'} found on this page`);
                }
                return;
            }

            // Toggle-type action
            if (response.message) {
                setStatus(response.message, 'success');
            }

        } catch (err) {
            setStatus(err.message, 'error');
        } finally {
            btn.disabled = false;
            btn.classList.remove('loading');
        }
    });
});

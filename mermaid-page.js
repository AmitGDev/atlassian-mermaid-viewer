/**
 * mermaid-page.js
 *
 * Runs in the PAGE context (not the browser's isolated content-script world).
 * Injected by mermaid-viewer.js via a <script type="module" src="<extension-url>...">
 * tag (chrome-extension:// on Chrome/Edge, moz-extension:// on Firefox),
 * which Confluence's CSP explicitly allows on all supported browsers.
 *
 * Loaded as an ES module so it can import the chunked Mermaid build directly;
 * the single-file bundle exceeded the AMO upload size limit. Importing (rather
 * than exposing window.mermaid) keeps Mermaid out of the host page's globals.
 *
 * Responsibilities:
 *  - Scan the page for Confluence code blocks containing Mermaid syntax
 *  - Replace each block with a rendered chart + hover icon toolbar
 *  - Watch for dynamically loaded content (Confluence is a React SPA) via MutationObserver
 */
import mermaid from './vendors/mermaid-max.esm.min.mjs';

(function () {
    'use strict';

    // ─── Styles ───────────────────────────────────────────────────────────────

    /**
     * Inject a <style> tag into the page.
     * CSP note: Confluence blocks inline <script> but NOT <style> tags.
     */
    const style = document.createElement('style');
    style.textContent = `
        /* Replaces the original code block and hosts the chart.
        Functional:
        - width: 100% + max-width: none: stretch to fill the Confluence content column;
            Confluence caps content elements with its own max-width which would otherwise
            clip wide diagrams.
        - box-sizing: border-box: prevents the 16px padding from adding to the declared
            width and causing horizontal overflow.
        - position: relative: anchors the absolutely-positioned toolbar.
        - line-height: normal: Confluence's inherited line-height leaks into the container
            and affects Mermaid's node size pre-calculations.
        Aesthetic:
        - border, border-radius: card-style frame around the diagram.
        - padding: breathing room between the diagram and the card edge.
        - margin-bottom: separation from the next content block. */
        .mermaid-content {
            width: 100% !important;
            max-width: none !important;
            box-sizing: border-box !important;
            position: relative;
            line-height: normal !important;
            border: 1px solid var(--ds-border, #dfe1e6);
            border-radius: 4px;
            padding: 16px;
            margin-bottom: 8px;
        }

        /* SVG sizing and alignment.
        - max-width: 100% + height: auto: cap diagrams wider than the container
            while preserving aspect ratio. Without this, wide diagrams overflow
            horizontally.
        - display: block: SVG is inline by default, which leaves a phantom gap
            at the bottom of the container (inline elements sit on the text baseline,
            reserving descender space below). Block eliminates that gap.
        - margin: 0 auto: centers small diagrams that are narrower than the
            container. Without it they sit left-aligned. */
        .mermaid-content > svg {
            max-width: 100% !important;
            height: auto !important;
            display: block !important;
            margin: 0 auto;
        }

        /* HTML labels are left to Mermaid's own styling. Only guard against the
        host page's text metrics making a label larger than its box: overflow
        is preferable to clipped text. */
        .mermaid-content svg foreignObject {
            overflow: visible;
        }

        /* ── Hover toolbar ────────────────────────────────────────── */

        .mermaid-toolbar {
            position: absolute;
            top: 8px;
            right: 8px;
            display: flex;
            gap: 4px;
            opacity: 0;
            transition: opacity 0.2s ease;
            z-index: 10;
        }
        .mermaid-content:hover .mermaid-toolbar {
            opacity: 0.5;
        }

        .mermaid-toolbar button {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 24px;
            height: 24px;
            padding: 0;
            background: transparent;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            color: #42526e;
            transition: background 0.15s ease;
        }
        .mermaid-toolbar button:hover {
            background: rgba(9, 30, 66, 0.1);
        }

        @media (prefers-color-scheme: dark) {
            .mermaid-toolbar button {
                color: #b8c7e0;
            }
            .mermaid-toolbar button:hover {
                background: rgba(255, 255, 255, 0.1);
            }
        }

        /* Toolbar icon SVGs must not inherit the diagram SVG rules above */
        .mermaid-toolbar button svg {
            width: 16px !important;
            height: 16px !important;
            max-width: none !important;
            display: block !important;
            flex-shrink: 0;
        }
    `;
    document.head.appendChild(style);

    // ─── Mermaid init ─────────────────────────────────────────────────────────

    /**
     * Initialise Mermaid with the resolved team-wide config.
     *
     * The config is written to dataset.mermaidConfig by mermaid-viewer.js before
     * this script is injected, so the read is always synchronous and the value is
     * always present.  mermaid-viewer.js is the authoritative source for default
     * values and field validation.
     */
    const config = JSON.parse(document.documentElement.dataset.mermaidConfig);

    // Hand-drawn shapes get a handwriting font to match, unless an admin set
    // fontFamily. System fonts only: nothing to bundle and no CSP font-src to
    // satisfy. Comic Sans leads because Mermaid Live uses it too. "cursive" is the
    // last resort and may resolve to a plain sans-serif on Linux.
    const HAND_DRAWN_FONT_STACK = [
        '"Comic Sans MS"', '"Comic Sans"', '"Chalkboard SE"',  // Windows, macOS
        '"Comic Neue"', '"Comic Relief"', 'Purisa',            // Linux (if installed)
        'cursive',                                             // Generic fallback
    ].join(', ');

    if (config.handDrawn === true && !config.fontFamily) {
        config.fontFamily = HAND_DRAWN_FONT_STACK;
    }

    mermaid.initialize(config);

    // ─── Diagram detection ────────────────────────────────────────────────────

    // Diagram keywords, matched as whole leading words (see MERMAID_START). Beta types are
    // listed by their base word so "-beta" and "-elk" variants match without separate
    // entries, and the entry keeps working when a type graduates from beta. This is why
    // "railroad" alone covers railroad-beta, railroad-ebnf-beta, railroad-abnf-beta and
    // railroad-peg-beta.
    const MERMAID_KEYWORDS = [
        'graph', 'flowchart', 'sequenceDiagram', 'classDiagram', 'stateDiagram',
        'erDiagram', 'journey', 'gantt', 'pie', 'quadrantChart', 'requirementDiagram',
        'gitGraph', 'C4Context', 'C4Container', 'C4Component', 'C4Dynamic',
        'C4Deployment', 'mindmap', 'timeline', 'sankey', 'xychart', 'block',
        'packet', 'kanban', 'architecture', 'radar', 'treemap', 'treeView',
        'wardley', 'cynefin', 'usecase', 'venn', 'swimlane', 'ishikawa',
        'eventmodeling', 'railroad', 'agentflow', 'info',
        'c4', 'json', 'yaml', 'zenuml',
    ];

    // A word boundary rather than a trailing space, so a keyword alone on its line
    // ("pie") is detected while prose that merely starts with a keyword prefix
    // ("graphite ...", "pieces of ...") is not mistaken for a diagram.
    const MERMAID_START = new RegExp(`^(?:${MERMAID_KEYWORDS.join('|')})\\b`);

    // Mermaid allows frontmatter, %%{init}%% directives and %% comments before the
    // diagram keyword; without skipping them, styled diagrams would never be detected.
    const MERMAID_PREAMBLE = /^(?:\s*---\r?\n[\s\S]*?\r?\n---|\s*%%\{[\s\S]*?\}%%|\s*%%.*)*\s*/;

    // Only unlabelled or mermaid blocks may hold diagrams, so that real code is
    // never replaced. Atlassian emits "text" when the author chooses no language.
    const UNSPECIFIED_OR_MERMAID_LANGUAGE = /^language-(?:none|text|mermaid)?$/;

    // Atlassian products wrap source in <code class="language-...">, whereas the
    // Community forum (Vanilla) puts it directly in <pre class="codeBlock">.
    const CODE_BLOCKS = 'code[class^="language-"], pre.codeBlock:not(:has(> code))';

    /**
     * Returns true if the given text looks like a Mermaid diagram.
     * Matches against known diagram-type keywords that must appear at the start,
     * after any frontmatter, directives or comments have been skipped.
     * @param {string} text - Trimmed text content of a code block.
     */
    function isMermaid(text) {
        return MERMAID_START.test(text.replace(MERMAID_PREAMBLE, ''));
    }

    /**
     * Returns the block's source with its line breaks. The forum's highlighter
     * turns each line into its own element, so textContent alone would join them.
     * @param {HTMLElement} block
     */
    function sourceOf(block) {
        const lines = [...block.querySelectorAll(':scope > .codeLine')];
        const source = lines.length
            ? lines.map(line => line.textContent.replace(/\n$/, '')).join('\n')
            : block.textContent;
        return source.trim();
    }

    // ─── Icon SVGs ────────────────────────────────────────────────────────────

    // Mermaid Live: inline SVG with brand pink - no asset load required
    const SVG_MERMAID = document.documentElement.dataset.mermaidIconSvg;

    // Copy icon: two overlapping rectangles - currentColor adapts to light/dark
    const SVG_COPY = `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" stroke-width="2"/>
        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>`;

    // Checkmark: shown briefly after a successful copy - green is intentional feedback
    const SVG_CHECK = `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M5 12l5 5L20 7" stroke="#4caf50" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;

    // ─── Actions ──────────────────────────────────────────────────────────────

    /**
     * Opens the given Mermaid diagram source in Mermaid Live editor in a new tab.
     * The code is encoded into the URL hash in the editor's own pako: format, so
     * Mermaid Live loads it directly.
     * Each call opens a fresh tab - intentional, so previous edits are never overwritten.
     * @param {string} code - Raw Mermaid diagram source.
     */
    async function openInMermaidLive(code) {
        // Open the tab synchronously, inside the click's user activation. Doing it
        // after the async compression below risks the popup blocker.
        const tab = window.open('about:blank', '_blank');

        // Mermaid Live must render with the same config as Confluence, otherwise
        // htmlLabels, hand-drawn and theme differ and the diagram looks different there.
        // startOnLoad is an extension-internal switch (we call render() ourselves)
        // with no meaning in the editor, so it is left out.
        const liveConfig = Object.fromEntries(
            Object.entries(config).filter(([key]) => key !== 'startOnLoad')
        );

        // Mermaid Live stores its config as a JSON string inside the state.
        const state = JSON.stringify({
            code,
            mermaid: JSON.stringify(liveConfig, null, 2),
            autoSync: true,
            updateDiagram: true,
        });

        // 'deflate' in CompressionStream is zlib-wrapped, which is what the
        // editor's pako.inflate expects. This avoids bundling pako.
        const compressed = new Blob([new TextEncoder().encode(state)])
            .stream()
            .pipeThrough(new CompressionStream('deflate'));
        const bytes = new Uint8Array(await new Response(compressed).arrayBuffer());

        // The editor reads the hash as URL-safe, unpadded base64.
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        const encoded = btoa(binary)
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');

        const url = `https://mermaid.live/edit#pako:${encoded}`;
        if (tab) {
            // Without this, the external page could navigate the Atlassian tab.
            tab.opener = null;
            tab.location.href = url;
        } else {
            // Popup was blocked; fall back to a normal open.
            window.open(url, '_blank', 'noopener');
        }
    }

    // ─── Toolbar ──────────────────────────────────────────────────────────────

    /**
     * Builds the hover toolbar with two icon buttons:
     *  - Left: Open in Mermaid Live (primary action)
     *  - Right: Copy code to clipboard, with a brief checkmark confirmation
     * The toolbar is appended to the container and revealed via CSS on hover.
     * @param {string} codeText - Raw Mermaid diagram source to act on.
     * @returns {HTMLElement} The toolbar div, ready to be appended.
     */
    function createToolbar(codeText) {
        const toolbar = document.createElement('div');
        toolbar.className = 'mermaid-toolbar';

        // Left: Open in Mermaid Live
        const liveBtn = document.createElement('button');
        liveBtn.title = 'Open in Mermaid Live';
        insertSvg(SVG_MERMAID, liveBtn);
        liveBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openInMermaidLive(codeText);
        });

        // Right: Copy code
        const copyBtn = document.createElement('button');
        copyBtn.title = 'Copy code';
        insertSvg(SVG_COPY, copyBtn);
        copyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(codeText).then(() => {
                insertSvg(SVG_CHECK, copyBtn);
                setTimeout(() => insertSvg(SVG_COPY, copyBtn), 1500);
            });
        });

        toolbar.appendChild(liveBtn);
        toolbar.appendChild(copyBtn);
        return toolbar;
    }

    // ─── Render cache ─────────────────────────────────────────────────────────

    /**
     * Caches render results ({ svg, bindFunctions }) keyed by diagram source.
     * bindFunctions is cached with the string because Mermaid 13 output is not
     * final until it runs on the mounted element (see createPanel).
     * Prevents redundant Mermaid parse/render cycles for identical diagrams,
     * which is common during Confluence SPA navigation (same diagrams reload).
     *
     * Eviction: oldest-first when the cache reaches RENDER_CACHE_MAX entries.
     * Map preserves insertion order, so keys().next() always yields the oldest key.
     */
    const RENDER_CACHE_MAX = 100;
    const renderCache = new Map();

    // ─── SVG insertion ────────────────────────────────────────────────────────

    /**
     * Parses an SVG string safely via DOMParser and inserts it into the container.
     *
     * Why DOMParser instead of innerHTML:
     *  - Parses as XML (image/svg+xml), avoiding HTML parser ambiguities.
     *  - Produces a deterministic DOM structure with no phantom text nodes.
     *  - DOMParser signals malformed input via a <parsererror> root - detectable
     *    and catchable, unlike innerHTML which silently mangles bad markup.
     *
     * document.adoptNode() transfers the SVG element from the DOMParser's
     * detached document into the page document before insertion, making
     * ownership explicit and avoiding cross-document reference edge cases.
     *
     * SVG sizing correction:
     * Mermaid sizes a diagram with an inline max-width (its natural size) and a
     * fluid width. The .mermaid-content > svg CSS forces max-width:100%
     * !important, which overrides that inline value, so without intervention
     * small diagrams stretch to fill the container. Promoting the inline
     * max-width to a width attribute keeps small diagrams at their natural size
     * while the CSS max-width still caps genuinely wide ones. The inline value
     * is left in place: the !important CSS rule overrides it anyway.
     *
     * @param {string}      svgString - Raw SVG markup from mermaid.render().
     * @param {HTMLElement} container - The .mermaid-content div to insert into.
     * @throws {Error} If DOMParser signals a parse error.
     */
    function insertSvg(svgString, container) {
        const parser = new DOMParser();
        const doc    = parser.parseFromString(svgString, 'image/svg+xml');
        const svgEl  = doc.documentElement;

        // DOMParser surfaces XML parse errors as a <parsererror> root element
        // rather than throwing - detect and re-throw so createPanel can catch it.
        if (svgEl.tagName === 'parsererror') {
            throw new Error('Mermaid returned malformed SVG: ' + svgEl.textContent);
        }

        document.adoptNode(svgEl);

        // SVG sizing correction (see JSDoc above)
        const naturalMaxWidth = svgEl.style.maxWidth;
        if (naturalMaxWidth) {
            svgEl.setAttribute('width', naturalMaxWidth);
        }

        // replaceChildren: atomic, produces no phantom text nodes, no need
        // for post-insertion cleanup.
        container.replaceChildren(svgEl);
    }

    // ─── Panel creation ───────────────────────────────────────────────────────

    /**
     * Renders the Mermaid diagram into the given container and attaches the toolbar.
     * Shows a "Rendering…" placeholder while mermaid.render() is in flight.
     *
     * Cache hit:  result retrieved from renderCache, parsed via DOMParser, inserted.
     * Cache miss: mermaid.render() called, result stored in renderCache, then inserted.
     *
     * On failure, displays the error message in place of the diagram.
     * Toolbar injection is idempotent - any existing toolbar is removed before
     * the new one is appended, preventing duplicates on re-renders.
     *
     * @param {string}      codeText  - Raw Mermaid diagram source.
     * @param {HTMLElement} container - The .mermaid-content div that hosts the output.
     */
    async function createPanel(codeText, container) {
        container.innerHTML = '<em style="color:#888; font-size:12px;">Rendering…</em>';

        // Hoisted so the catch block can clean up Mermaid's temporary element.
        // Random suffix after the leading "0.", which carries no randomness.
        const ID_PREFIX_LENGTH = 2;
        const ID_SUFFIX_LENGTH = 7;
        const id = 'mermaid-' + Math.random().toString(36)
            .slice(ID_PREFIX_LENGTH, ID_PREFIX_LENGTH + ID_SUFFIX_LENGTH);

        try {
            let rendered;

            if (renderCache.has(codeText)) {
                rendered = renderCache.get(codeText);
            } else {
                const { svg, bindFunctions } = await mermaid.render(id, codeText);
                rendered = { svg, bindFunctions };

                if (renderCache.size >= RENDER_CACHE_MAX) {
                    renderCache.delete(renderCache.keys().next().value);
                }
                renderCache.set(codeText, rendered);
            }

            insertSvg(rendered.svg, container);

            // Mermaid 13 keeps render() output inert: with htmlLabels on, each label
            // is a sized placeholder (g.mermaid-html-label holding the HTML as text)
            // and click handlers are not attached. The html-labels and interactions
            // plugins finish the job only when bindFunctions runs on the mounted
            // element, where they sanitise the label and swap in a <foreignObject>.
            // Skipping this call leaves every label blank.
            rendered.bindFunctions?.(container);

        } catch (e) {
            // textContent, not innerHTML: e.message embeds diagram source written by
            // whoever edited the page, so it must never be parsed as markup.
            const pre = document.createElement('pre');
            pre.style.cssText = 'color:red; margin:0;';
            pre.textContent = e.message;
            container.replaceChildren(pre);

            // On a parse failure mermaid.render leaves its own error diagram (the bomb)
            // in a temp element on <body>. Our inline message replaces it, so drop it
            // to stop one leaked error per broken diagram.
            document.getElementById('d' + id)?.remove();
            document.getElementById(id)?.remove();
        }

        container.querySelector('.mermaid-toolbar')?.remove();
        container.appendChild(createToolbar(codeText));
    }

    // ─── DOM scanning ─────────────────────────────────────────────────────────

    /**
     * Replaces a confirmed Mermaid code block with a rendered panel.
     *
     * Wraps the panel in a .mermaid-content container marked with
     * `data-mermaid-processed` to guard against double-processing.
     * Replaces the full Confluence .code-block wrapper so its gray background
     * and padding don't bleed through beneath the rendered panel.
     * @param {HTMLElement} block    - The <code> element containing the diagram source.
     * @param {string}      codeText - Trimmed textContent of the block.
     */
    function renderBlock(block, codeText) {
        const container = document.createElement('div');
        container.setAttribute('data-mermaid-processed', 'true');
        container.className = 'mermaid-content';

        const codeBlock = block.closest('.code-block') || block.closest('pre') || block;
        codeBlock.replaceWith(container);
        createPanel(codeText, container);
    }

    /**
     * Replaces the block if its text is a diagram.
     *
     * The forum gives no trustworthy language, and other languages can start with a
     * Mermaid keyword (Graphviz "graph G {"). There, only source that Mermaid can
     * parse completely is replaced, so a broken diagram stays visible as code.
     * @param {HTMLElement} block
     * @param {string}      text - Source of the block.
     */
    async function renderIfMermaid(block, text) {
        if (!isMermaid(text)) return;
        if (block.matches('pre')) {
            if (!await mermaid.parse(text, { suppressErrors: true })) return;
            // Another scan may have replaced the block while this one was parsing.
            if (!block.isConnected) return;
        }
        renderBlock(block, text);
    }

    // ─── Shared pending observer (Stage 2) ───────────────────────────────────

    /**
     * Tracks <code> blocks that were empty when first encountered.
     * The shared pendingWatcher checks this Set on every mutation within the
     * document body and renders any block whose content has since arrived.
     *
     * One observer serves all pending blocks regardless of page size,
     * keeping the total observer count fixed at two for the lifetime of the page.
     */
    const pendingBlocks = new Set();

    const pendingWatcher = new MutationObserver(() => {
        for (const block of pendingBlocks) {
            const text = sourceOf(block);
            if (!text) continue;

            pendingBlocks.delete(block);
            block.removeAttribute('data-mermaid-pending');

            renderIfMermaid(block, text);
        }
    });

    pendingWatcher.observe(document.body, {
        childList:     true,  // <span> children being appended by React
        characterData: true,  // text node content being written directly
        subtree:       true,  // catch text nodes at any nesting depth
    });

    /**
     * Processes a single candidate <code> block.
     *
     * Two-stage strategy to handle Confluence's React rendering pipeline,
     * which inserts <code> elements before populating their text content:
     *
     *  Stage 1 - Content present: render immediately.
     *  Stage 2 - Empty block: register in pendingBlocks for the shared
     *            pendingWatcher to pick up the moment content arrives.
     *
     * Guards:
     *  - `data-mermaid-processed` (on the replacement container): block has already
     *    been rendered; skip via closest() check.
     *  - `data-mermaid-pending`   (on the <code> element itself): block is already
     *    registered in pendingBlocks; skip to prevent duplicate entries.
     * @param {HTMLElement} block - A <code class="language-..."> element.
     */
    function processCandidate(block) {
        // Already rendered or already queued
        if (block.closest('[data-mermaid-processed]')) return;
        if (block.hasAttribute('data-mermaid-pending'))   return;
        // Checked before queueing, so this also covers blocks filled later
        // Not applied to the forum's <pre>: its language class is the highlighter's
        // guess (Mermaid gets tagged "sql"), so only the keyword can be trusted.
        if (block.matches('code') && !UNSPECIFIED_OR_MERMAID_LANGUAGE.test(block.className))  return;
        // Replacing a block inside the forum's post editor would damage the draft.
        if (block.matches('pre') && block.isContentEditable)  return;

        const text = sourceOf(block);

        if (text) {
            // Stage 1: content is present - validate and render immediately
            renderIfMermaid(block, text);
        } else {
            // Stage 2: block is empty - Confluence hasn't populated it yet.
            // Register with the shared pendingWatcher rather than creating a
            // new observer per block.
            block.setAttribute('data-mermaid-pending', 'true');
            pendingBlocks.add(block);
        }
    }

    /**
     * Collects <code class="language-..."> elements from a list of added DOM nodes.
     * Each node may itself be a candidate or may contain candidates as descendants.
     * @param {NodeList|Array} addedNodes
     * @returns {HTMLElement[]}
     */
    function extractCandidates(addedNodes) {
        const candidates = [];
        for (const node of addedNodes) {
            if (node.nodeType !== Node.ELEMENT_NODE) continue;
            if (node.matches(CODE_BLOCKS)) candidates.push(node);
            node.querySelectorAll(CODE_BLOCKS).forEach(el => candidates.push(el));
        }
        return candidates;
    }

    // ─── Full-page rescan ─────────────────────────────────────────────────────

    /**
     * Scans the entire document for unprocessed Mermaid code blocks.
     *
     * WHY THIS IS NEEDED alongside the MutationObserver:
     *
     * The MutationObserver only fires for nodes that are ADDED to the DOM
     * (childList mutations). On Confluence edit→save, React may RECONCILE
     * existing DOM nodes rather than replacing them - reusing the same <code>
     * element instances and updating their content in-place. No nodes are
     * added, so no addedNodes mutation fires, and the observer never sees the
     * blocks. A full rescan catches these reconciled-but-unprocessed nodes.
     *
     * Called exclusively on SPA navigation events, not on every DOM mutation,
     * keeping the cost proportional to navigation frequency rather than
     * mutation volume. pendingBlocks is cleared first to evict entries from
     * the previous page whose source nodes may be detached or reused.
     */
    function rescanPage() {
        pendingBlocks.clear();
        document.querySelectorAll(CODE_BLOCKS).forEach(processCandidate);
    }

    // ─── Bootstrap ────────────────────────────────────────────────────────────

    // Process any blocks already present in the DOM before the observer attaches.
    document.querySelectorAll(CODE_BLOCKS).forEach(processCandidate);

    // ─── MutationObserver (SPA navigation) ───────────────────────────────────

    /**
     * Catches code blocks that arrive as genuinely new DOM nodes - the common
     * case during normal SPA navigation where React mounts fresh content.
     *
     * Observes document.body rather than #main-content: Confluence replaces
     * #main-content on edit→save (React unmounts/remounts the view component),
     * which would silently kill a scoped observer. document.body is never
     * replaced in a SPA and is always a stable observation target.
     *
     * Self-trigger prevention: our own DOM writes (container creation, SVG
     * insertion) never introduce <code class="language-..."> elements, so
     * extractCandidates() naturally returns nothing for those mutations.
     */
    new MutationObserver((mutations) => {
        const added = mutations.flatMap(m => [...m.addedNodes]);
        extractCandidates(added).forEach(processCandidate);
    }).observe(document.body, { childList: true, subtree: true });

    // ─── SPA navigation detection ─────────────────────────────────────────────

    /**
     * Confluence uses React Router, which updates the URL via history.pushState
     * without triggering a browser navigation. On edit→save, the sequence is:
     *
     *   1. User saves → Confluence calls history.pushState (edit URL → view URL)
     *   2. React reconciles the DOM - it may REUSE existing <code> nodes rather
     *      than removing and re-adding them. No childList mutation fires for
     *      those nodes, so the MutationObserver above never sees them.
     *
     * Intercepting pushState ensures a full DOM rescan is scheduled after each
     * navigation, covering reconciled nodes that the observer cannot detect.
     *
     * WHY double requestAnimationFrame:
     * history.pushState fires synchronously BEFORE React has re-rendered.
     * - rAF 1: queued after the current task; React schedules its render here.
     * - rAF 2: fires after React has committed the updated DOM to the screen.
     * A single rAF or setTimeout(0) is not sufficient when React defers its
     * commit to the next paint cycle (concurrent/batched rendering mode).
     *
     * popstate handles browser back/forward navigation over the same routes.
     */
    function onSpaNavigate() {
        requestAnimationFrame(() => requestAnimationFrame(rescanPage));
    }

    // Wrap pushState to intercept React Router navigation
    const _pushState = history.pushState.bind(history);
    history.pushState = function (...args) {
        _pushState(...args);
        onSpaNavigate();
    };

    // Handle browser back/forward buttons
    window.addEventListener('popstate', onSpaNavigate);

})();
/**
 * mermaid-viewer.js
 *
 * Content script - runs in the browser's isolated world at document_idle.
 * Supports Chrome, Edge (Chromium), and Firefox.
 *
 * Content scripts run in an isolated world and cannot render into the host
 * page's own JavaScript context, which Mermaid needs so that it can measure
 * labels under Confluence's CSS. To work around this, we inject mermaid-page.js
 * into the page as a <script type="module" src="..."> tag.
 *
 * Mermaid ships as a chunked ESM build (diagram types lazy-load as separate
 * files) because the single-file bundle exceeds the AMO upload size limit.
 * mermaid-page.js imports the ESM entry itself; the entry and its chunks are
 * fetched on demand from the extension origin, so they must be
 * web_accessible_resources as well.
 *
 * All of these files are declared as web_accessible_resources in manifest.json, which
 * makes them available via browser-specific extension URLs:
 *   Chrome / Edge  chrome-extension://<id>/<filename>
 *   Firefox        moz-extension://<id>/<filename>
 * Confluence's CSP explicitly allows both chrome-extension:// and
 * moz-extension:// origins for scripts, so the injection is not blocked on
 * any supported browser.
 *
 * Responsibilities:
 *  - Resolve team-wide Mermaid config from a Confluence page body
 *  - Bridge the resolved config to mermaid-page.js via dataset.mermaidConfig
 *  - Inject mermaid-page.js (as a module) once the icon and config are ready
 */
(function () {
    'use strict';

    // ─── Script injection ─────────────────────────────────────────────────────

    /**
     * Injects a script into the page by appending a <script src="url"> tag.
     * The script runs in the page's JavaScript context (not the content-script world).
     * @param {string} url        - The extension URL of the script to inject
     *                              (chrome-extension:// on Chrome/Edge, moz-extension:// on Firefox).
     * @param {Function} [onload] - Optional callback fired after the script has loaded.
     * @param {boolean} [isModule=false] - Load as an ES module. Required for
     *                              mermaid-page.js: it uses a static import, and the
     *                              Mermaid build lazy-loads its diagram chunks.
     */
    function injectScript(url, onload, isModule = false) {
        const s = document.createElement('script');
        s.src = url;
        if (isModule) s.type = 'module';
        if (onload) s.onload = onload;
        document.head.appendChild(s);
    }

    // ─── Resource URLs ────────────────────────────────────────────────────────

    // Resolve the chrome-extension:// URLs for our bundled resources
    const pageUrl = browser.runtime.getURL('mermaid-page.js');

    // ─── Config resolution ────────────────────────────────────────────────────

    /**
     * Extension defaults applied when no Confluence config is present or when
     * the config page omits a field.  The resolved config is merged on top of
     * these values, so the config page only needs to specify overrides.
     *
     * startOnLoad: false      - we drive rendering ourselves via mermaid.render();
     *                           letting Mermaid scan the page would double-render.
     * securityLevel: 'strict' - the safe default.  In Mermaid 13 it limits link
     *                           schemes and blocks JavaScript click callbacks;
     *                           'loose' enables the callbacks, so do not relax
     *                           it without reviewing who can edit diagrams.
     * htmlLabels: false       - keeps author-written HTML out of the page. Already
     *                           the Mermaid-Max default; pinned so a bundle upgrade
     *                           cannot turn it on silently. Diagram text cannot
     *                           override it, but the central config can.
     */
    const MERMAID_DEFAULTS = {
        startOnLoad:   false,
        securityLevel: 'strict',
        htmlLabels:    false,
    };

    /**
     * Type contract for the fields the extension accepts from the config
     * page.  Maps directly to Mermaid's init config schema.
     * Validation is for correctness only -- not a security boundary.
     * Unknown keys are silently dropped; see AMV-25 for rationale.
     */
    const CONFIG_SCHEMA = {
        theme:         'string',
        handDrawn:     'boolean',
        fontFamily:    'string',
        securityLevel: 'string',
        htmlLabels:    'boolean',
    };

    /** @type {object|null} */
    let resolvedConfigCache = null;

    /**
     * Space key of the well-known global config space.
     *
     * Organizations that want a consistent Mermaid config across all Atlassian
     * surfaces -- Confluence and Jira alike -- create a Confluence space with
     * this exact key and add a config page to it.
     *
     * The key is intentionally unique and purpose-specific to minimise the
     * chance of collision with an existing space in any organization.
     * It is hardcoded rather than user-configurable to prevent individual users
     * from redirecting config resolution to a space they control, which would
     * allow them to override security-sensitive settings such as securityLevel.
     */
    const GLOBAL_CONFIG_SPACE_KEY = 'MVCENTRAL';

    /**
     * Validates a raw parsed config object against CONFIG_SCHEMA.
     * Accepts only fields present in the schema whose runtime type matches.
     * Returns a new object containing only the valid fields.
     * @param {object} raw
     * @returns {object}
     */
    function validateConfig(raw) {
        const safe = {};
        for (const [key, type] of Object.entries(CONFIG_SCHEMA)) {
            if (key in raw && typeof raw[key] === type) safe[key] = raw[key];
        }
        return safe;
    }

    /**
     * Extracts a JSON string from a Confluence storage-format body.
     *
     * Supports two admin workflows -- both are equivalent from the extension's
     * perspective:
     *
     *   1. Code block  -- admin pastes the JSON inside a Confluence code block.
     *                     Stored as <ac:plain-text-body><![CDATA[...]]></ac:plain-text-body>.
     *                     The CDATA content is extracted directly; no tag stripping needed.
     *
     *   2. Plain text  -- admin pastes the JSON directly into the page body.
     *                     Stored inside <p> tags with possible whitespace.
     *                     All XML tags are stripped; the remaining text is trimmed.
     *
     * In both cases the result is fed into JSON.parse.  A parse failure returns
     * null and the caller falls back to MERMAID_DEFAULTS.
     * @param {string} storageBody  - The raw storage-format XML string from the API.
     * @returns {string|null}       - The extracted JSON string, or null if not found.
     */
    function extractJsonFromBody(storageBody) {
        // Code block path: extract CDATA content from an ac:plain-text-body element.
        const cdataMatch = storageBody.match(
            /<ac:plain-text-body><!\[CDATA\[([\s\S]*?)\]\]><\/ac:plain-text-body>/
        );
        if (cdataMatch) return cdataMatch[1].trim();

        // Plain text path: strip all XML/HTML tags, decode HTML entities, and trim.
        // Entity decoding is required because Confluence encodes characters such as
        // double quotes as &quot; in plain <p> body content, which would otherwise
        // cause JSON.parse to fail on syntactically valid JSON.
        // The code block path (CDATA) is immune -- CDATA is never entity-encoded.
        const stripped = storageBody
            .replace(/<[^>]+>/g, '')
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g,  '&')
            .replace(/&lt;/g,   '<')
            .replace(/&gt;/g,   '>')
            .replace(/&#39;/g,  "'")
            .trim();
        return stripped.length > 0 ? stripped : null;
    }

    /**
     * GETs a same-origin REST resource with the viewer's own Atlassian session.
     * A non-OK status maps to null because a missing or restricted config is an
     * expected state, not an error.
     * @param {string} url
     * @returns {Promise<object|null>}
     */
    async function fetchJson(url) {
        const res = await fetch(url);
        return res.ok ? res.json() : null;
    }

    /**
     * Fetches the team config from the page titled "config" in the given space.
     *
     * Uses the Confluence v2 API because Atlassian is removing the v1 content
     * endpoints (410 Gone), see AMV-70. v2 filters pages only by numeric space
     * ID, and that ID differs per site, so the fixed space key is resolved first.
     *
     * The config stays in the page body rather than an attachment so that an
     * admin only has to paste and save; see AMV-25.
     *
     * Every failure yields null, so a broken config never blocks rendering:
     * callers fall back to MERMAID_DEFAULTS.
     * @param {string} spaceKey
     * @returns {Promise<object|null>}
     */
    async function fetchPageConfig(spaceKey) {
        try {
            // Transition: also accept the deprecated key, but never choose between two spaces.
            const keys = [spaceKey, 'AMVCENTRAL'].map(encodeURIComponent);
            const spaces = await fetchJson(`/wiki/api/v2/spaces?keys=${keys.join(',')}&limit=2`);
            const spaceId = spaces?.results?.length === 1 ? spaces.results[0].id : null;
            // Without this guard the page query could match another space's "config".
            if (!spaceId) return null;

            const pages = await fetchJson(
                `/wiki/api/v2/pages?space-id=${encodeURIComponent(spaceId)}` +
                '&title=config&status=current&body-format=storage&limit=1'
            );
            const storageBody = pages?.results?.[0]?.body?.storage?.value;
            if (!storageBody) return null;

            const jsonText = extractJsonFromBody(storageBody);
            return jsonText ? JSON.parse(jsonText) : null;
        } catch {
            return null;
        }
    }

    /**
     * Resolves the final Mermaid config for this tab.
     *
     * Resolution order:
     *   1. MVCENTRAL global space - the single source of truth for all Atlassian
     *      surfaces (Confluence and Jira alike). Only the MVCENTRAL space owner
     *      (org admin) can create or edit the config page, which guarantees that
     *      security-sensitive settings such as securityLevel cannot be overridden
     *      by an individual space owner. This also ensures uniform rendering
     *      across Confluence spaces and Jira, where no space key exists in the URL.
     *   2. MERMAID_DEFAULTS - silent fallback if no config page exists in
     *      MVCENTRAL, or if the fetch fails for any reason. No error is surfaced.
     *
     * The result is cached in resolvedConfigCache for the lifetime of the content
     * script process (per-tab). browser.storage is intentionally not used - see
     * AMV-25 comments.
     * @returns {Promise<object>}
     */
    async function resolveConfig() {
        if (resolvedConfigCache) return resolvedConfigCache;

        const raw = await fetchPageConfig(GLOBAL_CONFIG_SPACE_KEY);

        // Valid JSON need not be an object, and a throw here would stop injection.
        const override = raw && typeof raw === 'object' ? validateConfig(raw) : {};

        resolvedConfigCache = { ...MERMAID_DEFAULTS, ...override };
        return resolvedConfigCache;
    }

    // ─── Icon tinting ─────────────────────────────────────────────────────────

    // Fetch mermaid_icon.svg, tint it to Mermaid Live brand pink, and store it
    // in the shared DOM so mermaid-page.js can read it synchronously from the
    // page context.
    const iconReady = fetch(browser.runtime.getURL('assets/mermaid_icon.svg'))
        .then(r => r.text())
        .then(svg => {
            document.documentElement.dataset.mermaidIconSvg =
                svg.replace(/<rect\b([^>]*?)fill="[^"]*"/, '<rect$1fill="#FF3670"');
        });

    // ─── Config bridging ──────────────────────────────────────────────────────

    // Resolve the team-wide config and write it to dataset.mermaidConfig so
    // mermaid-page.js can read it synchronously from the page context before
    // calling mermaid.initialize().  Identical bridging pattern to
	// mermaid_icon.svg.
    const configReady = resolveConfig().then(config => {
        document.documentElement.dataset.mermaidConfig = JSON.stringify(config);
    });

    // ─── Injection sequence ───────────────────────────────────────────────────

    // mermaid-page.js reads the icon and config synchronously on load, so it must
    // be injected only after both are in the DOM. It imports Mermaid itself.
    Promise.all([iconReady, configReady]).then(() => injectScript(pageUrl, null, true));

})();

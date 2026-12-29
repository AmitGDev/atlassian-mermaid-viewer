# Changelog

All notable changes to Mermaid Viewer for Atlassian (formerly known as Atlassian Mermaid Viewer) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [2.1.0] - Unreleased

### Added

- Rendering of Mermaid diagrams in code blocks on Atlassian Community forums (`community.atlassian.com/forums`).
  - Authors cannot set a block's language on the forum, so the content decides: a block is rendered only if it starts with a diagram keyword and Mermaid can parse it. Anything else, including a diagram with a syntax error, stays as code.
  - Code blocks inside the post editor are left alone.
  - The central configuration is not applied. The built-in defaults are used, with `securityLevel: "strict"` and `htmlLabels` off.

### Changed

- The extension is renamed from "Atlassian Mermaid Viewer" to "Mermaid Viewer for Atlassian".
- New extension icon.
- The built-in defaults now set `htmlLabels: false` explicitly and no longer set `theme`. Both match Mermaid's own defaults, so diagrams look the same.
- **Hand-drawn style is no longer the default.** `handDrawn` is now unset, so diagrams use Mermaid's standard look unless the central configuration or the diagram itself turns it on.
- The central configuration space key is now `MVCENTRAL` (previously `AMVCENTRAL`).

### Deprecated

- The `AMVCENTRAL` space key. It is still accepted, but support will be removed in a future major release.

### Removed

- The unminified Mermaid build (`vendors/chunks/esm/`) is no longer packaged. The extension loads only the minified build, so these files were never used. The package is about 10 MB smaller uncompressed (AMV-78).

### Security

- If `AMVCENTRAL` and `MVCENTRAL` belong to two separate spaces, neither config is read and the defaults apply, to prevent potential configuration hijacking.

### Notes for admins (central config maintainers)

- **Action required:** rename the key of your existing `AMVCENTRAL` space to `MVCENTRAL` in Space Settings. Do not create a new `MVCENTRAL` space next to it. For security, two separate spaces are not tolerated: both are ignored and the defaults apply.
- New installations should use `MVCENTRAL`.
- To keep the hand-drawn style on Confluence and Jira, add `"handDrawn": true` to the central config page. This does not affect Atlassian Community.
- The extension now also runs on `community.atlassian.com`. Your browser may ask users to approve the new site, and may disable the extension until they do.

## [2.0.0] - 2026-12-26

### Changed

- **Breaking:** the `look` setting is no longer read from the AMVCENTRAL config page, and the extension no longer treats `look: "handDrawn"` as a hand-drawn switch. The hand-drawn style is now `"handDrawn": true`, the default (AMV-57).
- Bundled Mermaid upgraded from 12.2.0 to Mermaid-Max 13.0.0. Since December 2026, Mermaid Live runs Mermaid 13, so the engine in the extension and the editor opened by "Open in Mermaid Live" now match.
- Diagrams are now finished after insertion: `mermaid.render()` returns inert output in Mermaid 13, and the extension calls the returned `bindFunctions` on the diagram panel so Mermaid's plugins can complete it. The render cache stores the SVG together with its `bindFunctions`.
- The CSS overrides for HTML labels (style revert, flex centering and measuring rule) are removed, and label styling is left to Mermaid. Only `overflow: visible` remains, so that an oversized label is not clipped. This applies with `htmlLabels: true` (AMV-50).
- The SVG sizing step in `insertSvg` no longer removes the `height` attribute, which the `height: auto !important` CSS rule already overrides. The step that promotes the inline `max-width` to a `width` attribute stays, because Mermaid 13 still emits an inline `max-width` and the CSS rule would otherwise stretch small diagrams. Its comment and the README "SVG sizing" section now describe this (AMV-52).

### Added

- Detection of headers already supported by Mermaid 12.2.0: `info` and `agentflow-beta`.
- Support for additional headers with Mermaid 13: `agentflow`, `c4-beta`, `json`, `yaml` and `zenuml` (now built in).
- A handwriting font for hand-drawn diagrams. When `handDrawn` is on and no `fontFamily` is configured, labels use a stack of handwriting system fonts that starts with Comic Sans, as in Mermaid Live. A configured `fontFamily` always wins (AMV-51).
- `htmlLabels` is a supported field in the AMVCENTRAL config page. Set `"htmlLabels": true` to render HTML in node and edge labels (nested tags such as div and span). Without it, labels are drawn as SVG text, where `<br/>` and a small fixed set of tags still work.

### Fixed

- The AMVCENTRAL config being silently ignored on sites where Confluence has removed the v1 content API (410 Gone), which left every org-wide setting unapplied. The config is now read through the v2 API (AMV-70).
- Code blocks that declare another language are no longer rendered as Mermaid, so ordinary code starting with a word such as `graph` is left alone. Only blocks with no language specified, or labelled `mermaid`, are rendered (AMV-66).
- "Open in Mermaid Live" opening the diagram with the default theme only. The link now carries the configuration the extension renders with (its defaults, overridden by the AMVCENTRAL config page, including settings such as `htmlLabels`, `handDrawn` and `theme`), so the diagram looks the same in Mermaid Live as in Confluence (AMV-54).
- No diagram rendering on any page when the AMVCENTRAL config page held valid JSON that was not an object. The defaults are now used instead (AMV-67).

### Security

- The tab opened by "Open in Mermaid Live" can no longer navigate the Confluence or Jira tab it came from (AMV-65).

### Notes for admins (AMVCENTRAL config maintainers)

- **Security:** review `"securityLevel": "loose"` if your AMVCENTRAL config sets it. It lets diagram authors run JavaScript through click callbacks, so remove it unless you need it for something else.
  - `<br/>`, bold, italic and underline work without it.
  - For nested HTML (such as `div` or `span`), use `"htmlLabels": true` instead.
  - Removing it can disable `click` actions in existing diagrams, so announce the change to diagram authors.
  - If you keep it, make sure you trust everyone who can edit diagrams.
- Mermaid 13 draws labels as SVG text by default. If your diagrams use HTML in labels beyond bold, italic, underline and line breaks, add `"htmlLabels": true` to the AMVCENTRAL config page.
- `htmlLabels` is off by default for security: it puts HTML written by diagram authors into the page. When a diagram is opened with "Open in Mermaid Live", Mermaid Live asks whether to remove it: click Cancel to keep it and see the same labels as in Confluence. The extension itself does not ask, so adding it to the AMVCENTRAL config page enables it for all viewers without a prompt. Enable it only if you trust everyone who can edit diagrams.
- Hand-drawn diagrams are now controlled by `"handDrawn"` (boolean, default `true`). The `look` field is ignored like any unknown field. If your AMVCENTRAL config contains `"look": "classic"`, replace it with `"handDrawn": false`, otherwise diagrams become hand-drawn. `"look": "handDrawn"` can simply be removed.
- Hand-drawn diagrams use an installed handwriting font (Comic Sans or similar) unless `fontFamily` is set. If the text is not handwritten (common on Linux), see [Hand-drawn font](https://github.com/AmitGDev/atlassian-mermaid-viewer/tree/main#hand-drawn-font) in the README.

## [1.2.2] - 2026-12-17

### Fixed

- "Open in Mermaid Live" opening an empty editor instead of the diagram. Mermaid Live 13 no longer loads the link format the extension used to build, so the diagram source was lost. The link now uses the `pako:` format that Mermaid Live generates itself, with the editor configuration serialized the way the editor expects.

## [1.2.1] - 2026-11-02

### Changed

- Mermaid is now bundled as its chunked ES module distribution instead of a single `mermaid.min.js` file. Each diagram type is a separate file loaded on demand, so no single file exceeds the 5 MB upload limit that blocked the Firefox (AMO) submission of 1.2.0. Rendering behavior is unchanged.
- The first render of a diagram type may take slightly longer, because its chunk is loaded on demand. The browser caches it afterwards.

### Security

- Mermaid is no longer exposed as a `window.mermaid` global in the host page. It is imported as a module by the extension's page script, so other scripts on the Confluence or Jira page can no longer reach it.

## [1.2.0] - 2026-11-01

### Changed

- Upgraded the bundled Mermaid from v11 to v12.2.0.
- Diagram type detection now matches the leading keyword as a whole word instead of a keyword followed by a space. A keyword alone on the first line (for example `pie`) is detected, suffix variants such as `-beta` and `-elk` need no separate entries, and prose that merely starts with a keyword prefix (for example `graphite ...`) is no longer mistaken for a diagram.

### Added

- Support for the diagram types missing from the previous keyword list:
  - `journey`, `quadrantChart`, `requirementDiagram`, `mindmap`, `timeline`
  - `C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, `C4Deployment`
  - `sankey`, `xychart`, `block`, `packet`, `kanban`, `architecture`, `radar`, `treemap`, `treeView`
  - `wardley`, `cynefin`, `usecase`, `venn`, `swimlane`, `ishikawa`, `eventmodeling`
  - `railroad`, in all four notations: `railroad-ebnf-beta`, `railroad-abnf-beta`, `railroad-peg-beta` and `railroad-beta`
- Detection of diagrams that start with frontmatter (`---`), a `%%{init}%%` directive or a `%%` comment before the diagram keyword. Styled diagrams were never detected before.

### Fixed

- Class diagram note text being clipped on the left, losing the first characters of each line, when the label was wider than its box (AMV-46).
- A Mermaid error diagram (the bomb icon) being left at the bottom of the page for every diagram with a syntax error. The temporary element that Mermaid appends to the page is now removed, and only the inline error message is shown.

### Security

- Diagram error messages are now rendered as plain text instead of HTML. The message embeds diagram source written by whoever edited the page, so rendering it as HTML allowed markup injection into the page context.

## [1.1.0] - 2026-05-26

### Added

- Central configuration override. The viewer reads its configuration from a Confluence config page in the AMVCENTRAL space, where the settings are a JSON document in a code snippet block.
- HTML line breaks (`<br/>`) in diagram labels need a central configuration where `securityLevel` is not `strict`.

## [1.0.0] - 2026-05-21

### Added

- Initial release, bundling Mermaid 11.0.0.
- Rendering of Mermaid diagrams written in no-language code snippet blocks in Confluence and Jira, identified by the diagram keyword at the start of the snippet.
- Support for the basic diagram types: `graph`, `flowchart`, `sequenceDiagram`, `classDiagram`, `stateDiagram`, `erDiagram`, `gantt`, `pie` and `gitGraph`.
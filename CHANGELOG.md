# Changelog

All notable changes to Atlassian Mermaid Viewer are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.3.0] - Unreleased

### Changed

- Bundled Mermaid upgraded from 12.2.0 to Mermaid-Max 13.0.0. Mermaid Live also runs Mermaid 13, so the engine in the extension and the editor opened by "Open in Mermaid Live" now match.
- Diagrams are now finished after insertion: `mermaid.render()` returns inert output in Mermaid 13, and the extension calls the returned `bindFunctions` on the diagram panel so Mermaid's plugins can complete it. The render cache stores the SVG together with its `bindFunctions`.

### Added

- `htmlLabels` is a supported field in the AMVCENTRAL config page. Set `"htmlLabels": true` to render HTML in node and edge labels (nested tags such as div and span). Without it, labels are drawn as SVG text, where `<br>` and a small fixed set of tags still work.

### Notes for admins

- Mermaid 13 draws labels as SVG text by default. If your diagrams use HTML in labels beyond line breaks, add `"htmlLabels": true` to the AMVCENTRAL config page.
- The hand-drawn look (`look: "handDrawn"`) is unchanged and works with the bundled plugins.

### Known follow-ups

- AMV-50: re-verify the Confluence CSS rules for HTML labels against Mermaid 13.
- AMV-51: decide whether hand-drawn diagrams should use a handwriting-style font.
- AMV-52: update the stale Mermaid v11 sizing comment in `insertSvg`.

Reference: AMV-49 (labels were blank with `htmlLabels: true` until `bindFunctions` was called; found and fixed during the upgrade, never in a published release).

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
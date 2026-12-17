import {
  foldPathEnd,
  isJsonWordChar,
  isYamlKeywordStatement
} from "./chunk-ZPCTJHRL.mjs";
import {
  callbackArgs,
  checkUrl,
  decodeEntities,
  nodeId
} from "./chunk-DIRDEAIV.mjs";
import {
  COLON,
  LBRACE,
  configFragment3 as configFragment,
  diagramStart,
  firstPartyDetects,
  isBlank,
  lineEnd,
  newlineAt,
  preprocess,
  scanWhile
} from "./chunk-VVXL4NBI.mjs";

// plugin-interactions/src/feature.ts
function defineFeature(feature) {
  return feature;
}
function isBag(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function looseGate(ctx, code, message) {
  const loose = ctx.securityLevel === "loose";
  let warned = false;
  return () => {
    if (loose) return true;
    if (!warned) {
      warned = true;
      ctx.warn({ code, message });
    }
    return false;
  };
}

// plugin-interactions/src/scope.ts
var isSvg = (n) => n.tagName.toLowerCase() === "svg";
function ownIds(svg) {
  return [...svg.querySelectorAll("[data-id]")].filter((n) => {
    for (let p = n.parentElement; p !== null && p !== svg; p = p.parentElement)
      if (isSvg(p)) return false;
    return true;
  });
}
function inside(n, pool, top) {
  for (let p = n.parentElement; p !== null && p !== top; p = p.parentElement)
    if (pool.has(p)) return true;
  return false;
}
function anchorGroups(nodes, accept) {
  const groups = nodes.filter((n) => n.tagName.toLowerCase() === "g");
  if (accept) return groups.filter(accept);
  const symbols = groups.filter(
    (g) => /(?:^|\s)actor-(?:top|bottom)(?:\s|$)/.test(g.getAttribute("class") ?? "")
  );
  return symbols.length > 0 ? symbols : groups;
}
function holders(nodes, top) {
  const pool = new Set(nodes);
  const out = /* @__PURE__ */ new Set();
  for (const n of nodes)
    for (let p = n.parentElement; p !== null && p !== top; p = p.parentElement)
      if (pool.has(p)) out.add(p);
  return out;
}
function dataIds(svg) {
  return [...svg.matchAll(/\sdata-id="([^"]*)"/g)].map(([, v]) => decodeEntities(v));
}
function rootsFor(el, svgText) {
  if (isSvg(el)) return [el];
  const all = [...el.querySelectorAll("svg")];
  const pool = new Set(all);
  const roots = all.filter((s) => !inside(s, pool, el));
  if (roots.length <= 1) return roots;
  const want = dataIds(svgText).join("\n");
  return roots.filter(
    (r) => [...r.querySelectorAll("[data-id]")].map((n) => n.getAttribute("data-id")).join("\n") === want
  );
}
function createScope(svg) {
  const undo = [];
  const scope = {
    svg,
    doc: svg.ownerDocument,
    anchors(ids, accept) {
      const found = /* @__PURE__ */ new Map();
      for (const node of ownIds(svg)) {
        const id = node.getAttribute("data-id") ?? "";
        if (ids.has(id)) found.set(id, [...found.get(id) ?? [], node]);
      }
      const out = /* @__PURE__ */ new Map();
      for (const [id, nodes] of found) {
        const groups = anchorGroups(nodes, accept);
        if (groups.length > 0) {
          const covered = holders(groups, svg);
          out.set(
            id,
            groups.filter((n) => !covered.has(n))
          );
        } else if (accept === void 0) {
          const pool = new Set(nodes);
          out.set(
            id,
            nodes.filter((n) => !inside(n, pool, svg))
          );
        }
      }
      return out;
    },
    listen(target2, type, fn) {
      target2.addEventListener(type, fn, false);
      undo.push(() => target2.removeEventListener(type, fn, false));
    },
    onTeardown(fn) {
      undo.push(fn);
    }
  };
  return {
    scope,
    teardown: () => undo.splice(0).reverse().forEach((fn) => fn())
  };
}

// plugin-interactions/src/fold.ts
var classes = (el) => (el.getAttribute("class") ?? "").split(" ");
function below(el) {
  return [...el.children].flatMap((c) => [c, ...below(c)]);
}
var holds = (el, cls) => below(el).some((c) => classes(c).includes(cls));
function rowTarget(el, path) {
  if (holds(el, "json-alias")) return void 0;
  if (holds(el, "json-collapsed")) return { path, folded: true };
  return holds(el, "json-port") ? { path, folded: false } : void 0;
}
function target(el) {
  const path = el.getAttribute("data-id");
  if (path === null) return void 0;
  const ast = el.getAttribute("data-ast");
  if (ast && ast !== path) return void 0;
  const own = classes(el);
  if (own.includes("json-row")) return rowTarget(el, path);
  if (own.includes("json-box") && holds(el, "json-collapsed") && !holds(el, "json-row"))
    return { path, folded: true };
  return void 0;
}
var plain = (path) => path.trim().replace(/\["([A-Za-z_$][\w$]*)"\]/g, ".$1").replace(/^\.|^\$\./, "");
var STATEMENT = /^[\t ]*(.+?)@\{[\t ]*["']?view["']?[\t ]*:[\t ]*["']?(collapsed|expanded)["']?[\t ]*\}[\t ]*(?:%%.*)?(?:\r?\n|$)/gm;
var FOLD_LINE = /^([\t ]*)(.+?)@\{[\t ]*["']?view["']?[\t ]*:[\t ]*["']?(collapsed|expanded)["']?[\t ]*\}[\t ]*(?:%%.*)?(?:\r?\n|$)/;
var YAML_HEADER = /^yaml(?:-beta)?(?![\w-])/;
function nextLineStart(src, pos) {
  const eol = lineEnd(src, pos);
  return eol + newlineAt(src, eol);
}
function isYamlSource(src, pre, start) {
  return firstPartyDetects(src, start, pre)((text) => YAML_HEADER.test(text));
}
function yamlHeader(src, pre, start) {
  const directiveEnd = new Map(pre.directives.map((d) => [d.range.start, d.range.end]));
  let lineStart = start;
  while (lineStart > 0 && src[lineStart - 1] !== "\n" && src[lineStart - 1] !== "\r") lineStart--;
  const headerIndent = src.slice(lineStart, scanWhile(src, lineStart, isBlank));
  if (!isYamlSource(src, pre, start)) {
    return { afterHeader: pre.bodyStart, headerIndent, directiveEnd };
  }
  let pos = start;
  while (pos < src.length) {
    const dir = directiveEnd.get(pos);
    if (dir !== void 0) {
      pos = dir;
      continue;
    }
    if (newlineAt(src, pos) > 0) break;
    pos++;
  }
  return { afterHeader: pos + newlineAt(src, pos), headerIndent, directiveEnd };
}
function skipLineDirectives(src, from, directiveEnd) {
  let pos = from;
  let hasDirective = false;
  while (pos < src.length) {
    if (isBlank(src.charCodeAt(pos))) {
      pos = scanWhile(src, pos, isBlank);
      continue;
    }
    const dir = src.startsWith("%%", pos) ? directiveEnd.get(pos) : void 0;
    if (dir === void 0) break;
    pos = dir;
    hasDirective = true;
  }
  return { pos, hasDirective };
}
function classifyAccessibility(src, pos, word, wordEnd) {
  const afterWord = scanWhile(src, wordEnd, isBlank);
  const ch = src.charCodeAt(afterWord);
  if (ch === COLON) return { kind: "stmt", end: nextLineStart(src, pos) };
  if (word !== "accDescr" || ch !== LBRACE) return { kind: "body" };
  const close = src.indexOf("}", afterWord);
  return { kind: "stmt", end: close >= 0 ? nextLineStart(src, close + 1) : src.length };
}
function classifyYamlLine(src, pos) {
  if (pos >= src.length) return { kind: "body" };
  const nl = newlineAt(src, pos);
  if (nl > 0) return { kind: "trivia", end: pos + nl };
  if (src.startsWith("%%", pos)) return { kind: "trivia", end: nextLineStart(src, pos) };
  if (foldPathEnd(src, pos) >= 0) return { kind: "fold", end: nextLineStart(src, pos) };
  const wordEnd = scanWhile(src, pos, isJsonWordChar);
  const word = src.slice(pos, wordEnd);
  if (word === "accTitle" || word === "accDescr") {
    return classifyAccessibility(src, pos, word, wordEnd);
  }
  return isYamlKeywordStatement(src, word, wordEnd) ? { kind: "stmt", end: nextLineStart(src, pos) } : { kind: "body" };
}
function handleFoldLine(src, path, { lineStart, pos, end, hasDirective }, state) {
  const sliceFrom = hasDirective ? pos : lineStart;
  const m = FOLD_LINE.exec(src.slice(sliceFrom, end));
  if (m && plain(m[2]) === plain(path)) {
    state.removed.push(m[3]);
    state.removeSpans.push([sliceFrom, hasDirective ? lineEnd(src, pos) : end]);
    if (!hasDirective) state.removedIndent ??= m[1];
    return;
  }
  if (!hasDirective) state.keptIndent = m ? m[1] : src.slice(lineStart, pos);
  state.lastKeptEnd = end;
}
function scanYamlStatements(src, path, afterHeader, headerIndent, directiveEnd) {
  const state = { removed: [], removeSpans: [], lastKeptEnd: afterHeader };
  let lineStart = afterHeader;
  while (lineStart < src.length) {
    const { pos, hasDirective } = skipLineDirectives(src, lineStart, directiveEnd);
    const step = classifyYamlLine(src, pos);
    if (step.kind === "body") break;
    if (step.kind === "stmt") {
      if (!hasDirective) state.keptIndent = src.slice(lineStart, pos);
      state.lastKeptEnd = step.end;
    } else if (step.kind === "fold") {
      handleFoldLine(src, path, { lineStart, pos, end: step.end, hasDirective }, state);
    }
    lineStart = step.end;
  }
  return {
    removed: state.removed,
    removeSpans: state.removeSpans,
    lastKeptEnd: state.lastKeptEnd,
    indent: state.keptIndent ?? state.removedIndent ?? headerIndent
  };
}
function stripSpans(src, spans, lastKeptEnd) {
  let stripped = "";
  let cursor = 0;
  let insertAt = lastKeptEnd;
  for (const [startSpan, endSpan] of spans) {
    stripped += src.slice(cursor, startSpan);
    if (endSpan <= lastKeptEnd) insertAt -= endSpan - startSpan;
    cursor = endSpan;
  }
  return { stripped: stripped + src.slice(cursor), insertAt };
}
function applyYamlToggle(src, path, folded, collapseDepth, pre, start) {
  const { afterHeader, headerIndent, directiveEnd } = yamlHeader(src, pre, start);
  const { removed, removeSpans, lastKeptEnd, indent } = scanYamlStatements(
    src,
    path,
    afterHeader,
    headerIndent,
    directiveEnd
  );
  const { stripped, insertAt } = stripSpans(src, removeSpans, lastKeptEnd);
  if (folded && removed.includes("collapsed") && !collapseDepth) return stripped;
  const eol = src.includes("\r\n") ? "\r\n" : "\n";
  const view = folded ? "expanded" : "collapsed";
  const prefix = insertAt > 0 && stripped[insertAt - 1] !== "\n" ? eol : "";
  const line = `${prefix}${indent}${path}@{ view: ${view} }${eol}`;
  return `${stripped.slice(0, insertAt)}${line}${stripped.slice(insertAt)}`;
}
function toggled(source, path, folded, collapseDepth, diagram) {
  if (diagram !== "json") {
    const pre = preprocess(source);
    const start = diagramStart(source, pre);
    if (diagram === "yaml" || isYamlSource(source, pre, start)) {
      return applyYamlToggle(source, path, folded, collapseDepth, pre, start);
    }
  }
  const removed = [];
  const stripped = source.replace(STATEMENT, (text, named, view) => {
    if (plain(named) !== plain(path)) return text;
    removed.push(view);
    return "";
  });
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const add = (view) => `${stripped}${stripped === "" || stripped.endsWith("\n") ? "" : eol}${path}@{ view: ${view} }${eol}`;
  if (!folded) return add("collapsed");
  return removed.includes("collapsed") && !collapseDepth ? stripped : add("expanded");
}
function bindFolds(scope, collapseDepth, mount) {
  if (mount === void 0) return;
  let source = mount.source;
  let queue = Promise.resolve();
  const now = /* @__PURE__ */ new Map();
  for (const el of ownIds(scope.svg)) {
    const t = target(el);
    if (t === void 0) continue;
    const style = el.style;
    if (style) {
      const before = style.cursor;
      style.cursor = "pointer";
      scope.onTeardown(() => void (style.cursor = before ?? ""));
    }
    scope.listen(el, "click", () => {
      const folded = now.get(t.path) ?? t.folded;
      now.set(t.path, !folded);
      source = toggled(source, t.path, folded, collapseDepth);
      const text = source;
      queue = queue.then(() => mount.rerender(text)).catch(() => void 0);
    });
  }
}
var folds = defineFeature({
  start(ctx) {
    const config = ctx.config;
    return {
      on: (ctx.diagram === "json" || ctx.diagram === "yaml") && config.interactions?.foldToggle !== false,
      collapseDepth: typeof config.json?.collapseDepth === "number"
    };
  },
  collect: () => void 0,
  plan: ({ on, collapseDepth }) => ({
    key: on ? `fold:${collapseDepth}` : "fold:off",
    bind: (scope, mount) => {
      if (on) bindFolds(scope, collapseDepth, mount);
    }
  })
});

// plugin-interactions/src/hover.ts
var HOVER_TRANSFORM = "scale(1.05)";
var HOVER_OPACITY = "1";
function isHoverSlice(el) {
  const classes2 = (el.getAttribute("class") ?? "").split(/\s+/);
  return classes2.includes("pieCircle") && classes2.includes("highlightedOnHover");
}
function bindSlice(scope, el) {
  const style = el.style;
  if (!style) return;
  let hovered = false;
  let prevTransform = "";
  let prevOpacity = "";
  const enter = () => {
    if (hovered) return;
    hovered = true;
    prevTransform = style.transform ?? "";
    prevOpacity = style.opacity ?? "";
    style.transform = HOVER_TRANSFORM;
    style.opacity = HOVER_OPACITY;
  };
  const restore = () => {
    if (!hovered) return;
    hovered = false;
    style.transform = prevTransform;
    style.opacity = prevOpacity;
  };
  scope.listen(el, "pointerenter", enter);
  scope.listen(el, "pointerleave", restore);
  scope.onTeardown(restore);
}
var hover = defineFeature({
  claim: "hover",
  start(ctx) {
    return { enabled: ctx.diagram === "pie" && ctx.config.pie?.highlightSlice === "hover" };
  },
  plan: ({ enabled }) => ({
    key: enabled ? "pie-hover" : "",
    bind(scope) {
      if (!enabled) return;
      for (const el of ownIds(scope.svg)) if (isHoverSlice(el)) bindSlice(scope, el);
    }
  })
});

// plugin-interactions/src/menus.ts
var BLANK = "about:blank";
var MARK = "data-mermaid-menu";
var NOT_LOOSE = "Actor menus are ignored: they run only with `initialize({ securityLevel: 'loose' })`.";
function checkedLinks(links, urls) {
  return Object.entries(links).map(([label, url]) => {
    if (typeof url === "string") return [label, checkUrl(url, urls) ?? BLANK];
    urls.warn?.({
      code: "URL_REFUSED",
      message: `The menu link ${JSON.stringify(label.slice(0, 100))} was removed: its URL is not a string.`
    });
    return [label, BLANK];
  });
}
var bag = () => /* @__PURE__ */ Object.create(null);
var RESERVED = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
function fold(target2, parts, doc, urls) {
  const links = bag();
  const properties = bag();
  const addLinks = (list) => {
    for (const [label, href] of list) if (!RESERVED.has(label)) links[label] = href;
  };
  const addProperties = (from) => {
    for (const [k, v] of Object.entries(from)) if (!RESERVED.has(k)) properties[k] = v;
  };
  for (const part of parts) {
    if ("links" in part) addLinks(part.links);
    else if ("properties" in part) addProperties(part.properties);
    else {
      let details;
      try {
        details = JSON.parse(doc.getElementById(part.details)?.textContent ?? "");
      } catch {
        continue;
      }
      if (!isBag(details)) continue;
      if (isBag(details.properties)) addProperties(details.properties);
      if (isBag(details.links)) addLinks(checkedLinks(details.links, { ...urls, warn: void 0 }));
    }
  }
  const cls = properties.class;
  const classes2 = typeof cls === "string" ? cls.split(/\s+/).filter((c) => /^-?[A-Za-z_][\w-]*$/.test(c)) : [];
  return { target: target2, links: Object.entries(links), classes: classes2 };
}
function build(doc, menu, width) {
  const box = doc.createElement("div");
  box.setAttribute("class", "actorPopupMenu");
  box.setAttribute(MARK, "");
  box.setAttribute("data-menu-for", menu.target);
  Object.assign(box.style, { position: "absolute", zIndex: "1", display: "none" });
  const panel = box.appendChild(doc.createElement("div"));
  panel.setAttribute("class", ["actorPopupMenuPanel", ...menu.classes].join(" "));
  Object.assign(panel.style, {
    minWidth: `${Math.max(0, Math.round(width))}px`,
    padding: "4px 0",
    background: "Canvas",
    color: "CanvasText",
    border: "1px solid GrayText",
    boxShadow: "0px 8px 16px 0px rgba(0,0,0,0.2)"
  });
  for (const [label, href] of menu.links) {
    const a = panel.appendChild(doc.createElement("a"));
    a.setAttribute("class", "actor");
    a.setAttribute("href", href);
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
    Object.assign(a.style, { display: "block", padding: "6px 10px" });
    a.textContent = label;
  }
  return box;
}
function place(menu, anchor) {
  menu.style.marginLeft = "0px";
  menu.style.marginTop = "0px";
  const origin = menu.getBoundingClientRect();
  const box = anchor.getBoundingClientRect();
  menu.style.marginLeft = `${box.left - origin.left}px`;
  menu.style.marginTop = `${box.bottom - origin.top}px`;
}
function removeMenusAfter(svg) {
  let next = svg.nextElementSibling;
  while (next?.hasAttribute(MARK)) {
    const after = next.nextElementSibling;
    next.remove();
    next = after;
  }
}
var menus = defineFeature({
  field: "menu",
  claim: "menus",
  start(ctx) {
    const section = ctx.config[ctx.diagram];
    return {
      specs: /* @__PURE__ */ new Map(),
      urls: {
        securityLevel: ctx.securityLevel,
        linkSchemes: ctx.linkSchemes,
        warn: (w) => ctx.warn(w)
      },
      force: section?.forceMenus === true,
      allow: looseGate(ctx, "MENU_IGNORED", NOT_LOOSE)
    };
  },
  collect(value, acc) {
    if (!isBag(value) || typeof value.target !== "string") return;
    const menu = value;
    const hasPart = isBag(menu.links) || isBag(menu.properties) || typeof menu.details === "string";
    if (!hasPart) return;
    if (!acc.allow()) return;
    let parts = acc.specs.get(menu.target);
    if (!parts) acc.specs.set(menu.target, parts = []);
    if (isBag(menu.links)) parts.push({ links: checkedLinks(menu.links, acc.urls) });
    if (isBag(menu.properties)) parts.push({ properties: menu.properties });
    if (typeof menu.details === "string") parts.push({ details: menu.details });
  },
  plan(acc, doc) {
    const folded = [...acc.specs].map(([target2, parts]) => fold(target2, parts, doc, acc.urls));
    const shown = folded.filter((m) => m.links.length > 0);
    return {
      key: JSON.stringify([acc.force, shown]),
      bind(scope) {
        const { svg } = scope;
        removeMenusAfter(svg);
        const parent = svg.parentElement;
        if (shown.length === 0 || parent === null) return;
        const anchors = scope.anchors(new Set(shown.map((m) => m.target)));
        let last = svg;
        const forced = [];
        for (const menu of shown) {
          const mine = anchors.get(menu.target) ?? [];
          const first = mine[0];
          if (first === void 0) continue;
          const box = build(doc, menu, first.getBoundingClientRect().width);
          parent.insertBefore(box, last.nextElementSibling);
          last = box;
          scope.onTeardown(() => box.remove());
          if (acc.force) {
            box.style.display = "block";
            place(box, first);
            forced.push([box, first]);
            continue;
          }
          const toggle = () => {
            const show = box.style.display === "none";
            box.style.display = show ? "block" : "none";
            if (show) place(box, first);
          };
          for (const a of mine) {
            const style = a.style;
            if (style) {
              style.cursor = "pointer";
              scope.onTeardown(() => style.cursor = "");
            }
            scope.listen(a, "click", toggle);
          }
        }
        const Observer = doc.defaultView?.ResizeObserver;
        if (forced.length > 0 && Observer !== void 0) {
          const observer = new Observer(() => {
            for (const [box, first] of forced) place(box, first);
          });
          observer.observe(svg);
          scope.onTeardown(() => observer.disconnect());
        }
      }
    };
  }
});

// plugin-interactions/src/index.ts
function runFunction(name, args) {
  const path = name.split(".");
  let owner = globalThis;
  for (const key of path.slice(0, -1)) {
    owner = owner?.[key];
    if (owner === null || owner === void 0) return;
  }
  const fn = owner[path[path.length - 1]];
  if (typeof fn === "function") fn.apply(owner, [...args]);
}
function drawsNode(g, id) {
  const ast = g.getAttribute("data-ast");
  if (ast === null) return true;
  const named = ast.slice(ast.indexOf(":") + 1);
  const escaped = nodeId(id).slice("n:".length);
  return named === escaped || named.startsWith(`${escaped}@`);
}
function clickableElements(svg, ids) {
  const out = /* @__PURE__ */ new Map();
  for (const el of ownIds(svg)) {
    const id = el.getAttribute("data-id") ?? "";
    if (ids.has(id) && (el.getAttribute("class") ?? "").split(" ").includes("clickable"))
      out.set(id, [...out.get(id) ?? [], el]);
  }
  return out;
}
var NOT_LOOSE2 = "Click callbacks are ignored: they run only with `initialize({ securityLevel: 'loose' })`.";
var callbacks = defineFeature({
  field: "callback",
  claim: "callbacks",
  start(ctx) {
    return {
      bindings: [],
      allow: looseGate(ctx, "CALLBACK_IGNORED", NOT_LOOSE2)
    };
  },
  collect(value, acc) {
    if (!isBag(value) || typeof value.name !== "string" || !Array.isArray(value.targets)) return;
    if (!acc.allow()) return;
    const { name, args } = value;
    for (const id of value.targets)
      if (typeof id === "string")
        acc.bindings.push({
          id,
          name,
          args: callbackArgs(id, typeof args === "string" ? args : void 0)
        });
  },
  plan: ({ bindings }) => ({
    key: JSON.stringify(bindings),
    bind(scope) {
      if (bindings.length === 0) return;
      const isNode = (g) => (g.getAttribute("class") ?? "").split(" ").includes("node") && drawsNode(g, g.getAttribute("data-id") ?? "");
      const ids = new Set(bindings.map((b) => b.id));
      const anchors = scope.anchors(ids, isNode);
      const rest = new Set([...ids].filter((id) => !anchors.has(id)));
      if (rest.size > 0)
        for (const [id, els] of clickableElements(scope.svg, rest)) anchors.set(id, els);
      for (const b of bindings)
        for (const node of anchors.get(b.id) ?? [])
          scope.listen(node, "click", () => runFunction(b.name, b.args));
    }
  })
});
var FEATURES = [callbacks, menus, folds, hover];
var boundRoots = /* @__PURE__ */ new WeakMap();
function walk(node, visit) {
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}
var interactions = {
  kind: "extension",
  id: "interactions",
  config: configFragment,
  claims: FEATURES.flatMap((f) => f.claim ? [f.claim] : []),
  postParse(ast, ctx) {
    const collected = FEATURES.map((f) => f.start(ctx));
    walk(ast, (node) => {
      const fields = node;
      FEATURES.forEach((f, i) => {
        if (f.field !== void 0 && fields[f.field] !== void 0)
          f.collect?.(fields[f.field], collected[i]);
      });
    });
    ctx.state.collected = collected;
    return ast;
  },
  afterMount(el, result, state, mount) {
    const { collected } = state;
    if (collected === void 0) return;
    const svgText = result?.svg;
    const plans = FEATURES.map((f, i) => f.plan(collected[i], el.ownerDocument));
    const key = JSON.stringify([plans.map((p) => p.key), mount?.source]);
    for (const svg of rootsFor(el, typeof svgText === "string" ? svgText : "")) {
      const before = boundRoots.get(svg);
      if (before?.key === key) continue;
      before?.teardown();
      const { scope, teardown } = createScope(svg);
      for (const p of plans) p.bind(scope, mount);
      boundRoots.set(svg, { key, teardown });
    }
  }
};
var src_default = interactions;
export {
  src_default as default,
  interactions
};

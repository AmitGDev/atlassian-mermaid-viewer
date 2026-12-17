/*! @mermaid-js/plugin-icons: includes code ported from @iconify/utils 3.1.7, Copyright (c) 2021-PRESENT Vjacheslav Trushkin, MIT: see THIRD_PARTY_NOTICES. */
import {
  checkStyle,
  entityAt
} from "./chunk-DIRDEAIV.mjs";
import {
  STYLE_PROPERTIES,
  checkColor,
  someString
} from "./chunk-VVXL4NBI.mjs";

// plugin-icons/src/attrs.ts
var RE_NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?:px)?$/i;
var RE_PERCENT = /^(?:\d+(?:\.\d*)?|\.\d+)%$/;
var RE_PATH = /^[MLHVCSQTAZmlhvcsqtaz\d\s,.eE+-]*$/;
var RE_URL = /^url\s*\(/i;
var RE_TRANSFORM = /^\s*(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^()]*)\)\s*,?/;
var RE_LIST_NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
var RE_WSP = /\s*/y;
var TRANSFORM_ARGS = {
  matrix: [6],
  translate: [1, 2],
  scale: [1, 2],
  rotate: [1, 3],
  skewX: [1],
  skewY: [1]
};
var NUMBER_ATTRS = /* @__PURE__ */ new Set([
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "dx",
  "dy",
  "stroke-miterlimit"
]);
var KEYWORDS = {
  "fill-rule": /* @__PURE__ */ new Set(["nonzero", "evenodd"]),
  "clip-rule": /* @__PURE__ */ new Set(["nonzero", "evenodd"]),
  "text-anchor": /* @__PURE__ */ new Set(["start", "middle", "end"]),
  "dominant-baseline": /* @__PURE__ */ new Set(["auto", "middle", "central", "hanging", "alphabetic"])
};
var REFERENCES = /* @__PURE__ */ new Set([
  "clip-path",
  "mask",
  "filter",
  "marker-start",
  "marker-mid",
  "marker-end"
]);
function toNumber(value) {
  const v = value.trim();
  if (!RE_NUMBER.test(v)) return void 0;
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : void 0;
}
var skip = (re, s, at) => {
  re.lastIndex = at;
  return at + (re.exec(s)?.[0].length ?? 0);
};
function numbers(value) {
  const out = [];
  let i = skip(RE_WSP, value, 0);
  while (i < value.length) {
    if (out.length > 0 && value[i] === ",") i = skip(RE_WSP, value, i + 1);
    RE_LIST_NUMBER.lastIndex = i;
    const m = RE_LIST_NUMBER.exec(value);
    if (!m) return void 0;
    const n = Number(m[0]);
    if (!Number.isFinite(n)) return void 0;
    out.push(n);
    i = skip(RE_WSP, value, i + m[0].length);
  }
  return value.trimEnd().endsWith(",") ? void 0 : out;
}
function transform(value) {
  const out = [];
  let rest = value.trim();
  while (rest !== "") {
    const m = RE_TRANSFORM.exec(rest);
    if (!m) return void 0;
    const name = m[1];
    const args = numbers(m[2]);
    if (args === void 0 || !TRANSFORM_ARGS[name].includes(args.length))
      return void 0;
    out.push(`${name}(${args.map(String).join(" ")})`);
    rest = rest.slice(m[0].length).trim();
  }
  return out.length > 0 ? out.join(" ") : void 0;
}
function paint(name, value, report) {
  if (RE_URL.test(value.trim())) {
    report.simplified = true;
    return "currentColor";
  }
  return styled(name, value);
}
function styled(name, value) {
  const checked = checkStyle([`${name}:${value}`]);
  const shape = checked.shape;
  const text = checked.text;
  return shape[name] ?? text[name];
}
function sized(value) {
  const v = value.trim();
  return RE_PERCENT.test(v) ? v : toNumber(v);
}
function attrValue(name, value, report) {
  if (NUMBER_ATTRS.has(name)) return toNumber(value);
  const keywords = Object.hasOwn(KEYWORDS, name) ? KEYWORDS[name] : void 0;
  if (keywords !== void 0) return keywords.has(value.trim()) ? value.trim() : void 0;
  switch (name) {
    case "width":
    case "height":
      return sized(value);
    case "d":
      return RE_PATH.test(value) ? value.trim() : void 0;
    case "points": {
      const list = numbers(value);
      return list === void 0 || list.length < 2 ? void 0 : list.slice(0, list.length & ~1);
    }
    case "transform":
      return transform(value);
    case "fill":
    case "stroke":
      return paint(name, value, report);
    case "color":
      return RE_URL.test(value.trim()) ? void 0 : checkColor(value);
  }
  return STYLE_PROPERTIES.has(name) ? styled(name, value) : void 0;
}
var DRAWING = /* @__PURE__ */ new Set([
  ...NUMBER_ATTRS,
  ...Object.keys(KEYWORDS),
  "width",
  "height",
  "d",
  "points",
  "transform",
  "color"
]);
function readAttr(out, name, value, report) {
  if (name === "display") {
    if (value.trim() === "none") report.hidden = true;
    return;
  }
  if (REFERENCES.has(name)) {
    if (value.trim() !== "none") report.simplified = true;
    return;
  }
  const v = attrValue(name, value, report);
  if (v === void 0) {
    if (DRAWING.has(name) || STYLE_PROPERTIES.has(name)) report.simplified = true;
    return;
  }
  out[name] = v;
}
function readAttrs(raw, report) {
  const out = {};
  for (const [name, value] of raw) if (name !== "style") readAttr(out, name, value, report);
  const style = raw.get("style");
  if (style !== void 0) {
    for (const decl of style.split(";")) {
      const at = decl.indexOf(":");
      if (at < 0) continue;
      const name = decl.slice(0, at).trim().toLowerCase();
      readAttr(out, name, decl.slice(at + 1).replace(/!important/gi, ""), report);
    }
  }
  return out;
}

// plugin-icons/src/body.ts
var SHAPES = /* @__PURE__ */ new Set([
  "g",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text"
]);
var TEXT_TAGS = /* @__PURE__ */ new Set(["text", "tspan"]);
var SILENT = /* @__PURE__ */ new Set(["title", "desc", "metadata"]);
var MAX_DEPTH = 32;
var MAX_OPEN = 256;
var RE_NAME = /[A-Za-z_][\w:.-]*/y;
var RE_SPACE = /\s*/y;
var RE_ATTR_NAME = /[^\s=/>"']+/y;
var RE_UNQUOTED = /[^\s>]+/y;
var RE_INVALID = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f￾￿]|[\ud800-\udfff]/gu;
function decode(text) {
  let out = "";
  let from = 0;
  for (let at = text.indexOf("&"); at !== -1; at = text.indexOf("&", at + 1)) {
    const ref = entityAt(text, at, true);
    if (ref === void 0) continue;
    out += text.slice(from, at) + ref[0];
    from = at + ref[1];
    at = from - 1;
  }
  return (out + text.slice(from)).replace(RE_INVALID, "");
}
function sticky(re, s, at) {
  re.lastIndex = at;
  return re.exec(s)?.[0];
}
var Scan = class {
  constructor(src) {
    this.src = src;
  }
  pos = 0;
  simplified = false;
  root = { tag: "", keep: true, attrs: {}, children: [] };
  stack = [this.root];
  run() {
    const src = this.src;
    while (this.pos < src.length) {
      const lt = src.indexOf("<", this.pos);
      const end = lt === -1 ? src.length : lt;
      if (end > this.pos) this.text(decode(src.slice(this.pos, end)));
      if (lt === -1) break;
      this.pos = lt;
      if (!this.markup()) {
        this.simplified = true;
        break;
      }
    }
    while (this.stack.length > 1) this.pop();
    return this.root.children;
  }
  get top() {
    return this.stack[this.stack.length - 1];
  }
  /** Character data: kept only directly inside a kept `text` or `tspan`. */
  text(content) {
    const top = this.top;
    if (!top.keep || !TEXT_TAGS.has(top.tag) || content === "") return;
    const last = top.children.length - 1;
    if (typeof top.children[last] === "string") top.children[last] += content;
    else top.children.push(content);
  }
  /** Skips past `close` from the current position; false when the body ends first. */
  skipTo(close, from) {
    const at = this.src.indexOf(close, from);
    if (at === -1) return false;
    this.pos = at + close.length;
    return true;
  }
  /** One construct starting at `<`. False when the body ends inside it. */
  markup() {
    const src = this.src;
    const at = this.pos;
    if (src.startsWith("<!--", at)) return this.skipTo("-->", at + 4);
    if (src.startsWith("<![CDATA[", at)) {
      const end = src.indexOf("]]>", at + 9);
      if (end === -1) return false;
      this.text(src.slice(at + 9, end).replace(RE_INVALID, ""));
      this.pos = end + 3;
      return true;
    }
    if (src.startsWith("<!", at) || src.startsWith("<?", at)) return this.skipTo(">", at + 2);
    if (src.startsWith("</", at)) return this.closing(at + 2);
    const name = sticky(RE_NAME, src, at + 1);
    if (name === void 0) {
      this.text("<");
      this.pos = at + 1;
      return true;
    }
    return this.opening(name, at + 1 + name.length);
  }
  closing(from) {
    const name = sticky(RE_NAME, this.src, from) ?? "";
    if (!this.skipTo(">", from)) return false;
    let i = this.stack.length - 1;
    while (i > 0 && this.stack[i].tag !== name) i--;
    if (i > 0) while (this.stack.length > i) this.pop();
    return true;
  }
  opening(tag, from) {
    const raw = this.attributes(from);
    if (raw === void 0) return false;
    if (this.stack.length > MAX_OPEN) {
      this.simplified = true;
      return false;
    }
    const parent = this.top;
    const report = { simplified: false, hidden: false };
    const allowed = parent.keep && this.stack.length <= MAX_DEPTH && (TEXT_TAGS.has(parent.tag) ? tag === "tspan" : SHAPES.has(tag));
    const attrs = allowed ? readAttrs(raw.attrs, report) : {};
    const keep = allowed && !report.hidden;
    if (keep) this.simplified ||= report.simplified;
    else if (parent.keep && !report.hidden && !SILENT.has(tag)) this.simplified = true;
    this.stack.push({ tag, keep, attrs, children: [] });
    if (raw.selfClosing) this.pop();
    return true;
  }
  /** An element's attributes, first of each name; the position ends after the tag. */
  attributes(from) {
    const src = this.src;
    const attrs = /* @__PURE__ */ new Map();
    let i = from;
    for (; ; ) {
      i += (sticky(RE_SPACE, src, i) ?? "").length;
      if (i >= src.length) return void 0;
      if (src[i] === ">" || src.startsWith("/>", i)) {
        this.pos = i + (src[i] === ">" ? 1 : 2);
        return { attrs, selfClosing: src[i] === "/" };
      }
      const name = sticky(RE_ATTR_NAME, src, i);
      if (name === void 0) {
        i++;
        continue;
      }
      i += name.length;
      i += (sticky(RE_SPACE, src, i) ?? "").length;
      let value = "";
      if (src[i] === "=") {
        i += 1 + (sticky(RE_SPACE, src, i + 1) ?? "").length;
        const quote2 = src[i];
        if (quote2 === '"' || quote2 === "'") {
          const end = src.indexOf(quote2, i + 1);
          if (end === -1) return void 0;
          value = src.slice(i + 1, end);
          i = end + 1;
        } else {
          value = sticky(RE_UNQUOTED, src, i) ?? "";
          i += value.length;
        }
      }
      if (!attrs.has(name)) attrs.set(name, decode(value));
    }
  }
  /** Closes the top element, adding it to its parent when it is kept. */
  pop() {
    const frame = this.stack.pop();
    if (!frame.keep) return;
    const node = frame.children.length > 0 ? { tag: frame.tag, attrs: frame.attrs, children: frame.children } : { tag: frame.tag, attrs: frame.attrs };
    this.top.children.push(node);
  }
};
function convertBody(body) {
  const scan = new Scan(body);
  const nodes = scan.run();
  return { nodes, simplified: scan.simplified };
}

// plugin-icons/src/resolve.ts
var DEFAULT_SIZE = 16;
var MAX_CHAIN = 64;
var isObject = (v) => typeof v === "object" && v !== null;
function entry(record, name, key) {
  if (!isObject(record) || !Object.hasOwn(record, name)) return void 0;
  const v = record[name];
  return isObject(v) && typeof v[key] === "string" ? v : void 0;
}
var iconOf = (pack, name) => entry(pack.icons, name, "body");
var aliasOf = (pack, name) => entry(pack.aliases, name, "parent");
var offset = (v) => typeof v === "number" && Number.isFinite(v) ? v : void 0;
var size = (v) => {
  const n = offset(v);
  return n !== void 0 && n > 0 ? n : void 0;
};
var quarterTurns = (v) => Number.isInteger(v) ? v : 0;
function chain(pack, name) {
  const names = [name];
  for (let current = name; iconOf(pack, current) === void 0; ) {
    const parent = aliasOf(pack, current)?.parent;
    if (parent === void 0 || parent === "" || names.includes(parent) || names.length > MAX_CHAIN)
      return void 0;
    names.push(parent);
    current = parent;
  }
  return names;
}
function getIcon(pack, name) {
  const names = chain(pack, name);
  if (names === void 0) return void 0;
  const icon = iconOf(pack, names[names.length - 1]);
  let rotate = 0;
  let hFlip = false;
  let vFlip = false;
  const dims = {};
  for (const n of names) {
    const props = iconOf(pack, n) ?? aliasOf(pack, n);
    rotate = (rotate + quarterTurns(props.rotate)) % 4;
    hFlip = hFlip !== Boolean(props.hFlip);
    vFlip = vFlip !== Boolean(props.vFlip);
    dims.left ??= offset(props.left);
    dims.top ??= offset(props.top);
    dims.width ??= size(props.width);
    dims.height ??= size(props.height);
  }
  return {
    body: icon.body,
    left: dims.left ?? offset(pack.left) ?? 0,
    top: dims.top ?? offset(pack.top) ?? 0,
    width: dims.width ?? size(pack.width) ?? DEFAULT_SIZE,
    height: dims.height ?? size(pack.height) ?? DEFAULT_SIZE,
    rotate,
    hFlip,
    vFlip
  };
}
function iconBox(icon) {
  let { left, top, width, height } = icon;
  let rotation = icon.rotate;
  const transforms = [];
  if (icon.hFlip && icon.vFlip) rotation += 2;
  else if (icon.hFlip || icon.vFlip) {
    transforms.push(
      icon.hFlip ? `translate(${String(width + left)} ${String(0 - top)})` : `translate(${String(0 - left)} ${String(height + top)})`,
      icon.hFlip ? "scale(-1 1)" : "scale(1 -1)"
    );
    left = top = 0;
  }
  rotation = (rotation % 4 + 4) % 4;
  if (rotation === 1) {
    const c = String(height / 2 + top);
    transforms.unshift(`rotate(90 ${c} ${c})`);
  } else if (rotation === 2) {
    transforms.unshift(`rotate(180 ${String(width / 2 + left)} ${String(height / 2 + top)})`);
  } else if (rotation === 3) {
    const c = String(width / 2 + left);
    transforms.unshift(`rotate(-90 ${c} ${c})`);
  }
  if (rotation % 2 === 1) [left, top, width, height] = [top, left, height, width];
  return {
    viewBox: [left, top, width, height],
    transform: transforms.length > 0 ? transforms.join(" ") : void 0
  };
}

// plugin-icons/src/icon.ts
function buildIcon(icon) {
  const { viewBox, transform: transform2 } = iconBox(icon);
  const { nodes, simplified } = convertBody(icon.body);
  return {
    viewBox,
    nodes: transform2 === void 0 || nodes.length === 0 ? nodes : [{ tag: "g", attrs: { transform: transform2 }, children: nodes }],
    simplified
  };
}

// plugin-icons/src/name.ts
function iconName(value, fallbackPrefix) {
  const parts = value.split(":");
  let provider = "";
  if (value.startsWith("@")) {
    if (parts.length < 2 || parts.length > 3) return void 0;
    provider = parts.shift().slice(1);
  }
  if (parts.length > 3) return void 0;
  let prefix;
  let name;
  if (parts.length > 1) {
    name = parts.pop();
    prefix = parts.pop();
  } else {
    const only = parts[0];
    const dash = only.indexOf("-");
    if (dash >= 0) {
      prefix = only.slice(0, dash);
      name = only.slice(dash + 1);
    } else {
      if (fallbackPrefix === void 0 || provider !== "" || only === "") return void 0;
      return fallbackPrefix === "" ? void 0 : { prefix: fallbackPrefix, name: only };
    }
  }
  return prefix !== "" && name !== "" ? { prefix, name } : void 0;
}

// plugin-icons/src/index.ts
var LABEL = /(fa[bdklrs]?):fa-([\w-]+)/;
var LABELS = new RegExp(LABEL.source, "g");
var QUOTE = 60;
var LISTED = 8;
var NOT_A_NAME = "not a pack:name icon name";
var packsByParse = /* @__PURE__ */ new WeakMap();
var builtByPack = /* @__PURE__ */ new WeakMap();
var labelNodes = /* @__PURE__ */ new WeakMap();
var RECOLOUR = "mermaid-label-icon";
function notesOf(scratch) {
  return scratch.icons ??= {
    unresolved: /* @__PURE__ */ new Map(),
    simplified: /* @__PURE__ */ new Set(),
    labels: false,
    glyphs: false
  };
}
var splitIcon = (icon) => typeof icon === "string" ? iconName(icon) : iconName(icon.name, icon.fallbackPrefix);
function packsOf(parse, request) {
  const cached = packsByParse.get(parse);
  if (cached) return cached;
  const found = /* @__PURE__ */ new Set();
  const scan = (text) => {
    for (const m of text.matchAll(LABELS)) found.add(m[1]);
    return false;
  };
  if (request.labels) request.labels().forEach(scan);
  else someString(parse.model, scan);
  for (const icon of request.icons?.() ?? []) {
    const n = splitIcon(icon);
    if (n) found.add(n.prefix);
  }
  packsByParse.set(parse, found);
  return found;
}
var quote = (s) => s.length > QUOTE ? `${s.slice(0, QUOTE)}\u2026` : s;
var isObject2 = (v) => typeof v === "object" && v !== null;
function find(packs, prefix, name) {
  if (!packs) return { why: "no icon packs" };
  const pack = `pack "${quote(prefix)}"`;
  const state = packs.state(prefix);
  if (state === void 0) return { why: `no ${pack} is registered` };
  if (state === "pending") return { pending: true };
  if (state === "failed")
    return { why: `${pack} failed to load (${quote(packs.error(prefix) ?? "its loader failed")})` };
  const data = packs.get(prefix);
  if (!isObject2(data) || !isObject2(data.icons)) return { why: `${pack} is not Iconify JSON` };
  let built = builtByPack.get(data);
  if (!built) builtByPack.set(data, built = /* @__PURE__ */ new Map());
  let icon = built.get(name);
  if (!built.has(name)) {
    const resolved = getIcon(data, name);
    icon = resolved && buildIcon(resolved);
    built.set(name, icon);
  }
  return icon ? { icon } : { why: `${pack} has no icon "${quote(name)}"` };
}
function inLabelText(packs, source) {
  const m = LABEL.exec(source);
  return find(packs, m[1], m[2]);
}
function asGlyph(packs, written, fallbackPrefix) {
  const n = iconName(written, fallbackPrefix);
  return n ? find(packs, n.prefix, n.name) : { why: NOT_A_NAME };
}
function unresolved(notes, written, label2, why) {
  const key = `${label2 ? "l" : "g"}${written}`;
  if (notes.unresolved.has(key)) return;
  notes.unresolved.set(key, `${quote(written)} (${why})`);
  if (label2) notes.labels = true;
  else notes.glyphs = true;
}
function listed(items) {
  const all = [...items];
  const more = all.length - LISTED;
  return all.slice(0, LISTED).join(", ") + (more > 0 ? ` and ${String(more)} more` : "");
}
function warnFor({ warn, scratch }) {
  const notes = scratch.icons;
  if (!notes) return;
  if (notes.unresolved.size > 0) {
    const where = [
      notes.labels ? "labels show them as written" : "",
      // Each diagram draws its own fallback: architecture and treeView v12's `?` square (D505,
      // D702), mindmap the name as written (D286).
      notes.glyphs ? "icons outside labels get the diagram's fallback" : ""
    ].filter(Boolean);
    const said = where.join("; ");
    warn({
      code: "ICON_NOT_RENDERED",
      message: `Icons not rendered: ${listed(notes.unresolved.values())}. ${said[0].toUpperCase()}${said.slice(1)}.`
    });
  }
  if (notes.simplified.size > 0)
    warn({
      code: "ICON_SIMPLIFIED",
      message: `Icons drawn simplified (gradients, masks, references and other parts an icon may not hold are dropped, url() paints become currentColor): ${listed(notes.simplified)}.`
    });
}
var len = (n) => String(Math.round(n * 1e6) / 1e6 || 0);
function placed(nodes, dx, dy, s) {
  const at = dx === 0 && dy === 0 ? "" : `translate(${len(dx)},${len(dy)}) `;
  return { tag: "g", attrs: { transform: `${at}scale(${len(s)})` }, children: nodes };
}
var isCurrent = (paint2) => typeof paint2 === "string" && /^currentColor$/i.test(paint2);
function painted(nodes, paint2) {
  return nodes.map((n) => {
    if (typeof n === "string") return n;
    const attrs = n.attrs && { ...n.attrs };
    if (attrs) {
      for (const key of ["fill", "stroke"]) if (isCurrent(attrs[key])) attrs[key] = paint2;
    }
    return {
      tag: n.tag,
      ...attrs ? { attrs } : {},
      ...n.children ? { children: painted(n.children, paint2) } : {}
    };
  });
}
function inLabel(nodes, clean) {
  return nodes.map((n) => {
    if (typeof n === "string") return n;
    let { attrs } = n;
    let inherit = clean;
    if (attrs?.fill !== void 0) {
      if (clean && isCurrent(attrs.fill)) {
        const { fill: _, ...rest } = attrs;
        attrs = rest;
      } else inherit = false;
    }
    return {
      tag: n.tag,
      ...attrs ? { attrs } : {},
      ...n.children ? { children: inLabel(n.children, inherit) } : {}
    };
  });
}
var paintsCurrent = (nodes) => nodes.some(
  (n) => typeof n !== "string" && (Object.values(n.attrs ?? {}).some(isCurrent) || paintsCurrent(n.children ?? []))
);
function labelNodesOf(icon) {
  let built = labelNodes.get(icon);
  if (!built) {
    const nodes = inLabel(icon.nodes, true);
    labelNodes.set(icon, built = { nodes, current: paintsCurrent(nodes) });
  }
  return built;
}
var STYLE_FILL = /(?:^|;)\s*fill\s*:\s*([^;!]+?)\s*(?:!important\s*)?(?:;|$)/i;
function inheritedFill(tree, node) {
  for (let n = tree.parent(node); n !== void 0; n = tree.parent(n)) {
    const paint2 = STYLE_FILL.exec(tree.getAttr(n, "style") ?? "")?.[1] ?? tree.getAttr(n, "fill");
    if (paint2 !== void 0)
      return paint2 === "none" || /url\(/i.test(paint2) ? void 0 : paint2;
  }
  return void 0;
}
var label = {
  pattern: LABEL,
  box(source, request) {
    const f = inLabelText(request.iconPacks, source);
    const size2 = request.font.size;
    const baseline = 0.875 * size2;
    if ("icon" in f) {
      if (f.icon.simplified) notesOf(request.scratch).simplified.add(quote(source));
      const [left, top, w, h] = f.icon.viewBox;
      const s = size2 / h;
      const { nodes, current } = labelNodesOf(f.icon);
      const node = placed(nodes, -left * s, -top * s, s);
      return {
        width: w * s,
        height: size2,
        baseline,
        node: current ? { ...node, attrs: { class: RECOLOUR, ...node.attrs } } : node
      };
    }
    if ("pending" in f) return { width: size2, height: size2, baseline, node: { tag: "g" } };
    unresolved(notesOf(request.scratch), source, true, f.why);
    return void 0;
  }
};
var icons = {
  kind: "extension",
  id: "icons",
  claims: ["icons"],
  inline: [label],
  glyphs: {
    glyph(written, request) {
      const { size: size2, fallbackPrefix, iconPacks, paint: paint2 } = request;
      if (!(size2 > 0 && Number.isFinite(size2))) return void 0;
      const f = asGlyph(iconPacks, written, fallbackPrefix);
      if ("icon" in f) {
        if (f.icon.simplified) notesOf(request.scratch).simplified.add(quote(written));
        const [left, top, w, h] = f.icon.viewBox;
        const s = size2 / Math.max(w, h);
        const gradient = paint2?.startsWith("url(");
        const g = placed(
          gradient ? painted(f.icon.nodes, paint2) : f.icon.nodes,
          (size2 - w * s) / 2 - left * s,
          (size2 - h * s) / 2 - top * s,
          s
        );
        return paint2 && !gradient ? { ...g, attrs: { ...g.attrs, color: paint2 } } : g;
      }
      if ("pending" in f) return "pending";
      unresolved(notesOf(request.scratch), written, false, f.why);
      return null;
    }
  },
  // A `currentColor` stroke cannot point at the label's fill, so the icon's `color` is set to
  // the fill its label text inherits, once the label is placed in the tree. (With this hook,
  // renders write into the tree backing, whose output is the stream's byte for byte.) Only the
  // class alone marks an icon: a user class of the same name sits beside others (`node …`).
  // The warnings go out here, once the providers have met every icon of the render.
  postRender(tree, ctx) {
    for (const n of tree.find((node, t) => t.getAttr(node, "class") === RECOLOUR)) {
      tree.setAttr(n, "class", void 0);
      tree.setAttr(n, "color", inheritedFill(tree, n));
    }
    if (ctx.inline) warnFor(ctx.inline);
  },
  resources: {
    // Packs are the API object's (D294): it loads each `iconPack` this reports, so this
    // extension provides none and `load` is never called (core requires the three fields).
    provides: [],
    missing(parse, request) {
      if (request.format !== "svg") return [];
      const packs = request.iconPacks;
      return [...packsOf(parse, request)].flatMap((name) => {
        const state = packs.state(name);
        return state === "pending" || state === "failed" ? [{ kind: "iconPack", name }] : [];
      });
    },
    load: () => Promise.resolve()
  }
};
var src_default = icons;
export {
  src_default as default,
  icons
};

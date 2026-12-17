import {
  AstIds,
  RE_ESCAPABLE,
  checkStyle,
  entityAt,
  joinStyle,
  labelSource,
  layoutLabel,
  mdLinkAt
} from "./chunk-DIRDEAIV.mjs";
import {
  ASCII_MAX,
  COLON,
  CR,
  DQUOTE,
  Diagnostics,
  EQUALS,
  HASH,
  HIGH_SURROGATE_FIRST,
  HIGH_SURROGATE_LAST,
  LBRACE,
  LF,
  LOW_SURROGATE_FIRST,
  LOW_SURROGATE_LAST,
  PERCENT,
  RBRACE,
  SEMI,
  checkColor,
  isBlank,
  isDigit,
  isSpace,
  isWord,
  px,
  reducedMotionStyle,
  styleScope,
  styleText,
  themeStyleSheet
} from "./chunk-VVXL4NBI.mjs";

// core/src/text/markdown-warning.ts
var MARKDOWN_NOT_READ = {
  code: "MARKDOWN_NOT_READ",
  message: 'Markdown is read only in "`\u2026`" or with markdownAlwaysOn: true.'
};
var HTML_NOT_RENDERED = {
  code: "HTML_NOT_RENDERED",
  message: "HTML in labels is not rendered without an HTML labels extension (for <img>, set imageLabels: true): tags are shown as written."
};
var RE_PAIR = /\$\$[\s\S]*?\$\$|`[^`]*`|(?<!\w)(\*\*?|__?)[^\s*_][^\n]*?(?<![\s*_])\1(?!\.?\w)/g;
var hasPair = (text) => (text.includes("*") || text.includes("_")) && (text.match(RE_PAIR)?.some((m) => m > "%" && m < "`") ?? false);
var RE_BR = /<br\s*\/?>/iy;
var RE_BR_OR_NL = /<br\s*\/?>|[\r\n]/i;
var RE_NL = /[\r\n]/;
var RE_WORD = /\w/;
var RE_LINK_DEST = /^(?:mailto:\S|[^:/?#\s]+:\/\/)|[./#]/i;
function mathEnd(text, i, ch) {
  if (ch !== "$" || text[i + 1] !== "$") return -1;
  const end = text.indexOf("$$", i + 2);
  return end >= 0 ? end + 2 : -1;
}
function codeEnd(text, i, ch) {
  if (ch !== "`") return -1;
  const end = text.indexOf("`", i + 1);
  return end > i + 1 && !RE_BR_OR_NL.test(text.slice(i + 1, end)) ? end + 1 : -1;
}
function breakEnd(text, i, ch) {
  if (ch === "\r") return i + (text[i + 1] === "\n" ? 2 : 1);
  if (ch !== "<") return -1;
  RE_BR.lastIndex = i;
  return RE_BR.test(text) ? RE_BR.lastIndex : -1;
}
function prepareForLinks(text) {
  let out = "";
  for (let i = 0; i < text.length; ) {
    const ch = text[i];
    if (ch === "\\" && RE_ESCAPABLE.test(text[i + 1] ?? "")) {
      out += ch + text[i + 1];
      i += 2;
      continue;
    }
    const code = codeEnd(text, i, ch);
    if (code > 0) {
      out += text.slice(i, code);
      i = code;
      continue;
    }
    const end = mathEnd(text, i, ch);
    if (end > 0) {
      out += RE_NL.test(text.slice(i, end)) ? "\n" : ".";
      i = end;
      continue;
    }
    const br = breakEnd(text, i, ch);
    if (br > 0) {
      out += "\n";
      i = br;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}
function linkCheckAt(line, i, marks, escapedBang, images) {
  const found = mdLinkAt(line, i, marks);
  if (!found) return i;
  const isImg = line[i - 1] === "!" && !escapedBang;
  const prev = isImg ? line[i - 2] : line[i - 1];
  const wordPrefix = prev !== void 0 && RE_WORD.test(prev);
  const active = isImg ? images : found[0].trim() !== "";
  return !wordPrefix && active && RE_LINK_DEST.test(found[1]) ? -1 : found[3] - 1;
}
var skipCodeSpan = (line, i) => {
  const end = line.indexOf("`", i + 1);
  return end > i + 1 ? end : i;
};
function hasLinkInLine(line, images) {
  if (!line.includes("](")) return false;
  const marks = {};
  let escaped = -1;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "\\" && RE_ESCAPABLE.test(line[i + 1] ?? "")) escaped = ++i;
    else if (ch === "`") i = skipCodeSpan(line, i);
    else if (ch === "[") {
      const next = linkCheckAt(line, i, marks, escaped === i - 1, images);
      if (next < 0) return true;
      i = next;
    }
  }
  return false;
}
var hasLink = (raw, images) => raw.includes("](") && prepareForLinks(raw).split("\n").some((line) => hasLinkInLine(line, images));
var hasMarkdown = (text, images) => hasPair(text) || hasLink(text, images);
var HTML_ONLY_TAGS = new Set(
  "blockquote button code dd div dl dt font form h1 h2 h3 h4 h5 h6 header hr iframe input kbd label li main mark nav ol p pre script section small span style svg table tbody td th thead tr ul".split(
    " "
  )
);
var RE_HTML = /\$\$[\s\S]*?\$\$|`[^`\r\n]*`|(?<!<)<(\/?)([a-z][a-z0-9]*)(?=[\s/>])([^<>]*)>/gi;
var RE_HTML_MD = /\\[!-/:-@[-`{-~]|\$\$[\s\S]*?\$\$|`[^`\r\n]*`|(?<!<)<(\/?)([a-z][a-z0-9]*)(?=[\s/>])([^<>]*)>/gi;
function linkMetaToken(line, i, marks) {
  const ch = line[i];
  if (ch === "\\" && RE_ESCAPABLE.test(line[i + 1] ?? "")) return [line.slice(i, i + 2), i + 2];
  if (ch === "`") {
    const end = skipCodeSpan(line, i);
    return [line.slice(i, end + 1), end + 1];
  }
  if (ch === "$") {
    const end = mathEnd(line, i, ch);
    return end > 0 ? [line.slice(i, end), end] : void 0;
  }
  if (ch === "[") {
    const found = mdLinkAt(line, i, marks);
    return found ? [found[0], found[3]] : void 0;
  }
  return void 0;
}
function stripMdLinkMetaLine(line) {
  if (!line.includes("](")) return line;
  const marks = {};
  let out = "";
  for (let i = 0; i < line.length; ) {
    const tok = linkMetaToken(line, i, marks);
    if (tok) {
      out += tok[0];
      i = tok[1];
    } else {
      out += line[i++];
    }
  }
  return out;
}
var stripMdLinkMeta = (text) => text.split("\n").map(stripMdLinkMetaLine).join("\n");
function hasHtmlOnlyTag(text, markdown, images) {
  if (!text.includes("<") || !text.includes(">")) return false;
  const scan = markdown && text.includes("](") ? stripMdLinkMeta(text) : text;
  const re = markdown ? RE_HTML_MD : RE_HTML;
  re.lastIndex = 0;
  for (let m = re.exec(scan); m; m = re.exec(scan)) {
    const name = m[2];
    if (name === void 0) continue;
    const tag = name.toLowerCase();
    if (tag === "img" ? images : !HTML_ONLY_TAGS.has(tag)) continue;
    if (!m[1] && m[3] === "" && name !== tag && name !== name.toUpperCase()) continue;
    return true;
  }
  return false;
}
function readLabel(label, options, ctx) {
  const source = labelSource(label, options, ctx.config);
  const images = ctx.config.imageLabels === true;
  const warn = ctx.inline?.warn ?? ctx.warn;
  if (source.markup === "plain" && hasMarkdown(source.text, images)) warn(MARKDOWN_NOT_READ);
  if (!ctx.inline?.boxer && !ctx.inline?.link?.ascii && hasHtmlOnlyTag(source.text, source.markup === "markdown", images)) {
    warn(HTML_NOT_RENDERED);
  }
  return source;
}

// core/src/text/tags-only.ts
var tagsOnly = (inline) => inline && { ...inline, extract: () => void 0, image: void 0, link: void 0 };

// shared/src/svg/document.ts
function textElement(w, tag, text, id) {
  w.open(tag, id === void 0 ? void 0 : { id });
  w.text(text);
  w.close();
}
function writeRootStyle(w, auto, reduced, scope) {
  if (!scope) return;
  if (auto) w.styleSheet(themeStyleSheet(scope, auto.light, auto.dark, reduced));
  else if (reduced) w.styleSheet(reducedMotionStyle(scope));
}
function openSvgRoot(w, ctx, o) {
  const { theme } = ctx;
  const prefix = () => ctx.idPrefix ?? "mermaid";
  const b = o.viewBox;
  const up = (n) => Math.max(1, Math.ceil(n));
  const viewBox = "width" in b ? [b.x ?? 0, b.y ?? 0, up(b.width), up(b.height)] : b;
  const width = viewBox[2];
  const auto = theme.autoDeclarations();
  const reduced = Boolean(o.reducedMotion);
  const scope = auto || reduced ? styleScope(prefix()) : void 0;
  const { maxWidth } = o;
  const title = o.title?.trim();
  const desc = o.desc?.trim();
  const space = o.name.indexOf(" ");
  w.open("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    id: ctx.rootId,
    class: `mermaid mermaid-${o.name}`,
    viewBox,
    width: maxWidth ? "100%" : width,
    height: maxWidth ? void 0 : viewBox[3],
    role: "img",
    "aria-roledescription": o.roleDescription ?? (space < 0 ? o.name : o.name.slice(0, space)),
    "aria-labelledby": title ? `${prefix()}-title` : void 0,
    "aria-describedby": desc ? `${prefix()}-desc` : void 0,
    "data-mermaid-version": ctx.version ?? "13",
    "data-p": scope,
    style: styleText(maxWidth ? { "max-width": px(width) } : {}, theme.rootStyleText()),
    ...o.attrs
  });
  writeRootStyle(w, auto, reduced, scope);
  if (title) textElement(w, "title", title, `${prefix()}-title`);
  if (desc) textElement(w, "desc", desc, `${prefix()}-desc`);
}
function cls(names) {
  let out = "";
  for (const n of names) {
    const c = n.replace(/[^\w-]/g, "");
    if (c) out += " " + c;
  }
  return out;
}
var clickCursor = (classes) => classes.includes("clickable") ? "pointer" : void 0;
var fixedPaint = (c) => checkColor(c);
var centreX = (r) => r.x + r.width / 2;
var centreY = (r) => r.y + r.height / 2;
function paletteSlots(theme, fillBy = "order") {
  const border = theme.palette("borderColorArray");
  const bkg = theme.palette("bkgColorArray");
  return (order) => {
    if (border.length === 0) return void 0;
    const slot = order % border.length;
    return {
      id: `color-${slot}`,
      stroke: border[slot],
      fill: bkg.length > 0 ? bkg[(fillBy === "slot" ? slot : order) % bkg.length] : void 0
    };
  };
}
var EMPTY_STYLE = checkStyle([]);
function styleCache(classDefs, warn, base = []) {
  const styles = /* @__PURE__ */ new Map();
  const hasBase = base.length > 0;
  const hasDefs = classDefs.size > 0;
  const add = (decls, name) => {
    const def = classDefs.get(name);
    if (!def) return;
    for (const s of joinStyle(def)) decls.push(s.trim());
  };
  return (classes, own) => {
    const hasOwn = own !== void 0 && own.length > 0;
    if (!hasBase && !hasOwn && (!hasDefs || classes.length === 0)) return EMPTY_STYLE;
    const decls = [];
    if (hasBase) for (const name of base) add(decls, name);
    if (hasDefs) for (const name of classes) add(decls, name);
    if (hasOwn) for (const s of joinStyle(own)) decls.push(s.trim());
    if (decls.length === 0) return EMPTY_STYLE;
    const key = decls.join(";");
    let style = styles.get(key);
    if (!style) styles.set(key, style = checkStyle(decls, warn, true));
    return style;
  };
}
var ANIMATED_DASH = "9,5";
function animateEdge(w, edge) {
  if (!edge.animate && edge.animation === void 0) return false;
  w.leaf("animate", {
    attributeName: "stroke-dashoffset",
    from: 900,
    to: 0,
    dur: edge.animation === "slow" ? 50 : 20,
    repeatCount: "indefinite"
  });
  return true;
}
function placeTitle(text, width, topMargin, ctx, size) {
  const t = text?.trim();
  if (!t) return void 0;
  const font = { family: ctx.theme.value("fontFamily"), size, weight: 400 };
  const source = readLabel(t, void 0, ctx);
  const label = layoutLabel(source.text, font, Infinity, ctx.measurer, {
    ...source,
    inline: tagsOnly(ctx.inline)
  });
  return titleAt(label, width, topMargin);
}
function titleAt(label, width, topMargin) {
  return { label, x: width / 2, y: label.height / 2 - topMargin - label.baseline };
}
function titledViewBox(box, title, pad) {
  if (!title) return { width: box.width, height: box.height };
  const half = title.label.width / 2;
  const x0 = Math.floor(Math.min(0, title.x - half - pad));
  const y0 = Math.floor(Math.min(0, title.y - title.label.height / 2 - pad));
  const x1 = Math.ceil(Math.max(Math.max(1, Math.ceil(box.width)), title.x + half + pad));
  return [x0, y0, x1 - x0, Math.max(1, Math.ceil(box.height)) - y0];
}

// core/src/parser-kit/tokens.ts
var Kind = {
  /** End of input. Every stream ends with exactly one, zero-width at `source.length`. */
  EOF: 0,
  /** A line break: `\n`, `\r\n` or `\r` (one token, the source is never normalised). */
  Newline: 1,
  /** `%% …` comment. Trivia: lexers emit it, parsers skip it. */
  Comment: 2,
  /** `%%{ … }%%` directive, left in place and skipped as trivia. */
  Directive: 3,
  /** Blanks between tokens, when a lexer chooses to keep them. Trivia. */
  Space: 4,
  /** Input the lexer could not match. The parser reports it. */
  Error: 5
};
var FIRST_DIAGRAM_KIND = 16;
function tokenText(tokens, i) {
  return tokens.source.slice(tokens.start[i] ?? 0, tokens.end[i] ?? 0);
}
var TokenWriter = class {
  kind;
  start;
  end;
  n = 0;
  /** `capacity` is a guess at the token count; the arrays grow past it. */
  constructor(capacity = 16) {
    const size = Math.max(4, capacity | 0);
    this.kind = new Uint16Array(size);
    this.start = new Uint32Array(size);
    this.end = new Uint32Array(size);
  }
  push(kind, start, end) {
    if (this.n === this.kind.length) this.grow();
    this.kind[this.n] = kind;
    this.start[this.n] = start;
    this.end[this.n] = end;
    this.n++;
  }
  /** Append the EOF token at `source.length` and return the finished stream. */
  finish(source) {
    this.push(Kind.EOF, source.length, source.length);
    const n = this.n;
    return {
      // Copies: a view of a small on-heap array moves its buffer off the heap, which costs more.
      kind: this.kind.slice(0, n),
      start: this.start.slice(0, n),
      end: this.end.slice(0, n),
      source,
      length: n
    };
  }
  grow() {
    const size = this.kind.length * 2;
    const kind = new Uint16Array(size);
    kind.set(this.kind);
    this.kind = kind;
    const start = new Uint32Array(size);
    start.set(this.start);
    this.start = start;
    const end = new Uint32Array(size);
    end.set(this.end);
    this.end = end;
  }
};

// core/src/parser-kit/unicode-table.ts
var UNICODE_LETTERS = "4q 0 b 0 5 0 6 m 2 u 2 cp 5 b f 4 8 0 2 0 3m 4 2 1 3 3 9 0 2 2 2 0 2 j 2 2a 2 3u 9 4d a 11 3 0 8 12 21 q 6 2 1a 16 10 1 2 2q 2 0 g 1 8 1 b 2 3 0 h 0 2 t u 2g c 0 p w a 1 5 0 6 l 5 0 a 0 4 0 o o 20 0 2 a 2g 1h 4 0 j 0 8 9 g 6 2 6 6 7 3 1 3 l 2 6 2 0 4 3 4 0 h 0 e 1 2 2 f 1 k 5 5 1 3 l 2 6 2 1 2 1 2 1 w 3 2 0 k 2 h 8 2 2 2 l 2 6 2 1 2 4 4 0 j 0 g 1 10 7 3 1 3 l 2 6 2 1 2 4 4 0 v 1 2 2 g 0 i 0 2 5 4 2 2 3 4 1 2 0 2 1 4 1 4 2 4 b n 0 1h 7 2 2 2 m 2 9 2 4 4 0 r 1 7 1 10 7 2 2 2 m 2 9 2 4 4 0 x 0 2 1 g 1 j 7 2 2 2 14 3 0 h 0 i 1 p 5 6 h 4 n 2 8 2 0 3 6 1n 1b 2 1 d 6 1n 1 2 0 3 1 2 0 3 0 7 3 2 6 2 2 2 0 2 0 3 1 2 3 2 1 a 0 3 4 2 0 m 3 x 0 1s 7 2 z s 4 38 16 l 0 h 5 5 3 4 0 4 1 8 2 5 c d 0 i 11 2 0 6 0 3 16 2 98 2 3 3 6 2 0 2 3 3 14 2 3 3 w 2 3 3 6 2 0 2 3 3 e 2 1k 2 3 3 1u 12 f h 2c d h7 3 g 2 p 6 22 m c 2 3 f h f h f c 2 2 g 1f 10 0 5 0 1w 2f 9 14 2 0 6 1x b s 1g t 3 4 c 17 m 6 1l m a 1g 2b 0 2m 1a i 6 1k t e 1 b 17 r z 16 2 b z 30 3 2 3 4 1 a 5b 1t 7p 3 5 3 11 3 5 3 7 2 0 2 0 2 0 2 u 3 1g 2 6 2 0 4 2 2 6 4 3 3 5 5 c 6 2 2 6 39 0 e 0 h c 2u 0 5 0 3 9 2 0 4 4 7 0 2 0 2 0 2 3 2 a 3 3 6 4 5 0 1h 1 22k 1a 2 1a 2 3o 7 3 4 1 d 11 2 0 6 0 3 1j 8 0 h m a 6 2 6 2 6 2 6 2 6 2 6 2 6 2 6 29 0 d2 1 17 4 6 1 5 2d 7 2 2 2h 2 3 6 14 4 2l i q 1i f e9 52t 23 g5o 1g wc 1w 19 3 7g 4 f b 1 l 1a h o 9 1x 1e 8 3 2u 3 3 2 3 d a 26 9 2 2 2 3 2 m u 1f f 1d 1r 5 4 0 f r b m q s 8 1a t 0 1d 14 o 2 2 7 l m 4 0 6 1b 2 0 4 1 3 4 3 0 2 0 p 2 3 a 8 2 d 5 3 5 3 5 a 6 2 6 42 y u 8mb d m 5 1c 6it a5 3 2x 13 6 d 4 6 0 2 9 2 c 2 4 2 0 2 1 2 1 2 2z y a2 j 1r 3 1h 15 b 39 4 2 3q 11 p 7 p c 2g 4 5 3 5 3 5 3 2";

// core/src/parser-kit/chars.ts
function charTable(...classes) {
  const table = new Uint8Array(128);
  for (const [flag, chars] of classes) {
    for (let i = 0; i < chars.length; i++) {
      const c = chars.charCodeAt(i);
      if (c > ASCII_MAX) throw new RangeError(`charTable: non-ASCII character ${chars[i]}`);
      table[c] = (table[c] ?? 0) | flag;
    }
  }
  return table;
}
function hasClass(table, code, flags) {
  return code < 128 && ((table[code] ?? 0) & flags) !== 0;
}
function isLineEnd(c) {
  return c === 10 || c === 13 || c === 8232 || c === 8233;
}
function isHex(c) {
  return isDigit(c) || c >= 65 && c <= 70 || c >= 97 && c <= 102;
}
var LETTERS = /* @__PURE__ */ unpack(UNICODE_LETTERS);
function unpack(packed) {
  const parts = packed.split(" ");
  const out = new Uint16Array(parts.length);
  let prev = 0;
  for (let i = 0; i < parts.length; i += 2) {
    const start = prev + parseInt(parts[i] ?? "", 36);
    prev = start + parseInt(parts[i + 1] ?? "", 36);
    out[i] = start;
    out[i + 1] = prev;
  }
  return out;
}
function isUnicodeLetter(c) {
  if (!(c >= 170 && c <= 65500)) return false;
  let lo = 0;
  let hi = (LETTERS.length >> 1) - 1;
  while (lo <= hi) {
    const mid = lo + hi >> 1;
    if (c < (LETTERS[mid * 2] ?? 0)) hi = mid - 1;
    else if (c > (LETTERS[mid * 2 + 1] ?? 0)) lo = mid + 1;
    else return true;
  }
  return false;
}
function codePointEnd(text, i) {
  const hi = text.charCodeAt(i);
  if (hi < HIGH_SURROGATE_FIRST || hi > HIGH_SURROGATE_LAST) return i + 1;
  const lo = text.charCodeAt(i + 1);
  return lo >= LOW_SURROGATE_FIRST && lo <= LOW_SURROGATE_LAST ? i + 2 : i + 1;
}

// core/src/parser-kit/embed-block.ts
function openerBrace(text, p, end) {
  if (!text.startsWith("mermaid", p) || !isBlank(text.charCodeAt(p + 7))) return -1;
  let last = end - 1;
  while (last > p + 7 && isBlank(text.charCodeAt(last))) last--;
  if (text.charCodeAt(last) !== LBRACE) return -1;
  let id = p + 7;
  while (id < last && isBlank(text.charCodeAt(id))) id++;
  return id === last ? -1 : last;
}
function endsInBrace(text, a, e, space = isBlank) {
  let quoted = false;
  let last = -1;
  let lastQuoted = false;
  for (let j = a; j < e; j++) {
    const c = text.charCodeAt(j);
    if (c === DQUOTE) quoted = !quoted;
    if (!space(c)) {
      last = c;
      lastQuoted = quoted;
    }
  }
  return last === LBRACE && !lastQuoted;
}
function closingLine(text, s, end, space) {
  let depth = 1;
  for (let line = s; line < end; ) {
    let e = line;
    while (e < end && text.charCodeAt(e) !== LF && text.charCodeAt(e) !== CR) e++;
    let a = line;
    while (a < e && isBlank(text.charCodeAt(a))) a++;
    if (text.charCodeAt(a) === RBRACE && --depth === 0) return line;
    if (endsInBrace(text, a, e, space)) depth++;
    line = e + (text.charCodeAt(e) === CR && text.charCodeAt(e + 1) === LF ? 2 : 1);
  }
  return -1;
}

// core/src/parser-kit/expected.ts
var MAX_EXPECTED = 5;
var ExpectedTable = class {
  byKind = /* @__PURE__ */ new Map();
  groups;
  constructor(groups) {
    this.groups = groups.map(([name]) => name);
    groups.forEach(([, kinds], i) => {
      for (const k of kinds) if (!this.byKind.has(k)) this.byKind.set(k, i);
    });
  }
  /** Human names for `kinds`, deduplicated, in table order, at most {@link MAX_EXPECTED}. */
  names(kinds) {
    const hit = /* @__PURE__ */ new Set();
    for (const k of kinds) {
      const g = this.byKind.get(k);
      if (g !== void 0) hit.add(g);
    }
    return [...hit].sort((a, b) => a - b).slice(0, MAX_EXPECTED).map((g) => this.groups[g] ?? "");
  }
  /** Human name of one kind, for "got …"; `unexpected text` when it is not in the table. */
  name(kind) {
    const g = this.byKind.get(kind);
    return g === void 0 ? "unexpected text" : this.groups[g] ?? "";
  }
};

// core/src/parser-kit/cursor.ts
function kindSet(...kinds) {
  const set = new Uint8Array(Math.max(0, ...kinds) + 1);
  for (const k of kinds) set[k] = 1;
  return set;
}
function inKindSet(set, kind) {
  return set[kind] === 1;
}
var TRIVIA = /* @__PURE__ */ kindSet(Kind.Comment, Kind.Directive, Kind.Space);
var TokenCursor = class {
  constructor(tokens, trivia = TRIVIA) {
    this.tokens = tokens;
    this.trivia = trivia;
    this.pos = this.skip(0);
  }
  /** Index of the current token in {@link tokens}. */
  pos;
  skip(i) {
    const last = this.tokens.length - 1;
    while (i < last && this.trivia[this.tokens.kind[i] ?? 0] === 1) i++;
    return Math.min(i, last);
  }
  get kind() {
    return this.tokens.kind[this.pos] ?? Kind.EOF;
  }
  get text() {
    return tokenText(this.tokens, this.pos);
  }
  get start() {
    return this.tokens.start[this.pos] ?? 0;
  }
  get end() {
    return this.tokens.end[this.pos] ?? 0;
  }
  get range() {
    return { start: this.start, end: this.end };
  }
  /** Kind of the significant token after the current one. */
  peek() {
    return this.tokens.kind[this.skip(this.pos + 1)] ?? Kind.EOF;
  }
  /** Move to the next significant token (stays on EOF). Returns the index moved from. */
  next() {
    const from = this.pos;
    this.pos = this.skip(from + 1);
    return from;
  }
  /** Whether the significant token after the current one has `kind`. */
  peekAt(kind) {
    return this.peek() === kind;
  }
  at(kind) {
    return this.kind === kind;
  }
  /** Consume the current token if it has `kind`. */
  eat(kind) {
    if (this.kind !== kind) return false;
    this.next();
    return true;
  }
  /**
   * Tell a probe what the parser would accept here without testing each kind, e.g. what may
   * start a statement where a loop stops at the end of the text. Does nothing without one.
   */
  tested(_kinds) {
  }
  /** Recovery starts (called by `syncTo`). Does nothing without a probe. */
  recovering() {
  }
};
var ProbeCursor = class extends TokenCursor {
  constructor(tokens, probe, trivia = TRIVIA) {
    super(tokens, trivia);
    this.probe = probe;
    probe.trivia(tokens);
    this.target = probe.targetIn(tokens, 0, trivia);
  }
  /** Index of the probed token in the stream; -1 when there is none. */
  target;
  record(at, kinds) {
    if (at === this.target) this.probe.tested(kinds, this.tokens.start[at] ?? 0);
  }
  peekAt(kind) {
    this.record(this.skip(this.pos + 1), kind);
    return super.peekAt(kind);
  }
  at(kind) {
    this.record(this.pos, kind);
    return super.at(kind);
  }
  eat(kind) {
    this.record(this.pos, kind);
    return super.eat(kind);
  }
  tested(kinds) {
    this.record(this.pos, kinds);
  }
  recovering() {
    this.probe.freeze();
  }
};

// core/src/parser-kit/probe.ts
var isBlankOrLineEnd = (c) => isSpace(c) || isLineEnd(c);
var NO_KINDS = /* @__PURE__ */ new Uint8Array(0);
var Probe = class {
  /** `follow`: the diagram's kinds the cursor follows rather than extends (punctuation). */
  constructor(source, offset, follow = NO_KINDS) {
    this.source = source;
    this.follow = follow;
    let o = 0;
    if (Number.isFinite(offset)) o = Math.trunc(offset);
    else if (offset > 0) o = source.length;
    this.offset = Math.max(0, Math.min(o, source.length));
  }
  offset;
  /** Set by the lexer through {@link lexed}. */
  mode = "";
  kinds = [];
  start = -1;
  frozen = false;
  modeSet = false;
  off = false;
  // The probed index of the last view asked about. Views are immutable arrays made once per
  // lex, so the view object and its start offset identify the answer.
  view;
  viewFrom = -1;
  target = -1;
  follows(kind) {
    return kind === Kind.Newline || kind === Kind.Space || this.follow[kind] === 1;
  }
  /** Whether a token is the probed token or after it, before words are joined. */
  covers(start, end, kind) {
    const o = this.offset;
    if (end < o || start === end) return end >= o;
    const follows = this.follows(kind);
    let text = end;
    while (text > start && isBlankOrLineEnd(this.source.charCodeAt(text - 1))) text--;
    if (text > start) {
      if (text < o) return false;
      if (text === o) return !follows;
    } else if (end === o) return !follows;
    if (follows) {
      for (let i = start; i < o; i++) if (isLineEnd(this.source.charCodeAt(i))) return false;
    }
    return true;
  }
  /** Whether `[from, to)` holds a line break, or ends with a blank. */
  blankIn(from, to) {
    if (to > from && isBlankOrLineEnd(this.source.charCodeAt(to - 1))) return true;
    for (let i = from; i < to; i++) if (isLineEnd(this.source.charCodeAt(i))) return true;
    return false;
  }
  /**
   * Index of the probed token in `view`, or -1. `from` is the source offset the view was lexed
   * from (a view lexed again mid-document holds no token before it); tokens of a kind in
   * `trivia` are skipped.
   */
  targetIn(view, from = 0, trivia = NO_KINDS) {
    if (view === this.view && from === this.viewFrom) return this.target;
    this.view = view;
    this.viewFrom = from;
    this.target = -1;
    if (from > this.offset) return -1;
    const { kind, start, end } = view;
    let t = 0;
    while (t < view.length && (trivia[kind[t] ?? 0] === 1 || !this.covers(start[t] ?? 0, end[t] ?? 0, kind[t] ?? 0))) {
      t++;
    }
    if (t === view.length) return -1;
    const word = (j) => (start[j] ?? 0) < (end[j] ?? 0) && !this.follows(kind[j] ?? 0);
    if (word(t)) {
      for (let p = t - 1; p >= 0 && trivia[kind[p] ?? 0] !== 1; p--) {
        const s = start[t] ?? 0;
        if (!word(p) || end[p] !== s || isSpace(this.source.charCodeAt(s))) break;
        if (this.blankIn(start[p] ?? 0, s)) break;
        t = p;
      }
    }
    this.target = t;
    return t;
  }
  /** Whether token `i` of `view` is the probed token (see {@link targetIn}). */
  isAt(view, i, from = 0) {
    return i === this.targetIn(view, from);
  }
  /**
   * The offset is not in code (`mode`: `comment`, `directive`, `frontMatter`): nothing is
   * recorded and the lexer's mode is not taken.
   */
  outside(mode) {
    this.off = true;
    this.mode = mode;
    this.modeSet = true;
  }
  /** {@link outside} when the offset is inside a comment or directive token of `tokens`. */
  trivia(tokens) {
    const o = this.offset;
    for (let j = 0; j < tokens.length; j++) {
      const k = tokens.kind[j];
      if (k !== Kind.Comment && k !== Kind.Directive) continue;
      const end = tokens.end[j] ?? 0;
      const inside = o < end || o === end && !isLineEnd(this.source.charCodeAt(end - 1));
      if ((tokens.start[j] ?? 0) < o && inside) {
        this.outside(k === Kind.Comment ? "comment" : "directive");
        return;
      }
    }
  }
  /** The parser tests the probed token, which starts at `start`, for `kinds`. */
  tested(kinds, start) {
    if (this.frozen || this.off) return;
    if (this.start < 0) this.start = start;
    if (typeof kinds === "number") {
      if (!this.kinds.includes(kinds)) this.kinds.push(kinds);
      return;
    }
    for (const k of kinds) if (!this.kinds.includes(k)) this.kinds.push(k);
  }
  /**
   * The parser recovers from an error. Once the probed token has been tested, later tests of
   * it come from recovery and are not expectations, so recording stops. With `always`, it
   * stops even if the token was never tested: recovery went past it.
   */
  freeze(always = false) {
    if (always || this.start >= 0) this.frozen = true;
  }
  /** Forget what was recorded: the parser lexes the text around the offset again. */
  reset() {
    this.kinds = [];
    this.start = -1;
    this.frozen = false;
    if (!this.off) this.modeSet = false;
  }
  /**
   * The lexer read source `[start, end)` in `mode`. Call it for each step in order, then once
   * with the mode it ends in, at the end of the text. The mode at the offset is that of the
   * step whose text holds it, else of the first step at or after it.
   */
  lexed(start, end, mode) {
    if (this.modeSet) return;
    const o = this.offset;
    if (start >= o || end > o) {
      this.mode = mode;
      this.modeSet = true;
    }
  }
  result() {
    const o = this.offset;
    let start = this.start >= 0 && this.start < o ? this.start : o;
    while (start < o && isSpace(this.source.charCodeAt(start))) start++;
    return { offset: o, expected: [...this.kinds], mode: this.mode, prefix: { start, end: o } };
  }
};

// core/src/parser-kit/recovery.ts
function syncTo(cursor, boundaries) {
  cursor.recovering();
  const start = cursor.start;
  let end = start;
  while (cursor.kind !== Kind.EOF && boundaries[cursor.kind] !== 1) {
    end = cursor.end;
    cursor.next();
  }
  return { start, end };
}

// core/src/parser-kit/view.ts
function significantTokens(stream, trivia = TRIVIA) {
  let count = 0;
  for (let j = 0; j < stream.length; j++) if (trivia[stream.kind[j] ?? Kind.EOF] === 1) count++;
  if (count === 0) return stream;
  const n = stream.length - count;
  const kind = new Uint16Array(n);
  const start = new Uint32Array(n);
  const end = new Uint32Array(n);
  let o = 0;
  for (let j = 0; j < stream.length; j++) {
    const k = stream.kind[j] ?? Kind.EOF;
    if (trivia[k] === 1) continue;
    kind[o] = k;
    start[o] = stream.start[j] ?? 0;
    end[o] = stream.end[j] ?? 0;
    o++;
  }
  return { kind, start, end, length: n };
}
function skipTo(view, i, boundaries) {
  let j = i;
  while (j < view.length && boundaries[view.kind[j] ?? Kind.EOF] !== 1) j++;
  return j;
}

// core/src/parser-kit/result.ts
var NO_SPAN = Object.freeze({
  kind: "",
  range: Object.freeze({ start: 0, end: 0 })
});
var ParseState = class {
  diagnostics = new Diagnostics();
  symbols = [];
  statements = [];
  ids = new AstIds();
  /** A lean parse: build no AST, record no symbols or statements. */
  lean;
  /** Whether the model gets its AST ids: in a full parse always, in a lean one when asked. */
  astIds;
  open = [];
  constructor(options) {
    this.lean = options?.lean === true;
    this.astIds = !this.lean || options?.astIds === true;
  }
  /** Record an identifier occurrence. */
  symbol(name, kind, range, role) {
    if (!this.lean) this.symbols.push({ name, kind, range, role });
  }
  place(span) {
    const parent = this.open[this.open.length - 1];
    if (parent) (parent.children ??= []).push(span);
    else this.statements.push(span);
    return span;
  }
  /** Record a complete statement, inside the innermost open block if any. */
  statement(kind, range) {
    return this.lean ? NO_SPAN : this.place({ kind, range });
  }
  /** Open a block statement at `start`; statements recorded until its end nest under it. */
  beginStatement(kind, start) {
    if (this.lean) return NO_SPAN;
    const span = this.place({ kind, range: { start, end: start } });
    this.open.push(span);
    return span;
  }
  /** Close `span` (and any block left open inside it) at `end`. */
  endStatement(span, end) {
    const i = this.open.lastIndexOf(span);
    if (i < 0) return;
    for (const s of this.open.splice(i)) s.range.end = end;
  }
  /**
   * Assemble the {@link ParseResult}; the token stream is included only on request, the probe
   * result when the parse had a probe.
   */
  result(model, ast, tokens, options, probe) {
    const out = {
      model,
      ast,
      diagnostics: this.diagnostics.list,
      symbols: this.symbols,
      statements: this.statements
    };
    if (options?.keepTokens) out.tokens = tokens;
    if (probe) out.probe = probe.result();
    return out;
  }
  /** Assemble the {@link LeanParseResult} of a lean parse. */
  leanResult(model) {
    return { lean: true, model, diagnostics: this.diagnostics.list };
  }
};

// core/src/parser-kit/source-view.ts
var QUOTE = 1;
var DROP = 2;
var isNl = (c) => c === 10 || c === 13;
function sourceView(src, from, directives, options = {}) {
  let mask;
  const mark = (i, bit) => {
    mask ??= new Uint8Array(src.length);
    mask[i] = (mask[i] ?? 0) | bit;
  };
  if (options.tagQuotes !== false) markTagQuotes(src, from, mark);
  const removed = holes(src, from, directives);
  if (options.styleSemicolons !== false && mayDropSemicolons(src, from, removed.length > 0)) {
    const pre = cut(src, removed);
    const at = pre.runs ? new SourceOffsets(pre.runs) : void 0;
    markDroppedSemicolons(
      pre.text,
      from,
      (i) => at ? at.source(i) : i,
      mark,
      () => mask
    );
  }
  const m = mask;
  if (m) {
    const spans = removed.length;
    let k = 0;
    for (let i = from; i < m.length; i++) {
      if (!((m[i] ?? 0) & DROP)) continue;
      while (k < spans && (removed[k]?.end ?? 0) <= i) k++;
      const h = k < spans ? removed[k] : void 0;
      if (!h || h.start > i) removed.push({ start: i, end: i + 1, kind: "drop" });
    }
    removed.sort((a, b) => a.start - b.start);
  }
  return {
    mask,
    holes: removed,
    ...cut(src, removed),
    braceNewline: options.braceNewline === true
  };
}
function cut(src, removed) {
  if (removed.length === 0) return { text: src, runs: void 0 };
  const parts = [];
  const runs = new Uint32Array(2 * removed.length + 2);
  let n = 0;
  let length = 0;
  let at = 0;
  const keep = (to) => {
    if (to <= at) return;
    parts.push(src.slice(at, to));
    runs[n++] = length;
    runs[n++] = at;
    length += to - at;
  };
  for (const h of removed) {
    keep(h.start);
    if (h.end > at) at = h.end;
  }
  keep(src.length);
  if (n === 0) n = 2;
  return { text: parts.join(""), runs: runs.subarray(0, n) };
}
var SourceOffsets = class {
  constructor(runs, near = 0) {
    this.runs = runs;
    this.last = (runs.length >> 1) - 1;
    let hi = this.last;
    while (this.k < hi) {
      const mid = this.k + hi + 1 >> 1;
      if ((runs[2 * mid] ?? 0) <= near) this.k = mid;
      else hi = mid - 1;
    }
  }
  k = 0;
  last;
  /** The source offset of `text[i]`. */
  source(i) {
    const r = this.runs;
    let k = this.k;
    while (k < this.last && (r[2 * k + 2] ?? 0) <= i) k++;
    while (k > 0 && (r[2 * k] ?? 0) > i) k--;
    this.k = k;
    return (r[2 * k + 1] ?? 0) + i - (r[2 * k] ?? 0);
  }
};
function markTagQuotes(src, from, mark) {
  let gt = -1;
  let i = src.indexOf("<", from);
  while (i !== -1 && i + 1 < src.length) {
    if (!isWord(src.charCodeAt(i + 1))) {
      i = src.indexOf("<", i + 1);
      continue;
    }
    if (gt < i) gt = src.indexOf(">", i);
    if (gt === -1) return;
    let j = i + 1;
    while (j < gt) {
      if (src.charCodeAt(j) === EQUALS && src.charCodeAt(j + 1) === DQUOTE) {
        let close = j + 2;
        while (close < gt && src.charCodeAt(close) !== DQUOTE) close++;
        if (close >= gt) break;
        mark(j + 1, QUOTE);
        mark(close, QUOTE);
        j = close + 1;
      } else j++;
    }
    i = src.indexOf("<", gt + 1);
  }
}
var BREAKS = ["\n", "\r"];
var LINE_ENDS = ["\n", "\r", "\u2028", "\u2029"];
function lineEnds(src, chars = BREAKS) {
  const next = chars.map(() => -2);
  return (q) => {
    let min = src.length;
    for (let k = 0; k < chars.length; k++) {
      let at = next[k] ?? -1;
      if (at !== -1 && at < q) next[k] = at = src.indexOf(chars[k] ?? "", q);
      if (at !== -1 && at < min) min = at;
    }
    return min;
  };
}
function mayDropSemicolons(src, from, holed) {
  return src.includes(";", from) && (holed || src.includes("style", from) || src.includes("classDef", from));
}
function isGone(m, source, x) {
  return m !== void 0 && ((m[source(x)] ?? 0) & DROP) !== 0;
}
function findHashAfterColon(t, from, le, source, m) {
  let colon = false;
  for (let j = from; j < le; j++) {
    const c = t.charCodeAt(j);
    if (isGone(m, source, j)) continue;
    if (c === COLON) colon = true;
    else if (c === HASH && colon) return j;
    else if (isSpace(c)) colon = false;
  }
  return -1;
}
function dropLastSemicolon(t, from, le, source, mark, m) {
  const hash = findHashAfterColon(t, from, le, source, m);
  if (hash < 0) return;
  for (let j = le - 1; j > hash; j--) {
    if (t.charCodeAt(j) === SEMI && !isGone(m, source, j)) {
      mark(source(j), DROP);
      break;
    }
  }
}
function markDroppedSemicolons(t, from, source, mark, current) {
  if (!t.includes("style", from) && !t.includes("classDef", from)) return;
  const words = ["style", "classDef"];
  const next = [-2, -2];
  const lineEnd2 = lineEnds(t, LINE_ENDS);
  let ls = from;
  while (ls <= t.length) {
    const le = lineEnd2(ls);
    for (let w = 0; w < 2; w++) {
      const word = words[w] ?? "";
      if ((next[w] ?? 0) !== -1 && (next[w] ?? 0) < ls) next[w] = t.indexOf(word, ls);
      const k = next[w] ?? -1;
      if (k === -1 || k >= le) continue;
      dropLastSemicolon(t, k + word.length, le, source, mark, current());
    }
    if (le >= t.length) break;
    ls = le + (t.charCodeAt(le) === CR && t.charCodeAt(le + 1) === LF ? 2 : 1);
  }
}
function outsideDirectives(find, directives) {
  if (directives.length === 0) return find;
  let d = 0;
  return (q) => {
    for (; ; ) {
      const e = find(q);
      while (d < directives.length && (directives[d]?.end ?? 0) <= e) d++;
      const r = directives[d];
      if (!r || r.start > e) return e;
      q = r.end;
    }
  };
}
function withDirectives(comments, directives, from) {
  const all = [];
  let k = 0;
  for (const r of directives) {
    if (r.start < from) continue;
    while (k < comments.length && comments[k].end <= r.start)
      all.push(comments[k++]);
    const h = comments[k];
    if (h && h.start <= r.start && r.end <= h.end) continue;
    if (h && h.start <= r.start) all.push(comments[k++]);
    all.push({ start: r.start, end: r.end, kind: "directive" });
  }
  while (k < comments.length) all.push(comments[k++]);
  return all;
}
function commentAt(src, q, past) {
  for (q = past(q); q < src.length && isSpace(src.charCodeAt(q)); q = past(q + 1)) ;
  if (src.charCodeAt(q) !== PERCENT) return -1;
  const second = past(q + 1);
  if (src.charCodeAt(second) !== PERCENT) return -1;
  const third = past(second + 1);
  return third < src.length && src.charCodeAt(third) !== LBRACE && !isNl(src.charCodeAt(third)) ? third : -1;
}
function skipCrLf(src, e, min = 0) {
  let n = e;
  if (src.charCodeAt(n) === CR) n++;
  if (src.charCodeAt(n) === LF) n++;
  return n === e ? e + min : n;
}
function holes(src, from, directives) {
  if (directives.length === 0 && !src.includes("%%", from)) return [];
  const out = [];
  let d = 0;
  const dirAt = (i) => {
    while (d < directives.length && (directives[d]?.end ?? 0) <= i) d++;
    const r = directives[d];
    return r && r.start === i ? r : void 0;
  };
  const lineEnd2 = outsideDirectives(lineEnds(src), directives);
  const nextLine = outsideDirectives(lineEnds(src, LINE_ENDS), directives);
  const past = (i) => {
    for (let r = dirAt(i); r; r = dirAt(i)) i = r.end;
    return i;
  };
  let ls = from;
  while (ls < src.length) {
    const third = commentAt(src, ls, past);
    if (third >= 0) {
      const e2 = skipCrLf(src, lineEnd2(third));
      out.push({ start: ls, end: e2, kind: "comment" });
      ls = e2;
      continue;
    }
    const e = nextLine(ls);
    if (e >= src.length) break;
    ls = skipCrLf(src, e, 1);
  }
  return directives.length > 0 ? withDirectives(out, directives, from) : out;
}
function isSplit(view, start, end) {
  const removed = view.holes;
  const k = firstHole(view, start);
  return (removed[k]?.start ?? end) < end || k > 0 && removed[k - 1]?.end === start;
}
var LOOP_MAX = 16;
function isPlainRange(src, start, end, view) {
  const { mask, braceNewline } = view;
  if (isSplit(view, start, end) || braceNewline && src.charCodeAt(start - 1) === RBRACE)
    return false;
  if (end - start > LOOP_MAX) {
    if ((braceNewline ? /[\r#}]/ : /[\r#]/).test(src.slice(start, end))) return false;
  } else {
    for (let i = start; i < end; i++) {
      const c = src.charCodeAt(i);
      if (c === CR || c === HASH || braceNewline && c === RBRACE) return false;
    }
  }
  if (mask) {
    for (let i = start; i < end; i++) if (mask[i]) return false;
  }
  return true;
}
function cook(src, start, end, view) {
  if (isPlainRange(src, start, end, view)) return src.slice(start, end);
  const { text, mask, braceNewline } = view;
  const from = localOffset(view, start);
  const to = localOffset(view, end);
  const offsets = view.runs ? new SourceOffsets(view.runs, from) : void 0;
  let out = "";
  for (let i = from; i < to; i++) {
    const c = text.charCodeAt(i);
    let r;
    if (isQuoted(mask, offsets, i)) {
      out += "'";
    } else if (c === CR) {
      out += "\n";
      i = crEnd(text, offsets, i);
    } else if (c === HASH && (r = entityEnd(text, i, to)) > 0) {
      out += entityRef(text.slice(i + 1, r));
      i = r;
    } else if (braceNewline && (r = braceBlanks(text, i, from, to, c)) !== NO_BRACE_CASE) {
      out += braceText(c, r);
      i = r < NO_BRACE_CASE ? NO_BRACE_CASE - 1 - r : r;
    } else {
      out += text[i];
    }
  }
  return out;
}
var NO_BRACE_CASE = -1;
function isQuoted(mask, offsets, i) {
  return ((mask?.[offsets ? offsets.source(i) : i] ?? 0) & QUOTE) !== 0;
}
function crEnd(text, offsets, i) {
  return text.charCodeAt(i + 1) === LF && (!offsets || offsets.source(i + 1) === offsets.source(i) + 1) ? i + 1 : i;
}
function entityEnd(text, i, to) {
  let j = i + 1;
  while (j < to && isWord(text.charCodeAt(j))) j++;
  return j > i + 1 && j < to && text.charCodeAt(j) === SEMI ? j : -1;
}
function entityRef(name) {
  const ref = /^\d+$/.test(name) ? `&#${name};` : `&${name};`;
  return ref[1] === "#" || entityAt(ref, 0) ? ref : `#${name};`;
}
function blanksEnd(text, from, to) {
  let j = from;
  while (j < to && isSpace(text.charCodeAt(j))) j++;
  return j;
}
function lastNewline(text, from, to) {
  for (let j = to - 1; j >= from; j--) if (isNl(text.charCodeAt(j))) return j;
  return -1;
}
var braceText = (c, r) => (c === RBRACE ? "}" : "") + (r < NO_BRACE_CASE ? "\n" : "");
function braceBlanks(text, i, from, to, c) {
  const brace = c === RBRACE;
  if (!brace && (i !== from || text.charCodeAt(i - 1) !== RBRACE || !isSpace(c))) {
    return NO_BRACE_CASE;
  }
  const at = brace ? i + 1 : i;
  const j = blanksEnd(text, at, to);
  const nl = lastNewline(text, at, j);
  if (j >= text.length) return j - 1;
  if (nl >= 0) {
    const k = text.charCodeAt(nl) === CR && text.charCodeAt(nl + 1) === LF ? nl + 1 : nl;
    return NO_BRACE_CASE - 1 - k;
  }
  return NO_BRACE_CASE;
}
function localOffset(view, at) {
  const r = view.runs;
  if (!r) return at;
  let lo = 0;
  let hi = (r.length >> 1) - 1;
  while (lo < hi) {
    const mid = lo + hi + 1 >> 1;
    if ((r[2 * mid + 1] ?? 0) <= at) lo = mid;
    else hi = mid - 1;
  }
  const t = r[2 * lo] ?? 0;
  const s = r[2 * lo + 1] ?? 0;
  if (at < s) return t;
  const end = 2 * lo + 2 < r.length ? r[2 * lo + 2] ?? 0 : view.text.length;
  return Math.min(t + at - s, end);
}
function firstHole(view, at) {
  const hs = view.holes;
  let lo = 0;
  let hi = hs.length;
  while (lo < hi) {
    const mid = lo + hi >> 1;
    if ((hs[mid]?.end ?? 0) <= at) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// core/src/parser-kit/stop.ts
var Stop = class extends Error {
};
var STOP = /* @__PURE__ */ new Stop();

// shared/src/parser/drop.ts
function dropAt(holes2, from, b) {
  let k = from;
  while (k < holes2.length && (holes2[k]?.start ?? b) < b) k++;
  const h = holes2[k];
  return h && h.start === b && h.kind === "drop" ? h.end : b;
}
function tagQuotes(view) {
  const { text, mask, runs } = view;
  if (!mask) return text;
  const at = runs ? new SourceOffsets(runs) : void 0;
  let out = "";
  let from = 0;
  for (let i = text.indexOf('"'); i !== -1; i = text.indexOf('"', i + 1)) {
    if (((mask[at ? at.source(i) : i] ?? 0) & QUOTE) === 0) continue;
    out += text.slice(from, i) + "'";
    from = i + 1;
  }
  return out + text.slice(from);
}

// shared/src/parser/support.ts
var Stop2 = class extends Error {
};
var STOP2 = /* @__PURE__ */ new Stop2();
var ID_RESERVED = "%>@#";
var ID_CONTROL = "\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f\\x7f\\ud800-\\udfff\\ufffe\\uffff";
var TWO_DIGITS = 128;
function idEscaper(set = ID_RESERVED) {
  const needs = new RegExp(`[${set}]`, "u");
  const all = new RegExp(`[${set}]`, "gu");
  const hex = (c) => {
    const n = c.charCodeAt(0);
    return `%${n.toString(16).toUpperCase().padStart(n < TWO_DIGITS ? 2 : 4, "0")}`;
  };
  return (name) => needs.test(name) ? name.replace(all, hex) : name;
}
function foundText(kind, raw) {
  if (kind === Kind.EOF) return "the end of the text";
  if (kind === Kind.Newline) return "a line break";
  const text = raw.trim();
  const line = text.split("\n", 1)[0] ?? "";
  return line.length > 24 || line !== text ? `\`${line.slice(0, 24)}\u2026\`` : `\`${line}\``;
}
function eofRelated(src, range = { start: src.length, end: src.length }) {
  return { message: "The text ends here.", range };
}
function eofNote(src, range) {
  return { related: [eofRelated(src, range)] };
}

export {
  readLabel,
  tagsOnly,
  textElement,
  openSvgRoot,
  cls,
  clickCursor,
  fixedPaint,
  centreX,
  centreY,
  paletteSlots,
  styleCache,
  ANIMATED_DASH,
  animateEdge,
  placeTitle,
  titleAt,
  titledViewBox,
  Kind,
  FIRST_DIAGRAM_KIND,
  TokenWriter,
  charTable,
  hasClass,
  isLineEnd,
  isHex,
  isUnicodeLetter,
  codePointEnd,
  openerBrace,
  closingLine,
  ExpectedTable,
  kindSet,
  inKindSet,
  TRIVIA,
  TokenCursor,
  ProbeCursor,
  Probe,
  syncTo,
  significantTokens,
  skipTo,
  ParseState,
  QUOTE,
  sourceView,
  cut,
  SourceOffsets,
  markDroppedSemicolons,
  cook,
  localOffset,
  firstHole,
  STOP,
  dropAt,
  tagQuotes,
  Stop2 as Stop,
  STOP2,
  ID_RESERVED,
  ID_CONTROL,
  idEscaper,
  foundText,
  eofRelated,
  eofNote
};

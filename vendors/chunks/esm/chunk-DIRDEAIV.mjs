import {
  AT,
  BLEND_MODES,
  DEFAULT_SCHEMES,
  GT,
  HASH,
  INLINE_LIMIT,
  LINK_TARGETS,
  MAX_BOXES,
  PERCENT,
  PLACEHOLDER,
  PROPERTIES,
  RE_LENGTH,
  RE_MARKUP,
  RE_NETWORK_PATH,
  RE_NUMBER,
  RE_SCHEME,
  SLICE,
  SMALLER,
  SPACE,
  Style,
  UNITS,
  checkCssColor,
  checkLength,
  declarationValue,
  decodePercent,
  fontFamilyValue,
  glyphEnd,
  isImageDataUrl,
  isSafeStyleValue,
  unitsWidth
} from "./chunk-VVXL4NBI.mjs";

// core/src/text/entities.ts
var NAMED = {
  // HTML's legacy names, which it also reads without `;` (D709): `LEGACY` takes the first 20.
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  nbsp: "\xA0",
  shy: "\xAD",
  copy: "\xA9",
  reg: "\xAE",
  deg: "\xB0",
  plusmn: "\xB1",
  times: "\xD7",
  divide: "\xF7",
  middot: "\xB7",
  sect: "\xA7",
  para: "\xB6",
  pound: "\xA3",
  yen: "\xA5",
  cent: "\xA2",
  laquo: "\xAB",
  raquo: "\xBB",
  apos: "'",
  trade: "\u2122",
  bull: "\u2022",
  hellip: "\u2026",
  ndash: "\u2013",
  mdash: "\u2014",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201C",
  rdquo: "\u201D",
  euro: "\u20AC",
  larr: "\u2190",
  rarr: "\u2192",
  uarr: "\u2191",
  darr: "\u2193",
  harr: "\u2194",
  rArr: "\u21D2",
  lArr: "\u21D0",
  hArr: "\u21D4",
  ne: "\u2260",
  le: "\u2264",
  ge: "\u2265",
  infin: "\u221E",
  check: "\u2713",
  hearts: "\u2665",
  // ASCII punctuation, which authors write as `#name;` to keep it away from the syntax (#396).
  colon: ":",
  semi: ";",
  vert: "|",
  verbar: "|",
  lpar: "(",
  rpar: ")",
  lsqb: "[",
  rsqb: "]",
  lcub: "{",
  rcub: "}",
  num: "#",
  excl: "!",
  quest: "?",
  commat: "@",
  equals: "=",
  plus: "+",
  comma: ",",
  period: ".",
  sol: "/",
  bsol: "\\",
  grave: "`",
  lowbar: "_",
  percnt: "%",
  dollar: "$",
  ast: "*"
};
var LEGACY = new Set(Object.keys(NAMED).slice(0, 20));
var RE_ENTITY = /&(?:#(\d+)|#[xX]([\da-fA-F]+)|([A-Za-z][A-Za-z\d]*))(;?)/y;
function entityAt(source, at, xml) {
  RE_ENTITY.lastIndex = at;
  const m = RE_ENTITY.exec(source);
  if (!m || xml && !m[4]) return void 0;
  const [all, dec, hex, name, semi] = m;
  if (name !== void 0) return namedAt(name, all.length, semi !== "", xml);
  return [numeric(dec !== void 0 ? parseInt(dec, 10) : parseInt(hex, 16)), all.length];
}
function namedAt(name, length, semi, xml) {
  if (semi && Object.hasOwn(NAMED, name)) return [NAMED[name], length];
  for (let n = xml ? 0 : name.length; n > 1; n--) {
    const legacy = name.slice(0, n);
    if (LEGACY.has(legacy)) return [NAMED[legacy], n + 1];
  }
  return void 0;
}
var numeric = (code) => String.fromCodePoint(
  code > 0 && code <= 1114111 && (code < 55296 || code > 57343) ? code : 65533
);
function decode(text, xml) {
  return text.replace(/&[#\w]+;?/g, (all) => {
    const entity = entityAt(all, 0, xml);
    return entity ? entity[0] + all.slice(entity[1]) : all;
  });
}
function decodeEntities(text) {
  return decode(text, false);
}
function decodeXmlEntities(text) {
  return decode(text, true);
}

// core/src/text/formatting-tag.ts
var TAG_STYLE = {
  b: 1,
  strong: 1,
  i: 2,
  em: 2,
  sub: 8,
  sup: 16,
  u: 32,
  ins: 32,
  s: 64,
  strike: 64,
  del: 64
};
var RE_TAG = new RegExp(
  `<(\\/?)(br|${Object.keys(TAG_STYLE).join("|")})(?:\\s[^<>]*)?\\/?>`,
  "iy"
);
function formattingTagAt(source, at) {
  RE_TAG.lastIndex = at;
  return RE_TAG.exec(source);
}

// core/src/svg/url.ts
var RE_CTRL = /[\u0000-\u001f\u007f-\u009f\u2000-\u200d\ufeff\ud800-\udfff\ufffe\uffff]/gu;
var RE_NUMERIC_ENTITY = /&#(?:[xX]([0-9a-fA-F]{1,8})|(\d{1,10}));?/g;
var RE_NAMED_ENTITY = /&([a-zA-Z]{2,8});/g;
var NAMED2 = {
  colon: ":",
  Tab: "	",
  NewLine: "\n",
  sol: "/",
  bsol: "\\",
  period: ".",
  num: "#",
  quest: "?",
  percnt: "%",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\xA0"
};
var RE_MERMAID_ENTITY = /#(?:([a-zA-Z]{2,8})|(\d{1,10}));/g;
var RE_WS_ESCAPE = /(?:\\|%5[cC])(?:%(?:6[eE]|72|74)|[nrt])/g;
function codePoint(n) {
  return n > 0 && n <= 1114111 ? String.fromCodePoint(n) : "";
}
function decodeOnce(text, mermaid) {
  let out = text.replace(
    RE_NUMERIC_ENTITY,
    (_m, hex, dec) => codePoint(hex === void 0 ? Number(dec) : parseInt(hex, 16))
  ).replace(RE_NAMED_ENTITY, (m, name) => NAMED2[name] ?? m);
  if (mermaid) {
    out = out.replace(
      RE_MERMAID_ENTITY,
      (m, name, dec) => name === void 0 ? codePoint(Number(dec)) : NAMED2[name] ?? m
    );
  }
  return out.replace(RE_CTRL, "").replace(RE_WS_ESCAPE, "");
}
function unwrap(url, deep) {
  let out = (deep ? decodePercent(url) : url).replace(RE_CTRL, "").trim();
  for (let round = 0; round < 32; round++) {
    let next = decodeOnce(out, deep).trim();
    if (deep) next = decodePercent(next);
    if (next === out) return out;
    out = next;
  }
  return void 0;
}
var RE_FORBIDDEN_SCHEME = /^(?:javascript|vbscript|data|file)$/i;
function allowed(url, schemes) {
  if (RE_NETWORK_PATH.test(url) || RE_MARKUP.test(url)) return false;
  const scheme = RE_SCHEME.exec(url);
  if (scheme === null) return true;
  const s = scheme[1].toLowerCase();
  return !RE_FORBIDDEN_SCHEME.test(s) && schemes.includes(s);
}
function checkUrl(url, options) {
  const stricter = options.securityLevel === "stricter";
  const schemes = stricter ? [] : (options.linkSchemes ?? DEFAULT_SCHEMES).filter((s) => !RE_FORBIDDEN_SCHEME.test(s));
  const kept = typeof url === "string" ? unwrap(url, false) : void 0;
  const decoded = typeof url === "string" ? unwrap(url, true) : void 0;
  if (kept && decoded !== void 0 && allowed(kept, schemes) && allowed(decoded, schemes)) {
    return kept;
  }
  options.warn?.({
    code: "URL_REFUSED",
    message: `The link ${JSON.stringify(String(url).slice(0, 200))} was removed: ${stricter || schemes.length === 0 ? "only relative links are allowed" : `only ${schemes.join(", ")} and relative links are allowed`}.`
  });
  return void 0;
}
function checkImageUrl(url, options) {
  const stricter = options.securityLevel === "stricter";
  const schemes = stricter ? [] : ["http", "https"];
  const kept = typeof url === "string" ? unwrap(url, false) : void 0;
  const decoded = typeof url === "string" ? unwrap(url, true) : void 0;
  if (kept && decoded !== void 0) {
    if (isImageDataUrl(kept) && isImageDataUrl(decoded)) return kept;
    if (allowed(kept, schemes) && allowed(decoded, schemes)) return kept;
  }
  options.warn?.({
    code: "URL_REFUSED",
    message: `The image ${JSON.stringify(String(url).slice(0, 200))} was removed: ${stricter ? "only relative and data:image sources are allowed" : "only http, https, relative and data:image (png, jpeg, gif, webp) sources are allowed"}.`
  });
  return void 0;
}
function checkLinkTarget(target, warn) {
  if (target === void 0 || target === "") return void 0;
  if (LINK_TARGETS.has(target)) return target;
  warn?.({
    code: "LINK_TARGET_DROPPED",
    message: `Link target ${JSON.stringify(target.slice(0, 100))} was dropped: use _self, _blank, _parent or _top.`
  });
  return void 0;
}

// core/src/text/link-label.ts
var RE_ESCAPABLE = /[!-/:-@[-`{-~]/;
var RE_ATTR = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g;
var RE_A_OPEN = /<a(?=[\s>])/iy;
var RE_A_CLOSE = /<\/a\s*>/iy;
var RE_HTML_TAG = /<[a-zA-Z][\w:-]*(?=[\s/>])/y;
var MAX_PARENS = 32;
var ASCII_LINK = {
  code: "ASCII_DROPPED",
  feature: "link",
  message: "Text output has no links (<a>): shown as plain text."
};
function linkContext(inline2) {
  return inline2?.link ? { cfg: inline2.link, warn: inline2.warn, open: false, used: false } : void 0;
}
function nestedLinkWarn(ctx, hasProviderBoxes = false) {
  const warn = ctx?.used || hasProviderBoxes ? ctx?.warn : void 0;
  return warn && (() => warn({
    code: "NESTED_LINK",
    message: "Inline label link was flattened inside an enclosing node link."
  }));
}
function tagEnd(source, at, bodyStart, marks, stopAt) {
  if (at >= (marks.lastGt ??= source.lastIndexOf(">"))) return -1;
  let quote = "";
  for (let i = bodyStart; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ">") {
      return i + 1;
    } else if (ch === "<" || ch === stopAt) {
      return -1;
    }
  }
  return -1;
}
function parseTagAttrs(body) {
  const attrs = /* @__PURE__ */ Object.create(null);
  for (const m of body.matchAll(RE_ATTR)) {
    const raw = m[2] ?? m[3] ?? m[4];
    if (raw !== void 0) attrs[m[1].toLowerCase()] ??= raw;
  }
  return attrs;
}
function resolveLink(href, target, title, ctx) {
  const raw = href?.trim();
  if (!raw) return void 0;
  if (ctx.cfg.ascii) {
    ctx.warn?.(ASCII_LINK);
    return void 0;
  }
  const safe = checkUrl(raw, { ...ctx.cfg, warn: ctx.warn });
  if (!safe) return void 0;
  const t = checkLinkTarget(target?.trim(), ctx.warn) ?? "_blank";
  ctx.used = true;
  return title ? { href: safe, target: t, title } : { href: safe, target: t };
}
function htmlTagEnd(source, i, marks) {
  RE_HTML_TAG.lastIndex = i;
  if (!RE_HTML_TAG.test(source)) return i;
  const end = tagEnd(source, i, RE_HTML_TAG.lastIndex, marks, "]");
  return end > 0 ? end - 1 : i;
}
function skipInBracket(source, i, ch, marks) {
  if (ch === "\\") return i + 1;
  if (ch === "`") {
    const end = source.indexOf("`", i + 1);
    return end > i + 1 ? end : i;
  }
  return ch === "<" ? htmlTagEnd(source, i, marks) : i;
}
function bracketMap(source, marks) {
  const stack = [];
  const links = /* @__PURE__ */ new Map();
  const lastParen = marks.lastParen ??= source.lastIndexOf(")");
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === "[") {
      stack.push(i);
    } else if (ch === "]" && stack.length > 0) {
      const open = stack.pop();
      const tail = i < lastParen && source[i + 1] === "(" ? mdLinkTail(source, i + 2) : void 0;
      if (tail) {
        links.set(open, [source.slice(open + 1, i), tail[0], tail[1], tail[2]]);
        i = tail[2] - 1;
      }
    } else {
      i = skipInBracket(source, i, ch, marks);
    }
  }
  return links;
}
function skipSpaces(source, from) {
  let i = from;
  while (source[i] === " " || source[i] === "	") i++;
  return i;
}
var escapedAt = (source, i) => source[i] === "\\" && RE_ESCAPABLE.test(source[i + 1] ?? "") ? source[i + 1] : void 0;
function scanDelimited(source, from, end, forbid) {
  let out = "";
  for (let i = from + 1; i < source.length; i++) {
    const ch = source[i];
    if (ch === end) return [out, i + 1];
    if (ch === forbid || ch === "\n" || ch === "\r") return void 0;
    const esc3 = escapedAt(source, i);
    out += esc3 ?? ch;
    if (esc3 !== void 0) i++;
  }
  return void 0;
}
function scanBareDest(source, from) {
  let dest = "";
  let depth = 0;
  let i = from;
  for (; i < source.length; i++) {
    const ch = source[i];
    if (/\s/.test(ch) || ch === ")" && depth === 0) break;
    const esc3 = escapedAt(source, i);
    if (esc3 !== void 0) {
      dest += esc3;
      i++;
      continue;
    }
    depth += +(ch === "(") - +(ch === ")");
    if (depth > MAX_PARENS) return void 0;
    dest += ch;
  }
  return depth === 0 ? [dest, i] : void 0;
}
function mdLinkTail(source, from) {
  const s = skipSpaces(source, from);
  const dest = source[s] === "<" ? scanDelimited(source, s, ">", "<") : scanBareDest(source, s);
  if (!dest || dest[0].trim() === "") return void 0;
  const p = skipSpaces(source, dest[1]);
  const q = source[p];
  let title;
  let end = p;
  if (p > dest[1] && (q === '"' || q === "'")) {
    const t = scanDelimited(source, p, q);
    if (!t) return void 0;
    title = decodeEntities(t[0]);
    end = skipSpaces(source, t[1]);
  }
  return source[end] === ")" ? [decodeXmlEntities(dest[0]), title, end + 1] : void 0;
}
var mdLinkAt = (source, at, marks) => at < (marks.lastParen ??= source.lastIndexOf(")")) ? (marks.links ??= bracketMap(source, marks)).get(at) : void 0;
function readMdLink(source, i, marks, ctx) {
  if (!ctx || ctx.open) return void 0;
  const found = mdLinkAt(source, i, marks);
  if (!found || found[0] === "") return void 0;
  return [found[0], resolveLink(found[1], void 0, found[2], ctx), found[3]];
}
function scanAnchorAt(source, i, marks, ctx, flush) {
  if (!ctx) return 0;
  if (ctx.open) {
    RE_A_CLOSE.lastIndex = i;
    if (!RE_A_CLOSE.test(source)) return 0;
    flush();
    ctx.open = false;
    ctx.link = void 0;
    return RE_A_CLOSE.lastIndex;
  }
  RE_A_OPEN.lastIndex = i;
  const next = RE_A_OPEN.test(source) ? tagEnd(source, i, i + 2, marks) : -1;
  if (next < 0) return 0;
  const a = parseTagAttrs(source.slice(i + 2, next - 1));
  flush();
  ctx.open = true;
  ctx.link = resolveLink(
    a.href && decodeXmlEntities(a.href),
    a.target,
    a.title && decodeEntities(a.title),
    ctx
  );
  return next;
}

// core/src/text/image-label.ts
var MAX_DIM = 4e3;
var RE_IMG_START = /<img(?=[\s/>])/iy;
var RE_DIM = /^\s*(\d+(?:\.\d+)?)(?:px)?\s*$/i;
var RE_DATA_HEAD = /^\s*data:(?:[^,]{0,64},)?/i;
var ASCII_IMAGE = {
  code: "ASCII_DROPPED",
  feature: "image",
  message: "Text output has no images (<img>): shown as alt text or as written."
};
function imageContext(inline2, font, metrics, boxes) {
  return inline2?.image ? { font, metrics, cfg: inline2.image, warn: inline2.warn, boxes } : void 0;
}
function parseDim(raw = "") {
  const n = Number(RE_DIM.exec(raw)?.[1]);
  return n > 0 && n <= MAX_DIM ? n : void 0;
}
function makeImageBox(raw, href, attrs, ctx) {
  const w = parseDim(attrs.width);
  const h = parseDim(attrs.height);
  const side = w ?? h ?? ctx.font.size * 5;
  const width = w ?? side;
  const height = h ?? side;
  return {
    kind: "box",
    text: raw,
    width,
    height,
    baseline: ctx.metrics.ascent + (height - ctx.metrics.lineHeight) / 2,
    node: {
      tag: "image",
      attrs: {
        href,
        width,
        height,
        preserveAspectRatio: "xMidYMid meet",
        "aria-label": attrs.alt || void 0
      },
      children: attrs.title ? [{ tag: "title", children: [attrs.title] }] : void 0
    }
  };
}
function pastDrawn(source, from, n) {
  let at = from;
  for (let drawn = 0; drawn < n && at < source.length; ) {
    const entity = source[at] === "&" ? entityAt(source, at) : void 0;
    drawn += entity ? entity[0].length : 1;
    at += entity ? entity[1] : 1;
  }
  return at;
}
function payloadOf(raw) {
  for (const m of raw.slice(0, raw.endsWith("/>") ? -2 : -1).matchAll(RE_ATTR)) {
    const value = m[2] ?? m[3] ?? m[4];
    if (value === void 0 || m[1].toLowerCase() !== "src") continue;
    const head = RE_DATA_HEAD.exec(decodeEntities(value))?.[0].length;
    if (head === void 0) return void 0;
    const at = m.index + m[0].lastIndexOf(value);
    const from = pastDrawn(raw, at, head);
    return from < at + value.length ? [from, at + value.length] : void 0;
  }
  return void 0;
}
function shortened(raw) {
  const cut = raw.startsWith("<") ? payloadOf(raw) : void 0;
  return cut ? `${raw.slice(0, cut[0])}\u2026${raw.slice(cut[1])}` : raw;
}
function imgFromAttrs(raw, attrs, next, ctx) {
  if (ctx.cfg.ascii) {
    ctx.warn(ASCII_IMAGE);
    return { next, text: attrs.alt || shortened(raw) };
  }
  if (ctx.boxes >= MAX_BOXES) {
    ctx.warn(INLINE_LIMIT);
    return { next, text: shortened(raw) };
  }
  const src = attrs.src?.trim();
  const href = src ? checkImageUrl(src, { ...ctx.cfg, warn: ctx.warn }) : void 0;
  if (!href) return { next, text: attrs.alt };
  ctx.boxes++;
  return { next, box: makeImageBox(raw, href, attrs, ctx) };
}
function imgTagAt(source, at, marks, ctx) {
  RE_IMG_START.lastIndex = at;
  const next = RE_IMG_START.test(source) ? tagEnd(source, at, at + 4, marks) : -1;
  if (next < 0) return void 0;
  const raw = source.slice(at, next);
  if (!ctx) {
    const cut = payloadOf(raw);
    return cut && { next: 0, cut: [at + cut[0], at + cut[1], next] };
  }
  const a = parseTagAttrs(raw.slice(4, raw.endsWith("/>") ? -2 : -1));
  const dec = (v) => v && decodeXmlEntities(v);
  return imgFromAttrs(
    raw,
    { src: dec(a.src), width: a.width, height: a.height, alt: dec(a.alt), title: dec(a.title) },
    next,
    ctx
  );
}
function mdImageAt(source, i, marks, img) {
  const found = img && mdLinkAt(source, i + 1, marks);
  if (!found) return void 0;
  const [label, dest, title, next] = found;
  const alt = decodeEntities(label.replace(/\\(.)/g, (m, c) => RE_ESCAPABLE.test(c) ? c : m)) || void 0;
  return imgFromAttrs(source.slice(i, next), { src: dest, alt, title }, next, img);
}

// core/src/text/label.ts
var RE_SLOW = /[<&*_`\\\n\r\t\u00ad\u200b]| {2}/;
var RE_OTHER_SPACE = /[^\S ]/;
var RE_SPACES = /[ \t]+/g;
var SHY = "\xAD";
var ZWJ = "\u200D";
var RE_SHY = /\u00ad/g;
var CJK = "\\u2e80-\\u9fff\\uf900-\\ufaff\\uff00-\\uff60";
var CLOSE = "\u3001\u3002\uFF0C\uFF0E\uFF1A\uFF1B\uFF01\uFF1F\uFF09\uFF3D\uFF5D\u300D\u300F\u3011\u3015\u3009\u300B\u3019\u3017\u30FC\u2026\u2025\u30FB\u309D\u309E\u3041\u3043\u3045\u3047\u3049\u3063\u3083\u3085\u3087\u308E\u30A1\u30A3\u30A5\u30A7\u30A9\u30C3\u30E3\u30E5\u30E7\u30EE,.:;!?)\\]}";
var OPEN = "\uFF08\uFF3B\uFF5B\u300C\u300E\u3010\u3014\u3008\u300A\u3018\u3016([{";
var HINT = "\\u200b\\u00ad";
var MARKS = "\\ufe00-\\ufe0f\\u0300-\\u036f";
var RE_PIECE = new RegExp(
  `\\s*(?:[${OPEN}]*[${CJK}][${MARKS}]*(?:[${CLOSE}][${MARKS}]*)*|[^\\s${CJK}${HINT}]+[${HINT}]*[${CLOSE}]*|[${HINT}]+)\\s*|\\s+`,
  "g"
);
var boxesOf = (raw, font, maxWidth, measurer, markup, { inline: spans, role, minWidth, style }) => spans?.label?.(raw, font, measurer, { maxWidth, markup, role, minWidth, style }) ?? spans?.extract(raw, font, measurer);
var { Bold, Italic, Mono, Sub, Sup, Underline, Strike } = Style;
function measuredBox([lines, indents, widths], { ascent, lineHeight }, hasBoxes, left, onNestedLink) {
  let width = 0;
  for (const w of widths) if (w > width) width = w;
  const baselines = hasBoxes ? grownBaselines(lines, ascent, lineHeight) : void 0;
  const res = {
    lines,
    indents,
    widths,
    width,
    height: baselines ? baselines.height : lines.length * lineHeight,
    lineHeight,
    baseline: ascent
  };
  if (left) res.left = true;
  if (baselines) res.baselines = baselines.at;
  if (onNestedLink) res.onNestedLink = onNestedLink;
  return res;
}
function layoutLiteralLine(text, font, maxWidth, measurer, style) {
  const wrapped = wrap([mkPiece(text, style)], font, measurer, maxWidth);
  const runs = wrapped.map((line, i) => finish(line, i < wrapped.length - 1, font, measurer));
  return measuredBox([runs, runs.map(() => 0), runs.map(lineWidth)], measurer.metrics(font));
}
function layoutLabel(raw, font, maxWidth, measurer, options = {}) {
  const metrics = measurer.metrics(font);
  const markup = options.markup ?? "plain";
  const spans = boxesOf(raw, font, maxWidth, measurer, markup, options);
  const src = spans?.source ?? raw;
  const text = src.trim();
  if (text === "") return measuredBox([[], [], []], metrics, Boolean(spans));
  const plain = spans ? void 0 : plainLabel(src, text, font, maxWidth, measurer, options);
  if (plain) return measuredBox(plain, metrics);
  const base = options.style ?? 0;
  const lines = [];
  const indents = [];
  const widths = [];
  const tags = {};
  let left = false;
  const img = imageContext(options.inline, font, metrics, spans?.boxes.length ?? 0);
  const link = linkContext(options.inline);
  const env = { markup, boxes: spans?.boxes, img, link };
  const addLine = ({ source, bullet }) => {
    const pieces = tidy(inline(source, base, tags, env));
    const indent = bullet ? measurer.width(BULLETS[0], font, base) : 0;
    const hang = bullet === void 0 ? 0 : (left = true, measurer.width(BULLETS[bullet], font, base));
    const wrapped = wrap(pieces, font, measurer, maxWidth - indent - hang, options.keepWords);
    if (bullet !== void 0)
      wrapped[0].unshift({ text: BULLETS[bullet], style: base });
    for (let i = 0; i < wrapped.length; i++) {
      const runs = finish(wrapped[i], i < wrapped.length - 1, font, measurer);
      const x = i ? indent + hang : indent;
      lines.push(runs);
      indents.push(x);
      widths.push(x + lineWidth(runs));
    }
  };
  for (const l of markup === "markdown" ? markdownLines(src) : plainLines(text)) addLine(l);
  const hasBoxes = Boolean(spans ?? img?.boxes);
  const warn = nestedLinkWarn(link, Boolean(spans));
  return measuredBox([lines, indents, widths], metrics, hasBoxes, left, warn);
}
var RE_MARKED_EMPHASIS = /[<&*_\u00ad\u200b]/;
var RE_MARKED_PLAIN = /[<&\u00ad\u200b]/;
function cleanPlain(text, markup) {
  if (markup === "markdown") return void 0;
  const marked = markup === "emphasis" ? RE_MARKED_EMPHASIS : RE_MARKED_PLAIN;
  const out = [];
  for (const raw of sourceLines(text)) {
    let line = collapsed(raw);
    if (RE_OTHER_SPACE.test(line) || marked.test(line = line.trim())) return void 0;
    out.push(line);
  }
  return out;
}
function wrapPlainLines(lines, font, maxWidth, measurer, options) {
  if (!lines) return void 0;
  const base = options.style ?? 0;
  const out = [[], [], []];
  const emit = (t, w) => {
    out[0].push(t === "" ? [] : [run(t, base, w, font.size)]);
    out[1].push(0);
    out[2].push(w);
  };
  for (const line of lines) {
    if (line === "") emit("", 0);
    else if (!wrapPlain(line, font, maxWidth, measurer, options, emit)) return void 0;
  }
  return out;
}
var hasMdSyntax = (text) => RE_BULLET.test(text) || text.includes("](");
function plainLabel(src, text, font, maxWidth, measurer, options) {
  if (RE_SLOW.test(text)) {
    return wrapPlainLines(cleanPlain(text, options.markup), font, maxWidth, measurer, options);
  }
  const md = options.markup === "markdown";
  if (md && hasMdSyntax(text)) return void 0;
  const base = options.style ?? 0;
  const width = measurer.width(text, font, base);
  if (width <= maxWidth) return [[[run(text, base, width, font.size)]], [0], [width]];
  if (md && src !== text || RE_OTHER_SPACE.test(text)) return void 0;
  return wrapPlainLines([text], font, maxWidth, measurer, options);
}
function collapsed(line) {
  return line.includes("	") || line.includes("  ") ? line.replace(RE_SPACES, " ") : line;
}
function grownBaselines(lines, ascent, lineHeight) {
  const descent = lineHeight - ascent;
  const at = [];
  let y = 0;
  let grown = false;
  for (const line of lines) {
    let above = ascent;
    let below = descent;
    for (const r of line) {
      if (r.kind !== "box") continue;
      const box = r;
      above = Math.max(above, box.baseline);
      below = Math.max(below, box.height - box.baseline);
    }
    if (above > ascent || below > descent) grown = true;
    at.push(y + above);
    y += above + below;
  }
  return grown ? { at, height: y } : void 0;
}
var BULLETS = ["\u2022 ", "\u25E6 "];
var RE_BULLET = /^([ \t]*)[-*] +(?=\S)/;
var RE_MD_BREAK = /<br\s*\/?>|\r\n?/gi;
function sourceLines(text) {
  return text.replace(RE_MD_BREAK, "\n").split("\n");
}
function plainLines(text) {
  return sourceLines(text).map((source) => ({ source }));
}
function markdownLines(text) {
  const out = [];
  let top;
  const source = text.replace(RE_MD_BREAK, "\n").split("\n");
  let common = Infinity;
  for (const line of source) {
    if (line.trim() !== "") common = Math.min(common, line.length - line.trimStart().length);
  }
  for (const raw of source) {
    if (raw.trim() === "") continue;
    const line = raw.slice(common);
    const m = RE_BULLET.exec(line);
    if (!m) {
      out.push({ source: line });
      continue;
    }
    const indent = m[1].length;
    const nested = top !== void 0 && indent > top;
    if (!nested) top = indent;
    out.push({ source: line.slice(m[0].length), bullet: nested ? 1 : 0 });
  }
  return out;
}
var RE_WORD = /\w/;
function emphasisAt(source, i, ch, marked) {
  const double = source[i + 1] === ch;
  const len = double ? 2 : 1;
  const prev = source[i - 1] ?? " ";
  const next = source[i + len] ?? " ";
  const opening = (marked & (double ? Bold : Italic)) === 0;
  const can = opening ? next.trim() !== "" && source.includes(double ? ch + ch : ch, i + len + 1) : prev.trim() !== "";
  const intraWord = ch === "_" && RE_WORD.test(prev) && RE_WORD.test(next);
  return can && !intraWord ? len : 0;
}
var mkPiece = (text, style, link, box) => {
  const p = { text, style };
  if (box) p.box = box;
  if (link) p.link = link;
  return p;
};
function inline(source, base, tags, env, mdLink) {
  const { markup, boxes, img, link } = env;
  const markdown = markup === "markdown";
  const emphasis = markdown || markup === "emphasis";
  const out = [];
  const marks = {};
  let text = "";
  let style = base;
  let marked = 0;
  let cut = [0, 0, 0];
  const curLink = () => mdLink ?? link?.link;
  const boxAt = (ch) => boxes?.[ch.charCodeAt(0) - PLACEHOLDER];
  const flush = () => {
    if (text === "") return;
    out.push(mkPiece(text, style, curLink()));
    text = "";
  };
  const restyle = () => {
    let next = base | marked;
    for (const bit in tags) if (tags[bit] > 0) next |= +bit;
    if (next === style) return;
    flush();
    style = next;
  };
  const pushSource = (src, s) => {
    const active = curLink();
    let chunk = "";
    for (const ch of src) {
      const box = boxAt(ch);
      if (!box) {
        chunk += ch;
        continue;
      }
      if (chunk !== "") out.push(mkPiece(chunk, s, active));
      out.push(mkPiece(ch, s, active, box));
      chunk = "";
    }
    if (chunk !== "") out.push(mkPiece(chunk, s, active));
  };
  const emitImg = (found) => {
    if (!found) return 0;
    if (found.cut && found.cut[0] >= cut[2]) cut = found.cut;
    if (found.box) {
      flush();
      out.push(mkPiece(found.box.text, style, curLink(), found.box));
    } else if (found.text) text += found.text;
    return found.next;
  };
  const scanTag = (i) => {
    const m = formattingTagAt(source, i);
    if (!m) return 0;
    const bit = TAG_STYLE[m[2].toLowerCase()];
    if (bit !== void 0) tags[bit] = Math.max(0, (tags[bit] ?? 0) + (m[1] === "/" ? -1 : 1));
    restyle();
    return i + m[0].length;
  };
  const scanMdLink = (i) => {
    const found = readMdLink(source, i, marks, link);
    if (!found || i < cut[0] && found[2] > cut[0]) return 0;
    flush();
    out.push(...inline(found[0], base | marked, { ...tags }, { markup, boxes, img }, found[1]));
    return found[2];
  };
  const scanPlain = (i, ch) => {
    if (ch === "&") {
      const entity = entityAt(source, i);
      if (!entity) return 0;
      text += entity[0];
      return i + entity[1];
    }
    if (ch === "\\" && markdown && RE_ESCAPABLE.test(source[i + 1] ?? "")) {
      text += source[i + 1];
      return i + 2;
    }
    return 0;
  };
  const scanMd = (i, ch) => {
    if (ch === "`") {
      const end = markdown ? source.indexOf("`", i + 1) : -1;
      if (end <= i + 1 || i < cut[0] && end > cut[0]) return 0;
      flush();
      pushSource(source.slice(i + 1, end), style | Mono);
      return end + 1;
    }
    const len = emphasis && (ch === "*" || ch === "_") ? emphasisAt(source, i, ch, marked) : 0;
    if (len === 0) return 0;
    marked ^= len === 2 ? Bold : Italic;
    restyle();
    return i + len;
  };
  const scanBracket = (i, ch) => {
    if (!markdown) return 0;
    if (ch === "!" && source[i + 1] === "[") {
      const next = emitImg(mdImageAt(source, i, marks, img));
      if (next > 0) return next;
      text += "![";
      return i + 2;
    }
    return ch === "[" ? scanMdLink(i) : 0;
  };
  const scanSpecial = (i, ch) => ch === "<" ? scanTag(i) || scanAnchorAt(source, i, marks, link, flush) || emitImg(imgTagAt(source, i, marks, img)) : scanBracket(i, ch) || scanPlain(i, ch) || scanMd(i, ch);
  restyle();
  for (let i = 0; i < source.length; ) {
    if (i >= cut[0] && i < cut[1]) {
      [text, i] = [`${text}\u2026`, cut[1]];
      continue;
    }
    const ch = source[i];
    const box = boxAt(ch);
    if (box) {
      flush();
      out.push(mkPiece(ch, style, curLink(), box));
      i++;
      continue;
    }
    const next = scanSpecial(i, ch);
    if (next > 0) i = next;
    else {
      text += ch;
      i++;
    }
  }
  flush();
  return out;
}
function tidy(pieces) {
  const out = [];
  let space = true;
  for (const piece of pieces) {
    if (piece.box) {
      out.push(piece);
      space = false;
      continue;
    }
    let text = piece.text.replace(RE_SPACES, " ");
    if (space) text = text.replace(/^ /, "");
    if (text === "") continue;
    space = text.endsWith(" ");
    out.push(mkPiece(text, piece.style, piece.link));
  }
  const last = out[out.length - 1];
  if (last && !last.box) last.text = last.text.replace(/ $/, "");
  return out.filter((p) => p.text !== "");
}
function lineWidth(runs) {
  let w = 0;
  for (const run2 of runs) w += run2.width;
  return w;
}
var DASH_AFTER = "\u2010\u2012\u2013";
var NO_START = `\\s${HINT}"'/\\u2010-\\u2013${CLOSE}`;
var OPEN_BEFORE = `\\s<${OPEN}`;
var CURRENCY = "\u20AC\xA3\xA5\xA2\xB0\xB1\u2030";
var RE_BREAK = new RegExp(
  `(?<=[^${OPEN_BEFORE}-])-(?=[^\\d$${NO_START}-])|(?:(?<=[^${OPEN_BEFORE}])[${DASH_AFTER}]|\u2026)(?=[^-${NO_START}])|(?=[^${OPEN_BEFORE}\u2014]\u2014).|\u2014(?=[^-\u2014${NO_START}])|\\?(?=[^${NO_START}])|[!"#%&)-,.:;=>\\\\\\]|}~](?=[([{<])|\\$(?=[%${CURRENCY}])|[%${CURRENCY}](?=[$%${CURRENCY}])|[!.,:;)\\]}/](?=[${CURRENCY}\xA1\xBF])`,
  "g"
);
function breakAt(s, from, brk) {
  let at = brk;
  while (at <= from || at === from + 1 && `-${DASH_AFTER}`.includes(s[from])) {
    RE_BREAK.lastIndex = at;
    at = (RE_BREAK.exec(s)?.index ?? Infinity) + 1;
  }
  return at;
}
function lineBreaks(parts) {
  const out = [];
  for (const part of parts) {
    let brk = 0;
    for (let from = 0, to = 0; from < part.length; from = to) {
      brk = breakAt(part, from, brk);
      out.push(part.slice(from, to = brk < part.length ? brk : part.length));
    }
  }
  return out;
}
function wrap(pieces, font, measurer, max, keep = false) {
  const out = [];
  let current = [];
  let width = 0;
  const measure = (text, style) => measurer.width(text, font, style);
  const small = smallWidths(measure);
  const commit = () => {
    out.push(current);
    current = [];
    width = 0;
  };
  const shyFits = (parts, p, style) => {
    let k = p;
    while (k + 1 < parts.length && parts[k].endsWith(SHY)) k++;
    const rest = parts.slice(p, k + 1).join("").trimEnd().replace(RE_SHY, "");
    const part = parts[p];
    return width + measure(part.slice(0, -1) + "-", style) <= max || width + measure(rest, style) <= max;
  };
  const addPart = (parts, p, style, link) => {
    let part = parts[p];
    const core = part.trim();
    let leadLength = part.length;
    let coreWidth = 0;
    let trail = 0;
    if (core !== "") {
      leadLength -= part.trimStart().length;
      coreWidth = measure(core, style);
      trail = small(part.slice(leadLength + core.length), style);
    }
    let lead = small(part.slice(0, leadLength), style);
    const fits = part.endsWith(SHY) ? shyFits(parts, p, style) : width + lead + coreWidth <= max;
    if (!fits && width > 0) {
      commit();
      part = part.slice(leadLength);
      lead = 0;
    }
    if (!keep && width === 0 && lead + coreWidth > max) {
      part = split(part, style, small, max, out, link);
      width += measure(part, style);
    } else {
      width += lead + coreWidth + trail;
    }
    current.push(mkPiece(part, style, link));
  };
  for (const piece of pieces) {
    if (piece.box) {
      if (width > 0 && width + piece.box.width > max) commit();
      current.push(piece);
      width += piece.box.width;
      continue;
    }
    const parts = lineBreaks(piece.text.match(RE_PIECE) ?? []);
    for (let p = 0; p < parts.length; p++) addPart(parts, p, piece.style, piece.link);
  }
  if (current.length > 0 || out.length === 0) commit();
  return out;
}
function smallWidths(measure) {
  const byStyle = /* @__PURE__ */ new Map();
  return (text, style) => {
    if (text === "") return 0;
    let widths = byStyle.get(style);
    if (!widths) byStyle.set(style, widths = /* @__PURE__ */ new Map());
    let w = widths.get(text);
    if (w === void 0) widths.set(text, w = measure(text, style));
    return w;
  };
}
function split(part, style, charWidth, max, out, link) {
  let chunk = "";
  let chunkWidth = 0;
  let prev = "";
  for (let i = 0, end = 0; i < part.length; i = end) {
    const ch = part.slice(i, end = glyphEnd(part, i));
    const w = charWidth(ch, style);
    const joined = chunk === "" || prev.endsWith(ZWJ) || w === 0 || ch.trim() === "";
    if (!joined && chunkWidth + w > max) {
      out.push([mkPiece(chunk, style, link)]);
      chunk = "";
      chunkWidth = 0;
    }
    chunk += ch;
    chunkWidth += w;
    prev = ch;
  }
  return chunk;
}
var spanWidth = (u, size, from, to, width) => unitsWidth(u, size) || width(from, to);
var mustSplit = (keep, line, coreWidth, max) => !keep && line === 0 && coreWidth > max;
var trailWidth = (has, space, style, small) => has === 0 ? 0 : space || small(" ", style);
function wrapPlain(text, font, max, measurer, options, out) {
  const style = options.style ?? 0;
  const [small, width, table] = plainWidths(text, font, style, measurer);
  const size = table.size(font, style);
  const spaceUnits = table.units(" ", 0, 1, font, style);
  const space = unitsWidth(spaceUnits, size);
  const emit = (from, to) => out(text.slice(from, to), width(from, to));
  let line = 0;
  let start = 0;
  let end = 0;
  let units = 0;
  let gap = 0;
  let part = 0;
  let brk = 0;
  let i = 0;
  while (i < text.length) {
    if (i >= part) part = pieceEnd(text, i);
    brk = breakAt(text, i, brk);
    const next = brk < part ? brk : part;
    const core = next - Number(text.charCodeAt(next - 1) === SPACE);
    const coreUnits = table.units(text, i, core, font, style);
    const coreWidth = spanWidth(coreUnits, size, i, core, width);
    if (!(line + coreWidth <= max) && line > 0) {
      out(text.slice(start, end), spanWidth(units, size, start, end, width));
      start = i;
      line = 0;
      units = 0;
      gap = 0;
    }
    if (mustSplit(options.keepWords, line, coreWidth, max)) {
      if (end > start) return false;
      start = splitWord(text.slice(i, next), i, style, small, max, emit);
      line = width(start, next);
      units = table.units(text, start, core, font, style);
    } else {
      units += gap + coreUnits;
      line += coreWidth + trailWidth(next - core, space, style, small);
    }
    gap = (next - core) * spaceUnits;
    end = core;
    i = next;
  }
  out(text.slice(start, end), spanWidth(units, size, start, end, width));
  return true;
}
var NO_UNITS = { units: () => 0, size: () => 0 };
function plainWidths(text, font, style, measurer) {
  const m = measurer;
  const slice = m[SLICE];
  const units = m[UNITS] ?? NO_UNITS;
  if (slice) {
    return [
      (t, s) => slice(t, 0, t.length, font, s),
      (from, to) => slice(text, from, to, font, style),
      units
    ];
  }
  return [
    smallWidths((t, s) => measurer.width(t, font, s)),
    (from, to) => measurer.width(text.slice(from, to), font, style),
    units
  ];
}
function pieceEnd(text, at) {
  RE_PIECE.lastIndex = at;
  RE_PIECE.test(text);
  return RE_PIECE.lastIndex;
}
function splitWord(word, from, style, small, max, emit) {
  const full = [];
  const rest = from + word.length - split(word, style, small, max, full).length;
  let at = from;
  for (const [chunk] of full) emit(at, at += chunk.text.length);
  return rest;
}
function mergePieces(line) {
  const merged = [];
  for (const piece of line) {
    const last = merged[merged.length - 1];
    if (last && !last.box && !piece.box && last.style === piece.style && last.link === piece.link)
      last.text += piece.text;
    else merged.push({ ...piece });
  }
  return merged;
}
function trimEnds(pieces, broken) {
  const first = pieces[0];
  if (first && !first.box) first.text = first.text.trimStart();
  const last = pieces[pieces.length - 1];
  if (last && !last.box) {
    last.text = last.text.trimEnd();
    if (broken && last.text.endsWith(SHY)) last.text = last.text.slice(0, -1) + "-";
  }
}
function finish(line, broken, font, measurer) {
  const merged = mergePieces(line);
  trimEnds(merged, broken);
  const runs = [];
  let shift = 0;
  for (const piece of merged) {
    if (piece.box) {
      runs.push({ ...piece.box, style: piece.style, ...piece.link && { link: piece.link } });
      shift = 0;
      continue;
    }
    const text = piece.text.replace(RE_SHY, "");
    if (text === "") continue;
    runs.push(
      run(text, piece.style, measurer.width(text, font, piece.style), font.size, shift, piece.link)
    );
    shift = shiftOf(piece.style);
  }
  return runs;
}
var MONO = "monospace";
function shiftOf(style) {
  if (style & Sup) return -0.4;
  return style & Sub ? 0.3 : 0;
}
function runAttrs(style, size, from) {
  const shift = shiftOf(style);
  if (!(style & (Mono | Sub | Sup)) && shift === from) return void 0;
  const attrs = {};
  if (style & Mono) attrs["font-family"] = MONO;
  if (style & (Sub | Sup)) attrs["font-size"] = size / SMALLER;
  if (shift !== from) attrs.dy = (shift - from) * size;
  return attrs;
}
function run(text, style, width, size, from = 0, link) {
  const r = { text, style, width };
  if (style & Bold) r.bold = true;
  if (style & Italic) r.italic = true;
  if (style & Underline) r.underline = true;
  if (style & Strike) r.strike = true;
  const attrs = runAttrs(style, size, from);
  if (attrs) r.attrs = attrs;
  if (link) r.link = link;
  return r;
}

// core/src/text/font-size.ts
var SIZE_KEYWORDS = {
  "xx-small": 9,
  "x-small": 10,
  small: 13,
  medium: 16,
  large: 18,
  "x-large": 24,
  "xx-large": 32
};
var PX_PER = {
  "": 1,
  px: 1,
  pt: 4 / 3,
  pc: 16,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
  rem: 16
};
var RELATIVE = { em: 1, ex: 0.5, ch: 0.5, "%": 0.01 };
var RE_FONT_SIZE = /^(\d+(?:\.\d+)?|\.\d+)([a-z%]*)$/i;
function fontSizePx(value, base) {
  if (typeof value !== "string" && typeof value !== "number") return void 0;
  const v = String(value).trim().toLowerCase();
  if (v === "smaller") return base / 1.2;
  if (v === "larger") return base * 1.2;
  if (SIZE_KEYWORDS[v] !== void 0) return SIZE_KEYWORDS[v];
  const m = RE_FONT_SIZE.exec(v);
  if (!m) return void 0;
  const n = Number(m[1]);
  const unit = m[2] ?? "";
  if (PX_PER[unit] !== void 0) return n * PX_PER[unit];
  if (RELATIVE[unit] !== void 0) return n * RELATIVE[unit] * base;
  return void 0;
}

// core/src/text/label-source.ts
var RE_QUOTED_MARKDOWN = /^"`([^`]*)`"$/;
var RE_WRITTEN_BREAK = /\$\$[\s\S]*?\$\$|\\n/gi;
var RE_BLANK_LINES = /\n\s*\n/g;
var RE_BR = /^<br\s*\/?>$/i;
var RE_READ = /[`\\\n]/;
var RE_END = /[\0- >]/;
function withoutEndBreaks(text) {
  for (let end = text.length; ; ) {
    while (text[end - 1] <= " ") end--;
    const open = text.lastIndexOf("<", end - 1);
    if (!RE_BR.test(text.slice(open, end))) return text.slice(0, end);
    end = open;
  }
}
function labelSource(label, options, config) {
  const read = RE_READ.test(label) || RE_END.test(label.slice(-1));
  const quoted = options?.markdown || !read ? void 0 : RE_QUOTED_MARKDOWN.exec(label.trim())?.[1];
  return {
    // Blank lines between written lines go.
    text: read ? withoutEndBreaks(
      (quoted ?? label).replace(RE_WRITTEN_BREAK, (m) => m[2] ? m : "<br>").replace(RE_BLANK_LINES, "\n")
    ) : label,
    markup: options?.markdown || quoted !== void 0 || config?.markdownAlwaysOn ? "markdown" : "plain"
  };
}

// core/src/svg/declarations.ts
var FONT_SIZES = /* @__PURE__ */ new Set([
  "xx-small",
  "x-small",
  "small",
  "medium",
  "large",
  "x-large",
  "xx-large",
  "smaller",
  "larger"
]);
var WEIGHTS = /* @__PURE__ */ new Set([
  "normal",
  "bold",
  "bolder",
  "lighter",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900"
]);
var DECORATIONS = /* @__PURE__ */ new Set(["none", "underline", "overline", "line-through"]);
var oneOf = (set) => (_v, lower) => set.has(lower) ? lower : void 0;
var FONT_STYLES = /* @__PURE__ */ new Set(["normal", "italic", "oblique"]);
var LINE_CAPS = /* @__PURE__ */ new Set(["butt", "round", "square"]);
var LINE_JOINS = /* @__PURE__ */ new Set(["miter", "round", "bevel"]);
var VALUE_CHECKS = {
  blend: oneOf(BLEND_MODES),
  color: checkCssColor,
  length: checkLength,
  size: (v, lower) => FONT_SIZES.has(lower) ? lower : checkLength(v),
  spacing: (v, lower) => lower === "normal" ? lower : checkLength(v),
  opacity: (v) => RE_NUMBER.test(v) ? v : void 0,
  dash: (v, lower) => {
    if (lower === "none") return lower;
    const parts = v.split(/[\s,]+/).filter((p) => p !== "");
    return parts.length > 0 && parts.length <= 32 && parts.every((p) => RE_LENGTH.test(p)) ? parts.join(" ") : void 0;
  },
  weight: oneOf(WEIGHTS),
  fontStyle: oneOf(FONT_STYLES),
  family: fontFamilyValue,
  decoration: (_v, lower) => {
    const words = lower.split(/\s+/);
    return words.length <= 3 && words.every((w) => DECORATIONS.has(w)) ? words.join(" ") : void 0;
  },
  cap: oneOf(LINE_CAPS),
  join: oneOf(LINE_JOINS)
};
function checkValue(kind, v) {
  return VALUE_CHECKS[kind](v, v.toLowerCase());
}
var EMPTY = Object.freeze({ shape: Object.freeze({}), text: Object.freeze({}) });
function openParen(s) {
  let depth = 0;
  for (const c of s) {
    if (c === "(") depth++;
    else if (c === ")" && depth > 0) depth--;
  }
  return depth > 0;
}
function joinStyle(declarations) {
  if (declarations.length < 2) return declarations;
  const out = [];
  for (const piece of declarations) {
    const prev = out.at(-1);
    if (prev !== void 0 && !piece.includes(":") && piece.trim() !== "" && (openParen(prev) || /^\s*font-family\s*:/i.test(prev))) {
      out[out.length - 1] = prev.trimEnd() + ", " + piece.trim();
    } else out.push(piece);
  }
  return out;
}
function setProperty(shape, text, prop, value, target) {
  if (target === "style") {
    shape.style = prop + ":" + value;
    return;
  }
  if (target !== "text") shape[prop] = value;
  if (target !== "shape") text[prop === "color" ? "fill" : prop] = value;
}
function applyDeclaration(decl, shape, text, warn) {
  const at = decl.indexOf(":");
  const prop = (at < 0 ? decl : decl.slice(0, at)).trim().toLowerCase();
  if (prop === "") return false;
  const entry = Object.hasOwn(PROPERTIES, prop) ? PROPERTIES[prop] : void 0;
  if (entry === void 0 || at < 0) {
    warn?.({
      code: "STYLE_PROPERTY_DROPPED",
      message: `Style property ${JSON.stringify(prop.slice(0, 60))} is not supported and was dropped.`
    });
    return false;
  }
  const raw = declarationValue(decl.slice(at + 1));
  const value = isSafeStyleValue(raw) ? checkValue(entry[0], raw) : void 0;
  if (value === void 0) {
    warn?.({
      code: "STYLE_VALUE_DROPPED",
      message: `Value ${JSON.stringify(raw.slice(0, 60))} for ${prop} is not allowed and was dropped.`
    });
    return false;
  }
  setProperty(shape, text, prop, value, entry[1]);
  return true;
}
function checkStyle(declarations, warn, joined) {
  if (declarations.length === 0) return EMPTY;
  const shape = {};
  const text = {};
  let any = false;
  for (const decl of joined ? declarations : joinStyle(declarations)) {
    if (applyDeclaration(decl, shape, text, warn)) any = true;
  }
  return any ? { shape, text } : EMPTY;
}

// core/src/parser-kit/ast.ts
var NO_AST_ID = "";
function callbackArgs(id, args) {
  if (args === void 0) return [id];
  let after = 0;
  for (const c of args) if (c === '"') after++;
  const out = [];
  let from = 0;
  for (let i = 0; i <= args.length; i++) {
    const c = args[i];
    if (c === '"') after--;
    else if (i === args.length || c === "," && after % 2 === 0) {
      const item = args.slice(from, i).trim();
      out.push(item.startsWith('"') && item.endsWith('"') ? item.slice(1, -1) : item);
      from = i + 1;
    }
  }
  return out;
}
function esc2(name) {
  for (let i = 0; i < name.length; i++) {
    const c = name.charCodeAt(i);
    if (c === PERCENT || c === GT || c === AT || c === HASH) {
      return name.replace(/[%>@#]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
    }
  }
  return name;
}
function bump(seen, key) {
  const n = (seen.get(key) ?? 0) + 1;
  seen.set(key, n);
  return n;
}
function nodeId(name) {
  return `n:${esc2(name)}`;
}
var AstIds = class {
  nodes = /* @__PURE__ */ new Map();
  edges = /* @__PURE__ */ new Map();
  subgraphs = /* @__PURE__ */ new Map();
  statements = /* @__PURE__ */ new Map();
  /** `n:<name>`, then `n:<name>@2`, `@3`, … for later mentions. */
  node(name) {
    const n = bump(this.nodes, name);
    const id = nodeId(name);
    return n === 1 ? id : `${id}@${n}`;
  }
  /** `e:<from>><to>`, then `#2`, `#3`, … for parallel edges. */
  edge(from, to) {
    let ends = this.edges.get(from);
    if (!ends) this.edges.set(from, ends = /* @__PURE__ */ new Map());
    const n = bump(ends, to);
    const id = `e:${esc2(from)}>${esc2(to)}`;
    return n === 1 ? id : `${id}#${n}`;
  }
  /** `s:<id>`, then `@2`, … if the same subgraph id is opened again. */
  subgraph(name) {
    const n = bump(this.subgraphs, name);
    const id = `s:${esc2(name)}`;
    return n === 1 ? id : `${id}@${n}`;
  }
  /** `<kind>:<n>`: 1-based ordinal among the statements of `kind` with no user name. */
  statement(kind) {
    return `${kind}:${bump(this.statements, kind)}`;
  }
};

export {
  fontSizePx,
  entityAt,
  decodeEntities,
  formattingTagAt,
  checkUrl,
  checkImageUrl,
  checkLinkTarget,
  RE_ESCAPABLE,
  tagEnd,
  mdLinkAt,
  scanAnchorAt,
  layoutLiteralLine,
  layoutLabel,
  markdownLines,
  emphasisAt,
  labelSource,
  joinStyle,
  checkStyle,
  NO_AST_ID,
  callbackArgs,
  nodeId,
  AstIds
};

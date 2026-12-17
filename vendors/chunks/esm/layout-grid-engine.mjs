import {
  MermaidError
} from "./chunk-VVXL4NBI.mjs";

// layout-grid/src/lines.ts
var CORNER = 6;
var CLEAR = 22;
var STUB = 18;
var LANE = 12;
var OUTER = 2;
var SLOT = 8;
var APART = 24;
var NEAR = 2;
var span = (r, axis) => axis === "x" ? [r.x0, r.x1] : [r.y0, r.y1];
var ALL = [-Infinity, Infinity];
function merged(spans) {
  const out = [];
  for (const [lo, hi] of [...spans].sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const last = out[out.length - 1];
    if (last && lo <= last[1]) last[1] = Math.max(last[1], hi);
    else out.push([lo, hi]);
  }
  return out;
}
function lanes(lo, hi, coarse) {
  const half = (hi - lo) / 2;
  if (half <= 0) return [];
  const off = Math.min(LANE, half - CLEAR);
  return !coarse && off >= SLOT ? [lo + half - off, lo + half, lo + half + off] : [lo + half];
}
function outerLanes(edge, dir, limit, count) {
  const bound = limit === void 0 ? Infinity : (limit - edge) * dir - CORNER;
  const out = [];
  for (let k = 0; k < count; k++) {
    const off = CLEAR + k * LANE;
    if (off <= bound) out.push(edge + dir * off);
    else if (k === 0 && bound >= LANE) out.push(edge + dir * bound);
  }
  return out;
}
function gapLanes(rects, axis, [limit, along2], coarse, out) {
  const m = merged(rects.map((r) => span(r, axis)));
  if (m.length === 0) return;
  const at = [];
  for (let i = 1; i < m.length; i++) at.push(...lanes(m[i - 1][1], m[i][0], coarse));
  const count = coarse ? 1 : OUTER;
  at.push(
    ...outerLanes(m[0][0], -1, limit?.[0], count),
    ...outerLanes(m[m.length - 1][1], 1, limit?.[1], count)
  );
  for (const v of at)
    out.push({
      upright: axis === "x",
      at: v,
      lo: along2[0],
      hi: along2[1],
      solid: true,
      rays: false
    });
}
function bandLanes(rects, axis, coarse, out) {
  const other = axis === "x" ? "y" : "x";
  const sorted = [...rects].sort((a, b) => span(a, other)[0] - span(b, other)[0]);
  let band = [];
  let start = 0;
  let end = -Infinity;
  const flush = () => {
    const m = merged(band.map((r) => span(r, axis)));
    for (let i = 1; i < m.length; i++) {
      for (const at of lanes(m[i - 1][1], m[i][0], coarse))
        out.push({ upright: axis === "x", at, lo: start, hi: end, solid: true, rays: true });
    }
  };
  for (const r of sorted) {
    const [lo, hi] = span(r, other);
    if (lo > end) {
      flush();
      band = [];
      start = lo;
    }
    band.push(r);
    end = Math.max(end, hi);
  }
  flush();
}
function slots([lo, hi], demand, more, coarse) {
  const mid2 = (lo + hi) / 2;
  const room = (hi - lo) / 2 - CORNER;
  const out = [mid2, ...more];
  if (!coarse && demand.degree > 1 && room >= SLOT) {
    const o = room >= APART ? APART : SLOT;
    out.push(mid2 - o, mid2 + o);
    if (demand.degree > 3 && room >= 2 * o) out.push(mid2 - 2 * o, mid2 + 2 * o);
  }
  for (const o of demand.offsets) if (Math.abs(o) <= room) out.push(mid2 + o);
  return out;
}
function ordered(must, may) {
  const all = [
    ...must.map((v) => [v, true]),
    ...may.map((v) => [v, false])
  ];
  all.sort((a, b) => a[0] - b[0] || Number(b[1]) - Number(a[1]));
  const out = [];
  const kept = [];
  for (const [v, needed] of all) {
    const last = out.length - 1;
    if (needed) {
      if (last >= 0 && out[last] === v) continue;
      if (last >= 0 && !kept[last] && v - out[last] < NEAR) {
        out.pop();
        kept.pop();
      }
    } else if (last >= 0 && v - out[last] < NEAR) continue;
    out.push(v);
    kept.push(needed);
  }
  return Float64Array.from(out);
}
function lineOf(a, v) {
  let i = 0;
  for (let hi = a.length; i < hi; ) {
    const mid2 = i + hi >> 1;
    if (a[mid2] < v) i = mid2 + 1;
    else hi = mid2;
  }
  if (i < a.length && a[i] === v) return i;
  const before = i > 0 && v - a[i - 1] < NEAR ? i - 1 : -1;
  const after = i < a.length && a[i] - v < NEAR ? i : -1;
  if (before >= 0 && after >= 0) return v - a[before] <= a[after] - v ? before : after;
  return Math.max(before, after);
}
function boxTracks(scene, demands, coarse) {
  const out = [];
  for (const [i, demand] of demands) {
    const b = scene.boxes[i];
    const solid = b.kind === "group";
    for (const at of slots([b.x0, b.x1], demand, demand.xs, coarse))
      out.push({ upright: true, at, lo: b.y0, hi: b.y1, solid, rays: true });
    for (const at of slots([b.y0, b.y1], demand, demand.ys, coarse))
      out.push({ upright: false, at, lo: b.x0, hi: b.x1, solid, rays: true });
  }
  return out;
}
function titleLanes(scene, out) {
  for (const [group, title] of scene.titles) {
    const g = scene.boxes[group];
    const t = scene.boxes[title];
    for (const at of [t.x0 - NEAR, t.x1 + NEAR]) {
      if (at < g.x0 + CORNER || at > g.x1 - CORNER) continue;
      out.push({ upright: true, at, lo: g.y0, hi: g.y1, solid: true, rays: true });
    }
  }
}
function laneTracks(scene, coarse) {
  const out = [];
  titleLanes(scene, out);
  for (const [container, items] of scene.children) {
    const rects = items.map((i) => scene.boxes[i]);
    const own = container < 0 ? void 0 : scene.boxes[container];
    for (const axis of ["x", "y"]) {
      const along2 = own ? span(own, axis === "x" ? "y" : "x") : ALL;
      gapLanes(rects, axis, [own && span(own, axis), along2], coarse, out);
      bandLanes(rects, axis, coarse, out);
    }
  }
  return out;
}
function latticeLines(scene, demands, coarse) {
  const must = { x: [], y: [] };
  const may = { x: [], y: [] };
  const fixed = boxTracks(scene, demands, coarse);
  const free = laneTracks(scene, coarse);
  for (const t of fixed) must[t.upright ? "x" : "y"].push(t.at);
  for (const t of free) may[t.upright ? "x" : "y"].push(t.at);
  return { xs: ordered(must.x, may.x), ys: ordered(must.y, may.y), tracks: [...fixed, ...free] };
}

// layout-grid/src/lattice.ts
function lowerBound(a, v) {
  let lo = 0;
  let hi = a.length;
  while (lo < hi) {
    const mid2 = lo + hi >> 1;
    if (a[mid2] < v) lo = mid2 + 1;
    else hi = mid2;
  }
  return lo;
}
var wall = (b, i, upright2) => upright2 ? { lo: b.y0, hi: b.y1, from: b.x0, to: b.x1, owner: i + 1 } : { lo: b.x0, hi: b.x1, from: b.y0, to: b.y1, owner: i + 1 };
var joined = (spans) => merged(spans).filter(([lo, hi]) => hi > lo);
function outside(lo, hi, solids, out) {
  let from = lo;
  for (const s of solids) {
    if (s.hi <= from || s.hi <= s.lo) continue;
    if (s.lo >= hi) break;
    if (s.lo > from) out.push([from, s.lo]);
    from = s.hi;
  }
  if (hi > from) out.push([from, hi]);
}
function rays(t, solids, extent, out) {
  let up = extent[1];
  let down = extent[0];
  for (const s of solids) {
    if (s.hi <= s.lo) continue;
    if (s.hi > t.hi) up = Math.min(up, Math.max(t.hi, s.lo));
    if (s.lo < t.lo) down = Math.max(down, Math.min(t.lo, s.hi));
  }
  out.push([t.hi, up], [down, t.lo]);
}
function openLines(scene, lines, upright2, extent) {
  const at = upright2 ? lines.xs : lines.ys;
  const tracks2 = Array.from(at, () => []);
  for (const t of lines.tracks) {
    const k = t.upright === upright2 ? lineOf(at, t.at) : -1;
    if (k >= 0) tracks2[k].push(t);
  }
  const walls = scene.boxes.map((b, i) => wall(b, i, upright2));
  const solids = walls.filter((_, i) => scene.boxes[i].kind !== "group");
  const groups = walls.filter((_, i) => scene.boxes[i].kind === "group");
  solids.sort((a, b) => a.lo - b.lo);
  return tracks2.map((list, k) => {
    const v = at[k];
    const on = (w) => w.from <= v && v <= w.to;
    const blocked = solids.filter(on);
    const spans = [];
    for (const t of list) {
      if (t.solid) outside(Math.max(t.lo, extent[0]), Math.min(t.hi, extent[1]), blocked, spans);
      if (t.rays) rays(t, blocked, extent, spans);
    }
    return { at: v, spans: joined(spans), groups: groups.filter(on) };
  });
}
function spanAt(spans, v) {
  let lo = 0;
  let hi = spans.length - 1;
  while (lo <= hi) {
    const mid2 = lo + hi >> 1;
    const s = spans[mid2];
    if (v < s[0]) hi = mid2 - 1;
    else if (v > s[1]) lo = mid2 + 1;
    else return mid2;
  }
  return -1;
}
function crossing(c, x, y) {
  let row = c.ids.get(y);
  if (!row) c.ids.set(y, row = /* @__PURE__ */ new Map());
  let id = row.get(x);
  if (id === void 0) {
    id = c.x.length;
    row.set(x, id);
    c.x.push(x);
    c.y.push(y);
  }
  return id;
}
function ownCrossings(c, line, upright2, list) {
  const add = (v) => list.push(upright2 ? crossing(c, line.at, v) : crossing(c, v, line.at));
  for (const [lo, hi] of line.spans) {
    add(lo);
    add(hi);
    for (const g of line.groups) {
      if (g.lo > lo && g.lo < hi) add(g.lo);
      if (g.hi > lo && g.hi < hi) add(g.hi);
    }
  }
}
function meet(c, rows, columns, most) {
  const ys = rows.map((r) => r.at);
  columns.forEach((column, i) => {
    for (const [lo, hi] of c.x.length > most ? [] : column.spans) {
      for (let j = lowerBound(ys, lo); j < rows.length && ys[j] <= hi; j++) {
        if (spanAt(rows[j].spans, column.at) < 0) continue;
        const id = crossing(c, column.at, ys[j]);
        c.rows[j].push(id);
        c.columns[i].push(id);
      }
    }
  });
}
function ownerAt(line, v) {
  let owner = 0;
  for (const g of line.groups) if (g.lo <= v && v <= g.hi) owner = g.owner;
  return owner;
}
function link(l, lines, lists, forward) {
  const along2 = forward === 0 ? l.x : l.y;
  const box = forward === 0 ? l.boxH : l.boxV;
  const on = lists.map((list, k) => {
    const line = lines[k];
    const ids = Int32Array.from(new Set(list)).sort((a, b) => along2[a] - along2[b]);
    for (let i = 0; i + 1 < ids.length; i++) {
      const [a, b] = [ids[i], ids[i + 1]];
      const s = spanAt(line.spans, along2[a]);
      if (s < 0 || line.spans[s][1] < along2[b]) continue;
      l.next[a * 4 + forward] = b;
      l.next[b * 4 + forward + 2] = a;
      box[a] = ownerAt(line, (along2[a] + along2[b]) / 2);
    }
    return ids;
  });
  return { at: Float64Array.from(lines, (line) => line.at), on };
}
function extents(scene, lines) {
  const x = [lines.xs[0] ?? 0, lines.xs[lines.xs.length - 1] ?? 0];
  const y = [lines.ys[0] ?? 0, lines.ys[lines.ys.length - 1] ?? 0];
  for (const b of scene.boxes) {
    x[0] = Math.min(x[0], b.x0);
    x[1] = Math.max(x[1], b.x1);
    y[0] = Math.min(y[0], b.y0);
    y[1] = Math.max(y[1], b.y1);
  }
  return [x, y];
}
function buildLattice(scene, lines, most) {
  const [ex, ey] = extents(scene, lines);
  const columns = openLines(scene, lines, true, ey);
  const rows = openLines(scene, lines, false, ex);
  const c = {
    x: [],
    y: [],
    ids: /* @__PURE__ */ new Map(),
    rows: rows.map(() => []),
    columns: columns.map(() => [])
  };
  rows.forEach((line, k) => ownCrossings(c, line, false, c.rows[k]));
  columns.forEach((line, k) => ownCrossings(c, line, true, c.columns[k]));
  meet(c, rows, columns, most);
  const count = c.x.length;
  if (count > most) return void 0;
  const l = {
    count,
    x: Float64Array.from(c.x),
    y: Float64Array.from(c.y),
    next: new Int32Array(count * 4).fill(-1),
    boxH: new Int32Array(count),
    boxV: new Int32Array(count),
    labelH: new Int32Array(count),
    labelV: new Int32Array(count),
    usedH: new Uint16Array(count),
    usedV: new Uint16Array(count),
    levelAt: new Uint16Array(count),
    uprightAt: new Uint16Array(count),
    rows: { at: new Float64Array(0), on: [] },
    columns: { at: new Float64Array(0), on: [] }
  };
  l.rows = link(l, rows, c.rows, 0);
  l.columns = link(l, columns, c.columns, 1);
  return l;
}
var isLevel = (l, a, b) => l.y[a] === l.y[b];
var arcOf = (l, a, b) => l.x[a] < l.x[b] || l.y[a] < l.y[b] ? a : b;
function paintLines(l, index, forward, across, alongSpan, value) {
  const along2 = forward === 0 ? l.x : l.y;
  const label = forward === 0 ? l.labelH : l.labelV;
  for (let k = lowerBound(index.at, across[0]); k < index.at.length; k++) {
    if (index.at[k] > across[1]) break;
    for (const v of index.on[k]) {
      const to = l.next[v * 4 + forward];
      if (to >= 0 && along2[v] < alongSpan[1] && along2[to] > alongSpan[0]) label[v] = value;
    }
  }
}
function paintLabel(l, r, value) {
  paintLines(l, l.rows, 0, [r.y0, r.y1], [r.x0, r.x1], value);
  paintLines(l, l.columns, 1, [r.x0, r.x1], [r.y0, r.y1], value);
}
function crossingOn(l, index, forward, k, v) {
  const along2 = forward === 0 ? l.x : l.y;
  const ids = index.on[k];
  let lo = 0;
  let hi = ids.length;
  while (lo < hi) {
    const mid2 = lo + hi >> 1;
    if (along2[ids[mid2]] < v) lo = mid2 + 1;
    else hi = mid2;
  }
  return lo < ids.length && along2[ids[lo]] === v ? ids[lo] : -1;
}
function mark(l, path, by) {
  for (let k = 0; k + 1 < path.length; k++) {
    const [a, b] = [path[k], path[k + 1]];
    const level = isLevel(l, a, b);
    const used = level ? l.usedH : l.usedV;
    const at = level ? l.levelAt : l.uprightAt;
    used[arcOf(l, a, b)] += by;
    at[a] += by;
    at[b] += by;
  }
}

// layout-grid/src/edges.ts
var mid = (a, b) => (a + b) / 2;
function turning(s, t) {
  const right = t.x0 >= s.x1;
  const down = t.y0 >= s.y1;
  const gapX = right ? t.x0 - s.x1 : s.x0 - t.x1;
  const gapY = down ? t.y0 - s.y1 : s.y0 - t.y1;
  const sx = mid(s.x0, s.x1);
  const sy = mid(s.y0, s.y1);
  const tx = mid(t.x0, t.x1);
  const ty = mid(t.y0, t.y1);
  if (gapY >= gapX) {
    const [from2, to2] = down ? [s.y1, t.y0] : [s.y0, t.y1];
    const y = mid(from2, to2);
    return {
      points: [sx, from2, sx, y, tx, y, tx, to2],
      ports: down ? { source: "bottom", target: "top" } : { source: "top", target: "bottom" }
    };
  }
  const [from, to] = right ? [s.x1, t.x0] : [s.x0, t.x1];
  const x = mid(from, to);
  return {
    points: [from, sy, x, sy, x, ty, to, ty],
    ports: right ? { source: "right", target: "left" } : { source: "left", target: "right" }
  };
}
function route(s, t) {
  const x0 = Math.max(s.x0, t.x0);
  const x1 = Math.min(s.x1, t.x1);
  const y0 = Math.max(s.y0, t.y0);
  const y1 = Math.min(s.y1, t.y1);
  const acrossX = x0 <= x1;
  const acrossY = y0 <= y1;
  if (acrossX && acrossY) {
    const x = mid(x0, x1);
    return { points: [x, s.y1, x, t.y1], ports: { source: "bottom", target: "bottom" } };
  }
  if (acrossX) {
    const x = mid(x0, x1);
    return t.y0 >= s.y1 ? { points: [x, s.y1, x, t.y0], ports: { source: "bottom", target: "top" } } : { points: [x, s.y0, x, t.y1], ports: { source: "top", target: "bottom" } };
  }
  if (acrossY) {
    const y = mid(y0, y1);
    return t.x0 >= s.x1 ? { points: [s.x1, y, t.x0, y], ports: { source: "right", target: "left" } } : { points: [s.x0, y, t.x1, y], ports: { source: "left", target: "right" } };
  }
  return turning(s, t);
}
function toRoute(p) {
  const out = [];
  for (let i = 0; i < p.length; i += 2) {
    const j = i === 0 ? 2 : i;
    out.push({ x: p[i], y: p[i + 1], axis: Math.abs(p[j - 2] - p[j]) < 0.01 ? "v" : "h" });
  }
  return out;
}

// layout-grid/src/loops.ts
var PORT_GAP = 18;
var APPROACH = 14;
var TRACK = 18;
var STEP = 4;
var CORNER2 = 4;
var SHOULDER = 20;
var CLEAR2 = 6;
var MARGIN = 2;
function around(points) {
  return {
    x0: Math.min(...points.map((p) => p.x)),
    y0: Math.min(...points.map((p) => p.y)),
    x1: Math.max(...points.map((p) => p.x)),
    y1: Math.max(...points.map((p) => p.y))
  };
}
var flat = (points) => points.flatMap((p) => [p.x, p.y]);
function loopOn(b, side, index, label, at, tight = false) {
  const upright2 = side === "left" || side === "right";
  const [lo, hi] = upright2 ? [b.y0, b.y1] : [b.x0, b.x1];
  const mid2 = at ?? (lo + hi) / 2;
  const size = label ?? { width: 0, height: 0 };
  const [along2, across] = upright2 ? [size.height, size.width] : [size.width, size.height];
  const half = Math.min(PORT_GAP / 2 + index * STEP, mid2 - lo, hi - mid2);
  const wide = label ? Math.max(half, (along2 + 2 * CLEAR2 + MARGIN) / 2) : half;
  let depth = (APPROACH + (index + 1) * TRACK) / (tight ? 2 : 1);
  if (label) depth = Math.max(depth, across / 2 + CLEAR2);
  let local;
  if (wide <= half || Math.min(mid2 - wide - lo, hi - mid2 - wide) >= CORNER2) {
    local = [
      [mid2 - wide, 0],
      [mid2 - wide, depth],
      [mid2 + wide, depth],
      [mid2 + wide, 0]
    ];
  } else {
    depth = Math.max(depth, SHOULDER + across / 2 + CLEAR2);
    local = [
      [mid2 - half, 0],
      [mid2 - half, SHOULDER],
      [mid2 - wide, SHOULDER],
      [mid2 - wide, depth],
      [mid2 + wide, depth],
      [mid2 + wide, SHOULDER],
      [mid2 + half, SHOULDER],
      [mid2 + half, 0]
    ];
  }
  const sign = side === "left" || side === "top" ? -1 : 1;
  const edge = { left: b.x0, right: b.x1, top: b.y0, bottom: b.y1 }[side];
  const world = (u, out) => upright2 ? { x: edge + sign * out, y: u } : { x: u, y: edge + sign * out };
  const reach2 = Math.max(wide, along2 / 2);
  return {
    points: flat(local.map(([u, out]) => world(u, out))),
    label: world(mid2, depth),
    bounds: [
      around([world(mid2 - reach2, 0), world(mid2 + reach2, 0), world(mid2, depth + across / 2)])
    ]
  };
}
function mastOn(b, side, label, m) {
  const d = m.up ? -1 : 1;
  const half = Math.min(PORT_GAP / 2, m.room / 4);
  const [inner, outer] = [m.at + d * half, m.at - d * half];
  const [o1, o2] = [APPROACH, APPROACH + 2 * half];
  const far = m.level + d * (label.height / 2 + CLEAR2);
  const length3 = label.width + 2 * CLEAR2 + MARGIN;
  const [from, end] = m.away ? [o1, o2 + length3] : [o2, o1 - length3];
  const local = [
    [m.away ? inner : outer, 0],
    [m.away ? inner : outer, from],
    [far, from],
    [far, end],
    [m.level, end],
    [m.level, o1 + o2 - from],
    [m.away ? outer : inner, o1 + o2 - from],
    [m.away ? outer : inner, 0]
  ];
  const sign = side === "left" ? -1 : 1;
  const edge = side === "left" ? b.x0 : b.x1;
  const world = (u, out) => ({ x: edge + sign * out, y: u });
  return {
    points: flat(local.map(([u, out]) => world(u, out))),
    label: world(far, (from + end) / 2),
    bounds: [
      around([world(outer, 0), world(m.level, o2)]),
      around([world(m.level, from), world(far + d * label.height / 2, end)])
    ]
  };
}

// layout-grid/src/ports.ts
var PRICE = {
  /** Per px from where the edge wants its port. */
  off: 0.5,
  /** Less than `APART` from a port of another edge, or less than a slot from a parallel edge's. */
  near: 60,
  /** On a port another edge has taken. */
  taken: 300,
  /** Under or over a group's title. */
  title: 200
};
var SIDES = ["right", "bottom", "left", "top"];
function crowding(end, side, at) {
  let cost = 0;
  for (const t of end.taken) {
    if (t.side !== side) continue;
    const d = Math.abs(t.at - at);
    if (d < 0.5) cost = Math.max(cost, PRICE.taken);
    else if (d < (t.pair === end.pair ? SLOT : APART) - 0.5) cost = Math.max(cost, PRICE.near);
  }
  return cost;
}
function atTitle(end, side, at) {
  const t = end.title;
  if (!t || side === "left" || side === "right") return false;
  const low = t.y0 - end.box.y0 > end.box.y1 - t.y1;
  return side === "bottom" === low && at >= t.x0 && at <= t.x1;
}
function portsOf(l, end, leaving) {
  return SIDES.flatMap(
    (side, outward) => sidePorts(l, end, side, leaving !== end.inside ? outward : outward ^ 2, leaving)
  );
}
function sidePorts(l, end, side, dir, leaving) {
  const out = [];
  const b = end.box;
  const level = side === "top" || side === "bottom";
  const [index, lo, hi] = level ? [l.columns, b.x0, b.x1] : [l.rows, b.y0, b.y1];
  const where = { left: b.x0, right: b.x1, top: b.y0, bottom: b.y1 }[side];
  const clear = Math.min(CORNER, (hi - lo) / 2);
  const want = level ? end.want.x : end.want.y;
  for (let k = lowerBound(index.at, lo + clear - 1e-9); k < index.at.length; k++) {
    const at = index.at[k];
    if (at > hi - clear + 1e-9) break;
    const v = crossingOn(l, index, level ? 1 : 0, k, where);
    if (v < 0 || l.next[v * 4 + (leaving ? dir : dir ^ 2)] < 0) continue;
    const title = atTitle(end, side, at) ? PRICE.title : 0;
    out.push({
      at: v,
      dir,
      cost: PRICE.off * Math.abs(at - want) + crowding(end, side, at) + title
    });
  }
  return out;
}
function sideOf(end, dir, leaving) {
  return SIDES[leaving !== end.inside ? dir : dir ^ 2];
}

// layout-grid/src/scene.ts
var TITLE_ROOM = 6;
function titleWall(t, g) {
  return {
    x0: Math.max(g.x0, t.x0 - TITLE_ROOM),
    y0: Math.max(g.y0, t.y0 - TITLE_ROOM),
    x1: Math.min(g.x1, t.x1 + TITLE_ROOM),
    y1: Math.min(g.y1, t.y1 + TITLE_ROOM)
  };
}
var rectAt = (p, s) => ({
  x0: p.x - s.width / 2,
  y0: p.y - s.height / 2,
  x1: p.x + s.width / 2,
  y1: p.y + s.height / 2
});
function buildScene(graph, placed, depth) {
  const groups = [...graph.groups].sort((a, b) => depth.get(a.id) - depth.get(b.id));
  const boxes = [];
  const at = /* @__PURE__ */ new Map();
  const children = /* @__PURE__ */ new Map([[-1, []]]);
  const titles2 = /* @__PURE__ */ new Map();
  const add = (id, kind, r, parent) => {
    const up = parent !== void 0 && depth.has(parent) ? at.get(parent) : -1;
    if (kind === "title") titles2.set(up, boxes.length);
    else {
      at.set(id, boxes.length);
      children.get(up).push(boxes.length);
      if (kind === "group") children.set(boxes.length, []);
    }
    boxes.push({ ...r, id, kind, parent: up });
  };
  for (const g of groups) {
    const b = placed.groups.get(g.id);
    add(g.id, "group", rectAt(b, b), g.parent);
  }
  for (const g of groups) {
    if (!g.title) continue;
    const text = rectAt(placed.groups.get(g.id).title, g.title);
    add(g.id, "title", titleWall(text, boxes[at.get(g.id)]), g.id);
  }
  for (const n of graph.nodes) {
    const b = placed.nodes.get(n.id);
    add(n.id, "node", rectAt(b, b), n.parent);
  }
  return { boxes, at, children, titles: titles2 };
}
function around2(scene, i) {
  const out = [];
  for (let p = scene.boxes[i].parent; p >= 0; p = scene.boxes[p].parent) out.push(p);
  return out;
}

// layout-grid/src/search.ts
var COST = {
  /** A turn. */
  turn: 30,
  /** A turn less than `STUB` from the port the route left or reaches. */
  stub: 120,
  /** A turn on a line another route runs on. */
  touch: 20,
  /** Crossing another route. */
  cross: 20,
  /** Running along an arc another route runs along: this much, and `sharePx` per px. */
  share: 150,
  sharePx: 3,
  /** Running through an arc of another edge's label. */
  label: 400
};
function workspace(l, boxes) {
  const states = l.count * 4;
  return {
    cost: new Float64Array(states),
    parent: new Int32Array(states),
    epoch: new Uint32Array(states),
    run: new Float32Array(states),
    flags: new Uint8Array(states),
    now: 0,
    open: new Uint32Array(boxes + 1)
  };
}
var CLOSED = 1;
var FIRST = 2;
var GOAL = 4;
var START = 8;
var Heap = class {
  f = [];
  h = [];
  n = [];
  s = [];
  count = 0;
  get size() {
    return this.s.length;
  }
  less(a, b) {
    if (this.f[a] !== this.f[b]) return this.f[a] < this.f[b];
    if (this.h[a] !== this.h[b]) return this.h[a] < this.h[b];
    return this.n[a] < this.n[b];
  }
  swap(a, b) {
    for (const x of [this.f, this.h, this.n, this.s]) {
      const t = x[a];
      x[a] = x[b];
      x[b] = t;
    }
  }
  push(f, h, state) {
    let i = this.s.length;
    this.f.push(f);
    this.h.push(h);
    this.n.push(this.count++);
    this.s.push(state);
    while (i > 0) {
      const up = i - 1 >> 1;
      if (!this.less(i, up)) break;
      this.swap(i, up);
      i = up;
    }
  }
  pop() {
    const top = this.s[0];
    const last = this.s.length - 1;
    this.swap(0, last);
    for (const x of [this.f, this.h, this.n, this.s]) x.pop();
    let i = 0;
    for (; ; ) {
      const a = 2 * i + 1;
      if (a >= last) break;
      const least = a + 1 < last && this.less(a + 1, a) ? a + 1 : a;
      if (!this.less(least, i)) break;
      this.swap(i, least);
      i = least;
    }
    return top;
  }
};
function left(l, q, v, dir) {
  if (q.inside) return 0;
  const g = q.goal;
  const x = l.x[v];
  const y = l.y[v];
  const dx = Math.max(g.x0 - x, 0, x - g.x1);
  const dy = Math.max(g.y0 - y, 0, y - g.y1);
  const level = (dir & 1) === 0;
  const forward = dir < 2 ? 1 : -1;
  const [at, lo, hi, across] = level ? [x, g.x0, g.x1, dy] : [y, g.y0, g.y1, dx];
  const behind = forward > 0 ? at > hi : at < lo;
  let turns = 2;
  if (across === 0) turns = behind ? 2 : 0;
  else if (!behind) turns = 1;
  return dx + dy + turns * COST.turn;
}
function crossed(l, v, dir) {
  return l.next[v * 4 + (dir + 1 & 3)] >= 0 || l.next[v * 4 + (dir + 3 & 3)] >= 0;
}
function traffic(r, level, arc, to, length3) {
  const { l, q } = r;
  let cost = 0;
  if ((level ? l.usedH : l.usedV)[arc] > 0) cost += COST.share + COST.sharePx * length3;
  const label = (level ? l.labelH : l.labelV)[arc];
  if (label !== 0 && label !== q.self) cost += COST.label;
  if ((level ? l.uprightAt : l.levelAt)[to] > 0) cost += COST.cross;
  return cost;
}
function mayTurn(r, v) {
  const turns = r.q.turns;
  if (!turns) return true;
  const x = r.l.x[v];
  const y = r.l.y[v];
  return turns.some((t) => x >= t.x0 && x <= t.x1 && y >= t.y0 && y <= t.y1);
}
function reach(r, target, from, cost, run, flags) {
  const { ws } = r;
  const now = ws.now;
  if (ws.epoch[target] === now && ((ws.flags[target] & CLOSED) !== 0 || ws.cost[target] <= cost))
    return;
  ws.epoch[target] = now;
  ws.cost[target] = cost;
  ws.parent[target] = from;
  ws.run[target] = run;
  ws.flags[target] = flags;
  if ((flags & GOAL) !== 0 && (r.best < 0 || cost < ws.cost[r.best])) r.best = target;
  const h = (flags & GOAL) !== 0 ? 0 : left(r.l, r.q, target >> 2, target & 3);
  r.heap.push(cost + h, h, target);
}
function turnCost(r, state) {
  const { l, ws } = r;
  const at = state >> 2;
  let cost = COST.turn;
  if ((ws.flags[state] & FIRST) !== 0 && ws.run[state] < STUB) cost += COST.stub;
  if (l.levelAt[at] > 0 || l.uprightAt[at] > 0) cost += COST.touch;
  return cost;
}
function passable(r, level, arc) {
  const owner = (level ? r.l.boxH : r.l.boxV)[arc];
  return owner === 0 || r.ws.open[owner] === r.ws.now;
}
function arrive(r, state, target, cost, run, flags) {
  const goal = r.goals.get(target);
  if (goal !== void 0) {
    reach(r, target, state, cost + goal + (run < STUB ? COST.stub : 0), run, GOAL);
    return true;
  }
  if (!crossed(r.l, target >> 2, target & 3) || !mayTurn(r, target >> 2)) return false;
  reach(r, target, state, cost, run, flags);
  return true;
}
function follow(r, state, dir) {
  const { l, ws } = r;
  const turn = dir !== (state & 3);
  const level = (dir & 1) === 0;
  const flags = turn ? 0 : ws.flags[state] & FIRST;
  let at = state >> 2;
  let cost = ws.cost[state] + (turn ? turnCost(r, state) : 0);
  let run = turn ? 0 : ws.run[state];
  for (; ; ) {
    const to = l.next[at * 4 + dir];
    const arc = dir < 2 ? at : to;
    if (to < 0 || !passable(r, level, arc)) return;
    const length3 = level ? Math.abs(l.x[to] - l.x[at]) : Math.abs(l.y[to] - l.y[at]);
    at = to;
    cost += length3 + traffic(r, level, arc, at, length3);
    run += length3;
    if (arrive(r, state, at * 4 + dir, cost, run, flags)) return;
  }
}
function expand(r, state) {
  const dir = state & 3;
  const start = (r.ws.flags[state] & START) !== 0;
  for (let next = 0; next < 4; next++) {
    if (next === (dir ^ 2) || start && next !== dir) continue;
    follow(r, state, next);
  }
}
function trace(l, ws, state) {
  const out = [state >> 2];
  for (let s = state; ws.parent[s] >= 0; s = ws.parent[s]) {
    const to = ws.parent[s] >> 2;
    const back = s & 3 ^ 2;
    for (let v = s >> 2; v !== to; ) out.push(v = l.next[v * 4 + back]);
  }
  return out.reverse();
}
function seed(r) {
  const { l, ws, q } = r;
  for (const p of q.from) {
    const state = p.at * 4 + p.dir;
    if (ws.epoch[state] === ws.now && ws.cost[state] <= p.cost) continue;
    ws.epoch[state] = ws.now;
    ws.cost[state] = p.cost;
    ws.parent[state] = -1;
    ws.run[state] = 0;
    ws.flags[state] = FIRST | START;
    const h = left(l, q, p.at, p.dir);
    r.heap.push(p.cost + h, h, state);
  }
}
function search(l, ws, q, budget) {
  ws.now++;
  const r = { l, ws, q, heap: new Heap(), goals: /* @__PURE__ */ new Map(), best: -1 };
  for (const p of q.to) r.goals.set(p.at * 4 + p.dir, p.cost);
  seed(r);
  for (let expanded = 0; r.heap.size > 0; ) {
    const state = r.heap.pop();
    const flags = ws.flags[state];
    if ((flags & CLOSED) !== 0) continue;
    if ((flags & GOAL) !== 0) return trace(l, ws, state);
    expanded++;
    if (r.best >= 0 && (expanded > budget.enough || budget.total <= 0)) return trace(l, ws, r.best);
    if (expanded > budget.search || budget.total <= 0) return "budget";
    budget.total--;
    ws.flags[state] = flags | CLOSED;
    expand(r, state);
  }
  return "none";
}

// layout-grid/src/router.ts
var LIMITS = {
  vertices: 3e5,
  search: 1e5,
  enough: 2e3,
  total: 2e6
};
var MANY = 64;
var FINE = 5e4;
var BAND = 64;
var codeUnits = (a, b) => Number(a > b) - Number(a < b);
var centre = (r) => ({
  x: (r.x0 + r.x1) / 2,
  y: (r.y0 + r.y1) / 2
});
function shared(a0, a1, b0, b1) {
  const lo = Math.max(a0, b0);
  const hi = Math.min(a1, b1);
  return lo < hi ? (lo + hi) / 2 : void 0;
}
function plansOf(graph, scene) {
  const plans = graph.edges.map((edge, index) => {
    const s = scene.at.get(edge.source);
    const t = scene.at.get(edge.target);
    return { edge, index, s, t, pair: `${Math.min(s, t)}:${Math.max(s, t)}`, lane: 0 };
  });
  const bundles = /* @__PURE__ */ new Map();
  for (const p of plans) {
    if (p.s === p.t) continue;
    const list = bundles.get(p.pair);
    if (list) list.push(p);
    else bundles.set(p.pair, [p]);
  }
  for (const bundle of bundles.values()) {
    bundle.sort((a, b) => Number(a.s > a.t) - Number(b.s > b.t) || codeUnits(a.edge.id, b.edge.id));
    bundle.forEach((p, k) => p.lane = (k - (bundle.length - 1) / 2) * SLOT);
  }
  return plans;
}
function facing(scene, p) {
  const a = scene.boxes[p.s];
  const b = scene.boxes[p.t];
  return shared(a.x0, a.x1, b.x0, b.x1) !== void 0 || shared(a.y0, a.y1, b.y0, b.y1) !== void 0;
}
function ordered2(scene, plans) {
  const length3 = (p) => {
    const a = centre(scene.boxes[p.s]);
    const b = centre(scene.boxes[p.t]);
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  };
  const keyed = plans.filter((p) => p.s !== p.t).map((p) => ({ p, facing: facing(scene, p), length: length3(p) }));
  keyed.sort(
    (a, b) => Number(b.facing) - Number(a.facing) || a.length - b.length || codeUnits(a.p.edge.source, b.p.edge.source) || codeUnits(a.p.edge.target, b.p.edge.target) || codeUnits(a.p.edge.id, b.p.edge.id)
  );
  return keyed.map((k) => k.p);
}
function wants(scene, p) {
  const a = scene.boxes[p.s];
  const b = scene.boxes[p.t];
  const x = shared(a.x0, a.x1, b.x0, b.x1);
  const y = shared(a.y0, a.y1, b.y0, b.y1);
  return x !== void 0 && y !== void 0 ? {} : { ...x === void 0 ? {} : { x }, ...y === void 0 ? {} : { y } };
}
function demandsOf(scene, plans) {
  const demands = /* @__PURE__ */ new Map();
  const demand = (box) => {
    let d = demands.get(box);
    if (!d) demands.set(box, d = { degree: 0, offsets: /* @__PURE__ */ new Set(), xs: [], ys: [] });
    return d;
  };
  for (const p of plans) {
    const w = p.s === p.t ? {} : wants(scene, p);
    for (const box of [p.s, p.t]) {
      const d = demand(box);
      d.degree++;
      if (p.lane !== 0) d.offsets.add(p.lane);
      if (w.x !== void 0) d.xs.push(w.x + p.lane);
      if (w.y !== void 0) d.ys.push(w.y + p.lane);
    }
  }
  return demands;
}
function startRouting(graph, placed, depth, limits) {
  const scene = buildScene(graph, placed, depth);
  const plans = plansOf(graph, scene);
  const r = {
    graph,
    scene,
    plans,
    order: ordered2(scene, plans),
    budget: { total: limits.total, search: limits.search, enough: limits.enough },
    taken: /* @__PURE__ */ new Map(),
    loops: /* @__PURE__ */ new Map(),
    direct: [],
    loopLabels: /* @__PURE__ */ new Map(),
    edges: /* @__PURE__ */ new Map()
  };
  if (r.order.length === 0) return r;
  const demands = demandsOf(scene, plans);
  r.l = buildLattice(scene, latticeLines(scene, demands, false), Math.min(FINE, limits.vertices)) ?? buildLattice(scene, latticeLines(scene, demands, true), limits.vertices);
  if (r.l) r.ws = workspace(r.l, scene.boxes.length);
  return r;
}
function endOf(r, p, leaving) {
  const { scene } = r;
  const [own, other] = leaving ? [p.s, p.t] : [p.t, p.s];
  const box = scene.boxes[own];
  const mid2 = centre(box);
  const w = wants(scene, p);
  const title = scene.titles.get(own);
  return {
    box,
    inside: around2(scene, other).includes(own),
    want: { x: (w.x ?? mid2.x) + p.lane, y: (w.y ?? mid2.y) + p.lane },
    pair: p.pair,
    taken: r.taken.get(own) ?? [],
    ...title === void 0 ? {} : { title: scene.boxes[title] }
  };
}
function notFound(e, why) {
  const message = `No route for edge "${e.id}" from "${e.source}" to "${e.target}": ${why}. Give the boxes more room with grid.rowGap, grid.columnGap or grid.cellGap, or place them in other cells.`;
  return new MermaidError("SEMANTIC", message, {
    diagnostics: [
      { severity: "error", code: "GRID_ROUTE_NOT_FOUND", message, range: { start: 0, end: 0 } }
    ]
  });
}
function turnsOf(l, path) {
  const out = [];
  path.forEach((v, k) => {
    const turn = k === 0 || k === path.length - 1 || isLevel(l, path[k - 1], v) !== isLevel(l, v, path[k + 1]);
    if (turn) out.push(l.x[v], l.y[v]);
  });
  return out;
}
function heading(l, a, b) {
  if (isLevel(l, a, b)) return l.x[b] > l.x[a] ? 0 : 2;
  return l.y[b] > l.y[a] ? 1 : 3;
}
function take(r, box, t) {
  const list = r.taken.get(box);
  if (list) list.push(t);
  else r.taken.set(box, [t]);
}
function release(r, box, t) {
  const list = r.taken.get(box);
  list.splice(list.indexOf(t), 1);
}
function commit(r, p, path, ends) {
  const l = r.l;
  mark(l, path, 1);
  const last = path.length - 1;
  const sides = [
    sideOf(ends[0], heading(l, path[0], path[1]), true),
    sideOf(ends[1], heading(l, path[last - 1], path[last]), false)
  ];
  const along2 = (side, v) => side === "left" || side === "right" ? l.y[v] : l.x[v];
  p.path = path;
  p.taken = [
    { side: sides[0], at: along2(sides[0], path[0]), pair: p.pair },
    { side: sides[1], at: along2(sides[1], path[last]), pair: p.pair }
  ];
  take(r, p.s, p.taken[0]);
  take(r, p.t, p.taken[1]);
  r.edges.set(p.edge.id, {
    points: toRoute(turnsOf(l, path)),
    ports: { source: sides[0], target: sides[1] }
  });
}
function withdraw(r, p) {
  const old = { path: p.path, taken: p.taken, edge: r.edges.get(p.edge.id) };
  mark(r.l, old.path, -1);
  release(r, p.s, old.taken[0]);
  release(r, p.t, old.taken[1]);
  return old;
}
function reinstate(r, p, old) {
  mark(r.l, old.path, 1);
  take(r, p.s, old.taken[0]);
  take(r, p.t, old.taken[1]);
  p.path = old.path;
  p.taken = old.taken;
  r.edges.set(p.edge.id, old.edge);
}
function turnZones(scene, p) {
  const [a, b] = [p.s, p.t].map((i) => {
    const box = scene.boxes[i];
    return { x0: box.x0 - BAND, y0: box.y0 - BAND, x1: box.x1 + BAND, y1: box.y1 + BAND };
  });
  const row = (r) => ({ ...r, x0: -Infinity, x1: Infinity });
  const column = (r) => ({ ...r, y0: -Infinity, y1: Infinity });
  return [
    [a, b, { x0: a.x0, x1: a.x1, y0: b.y0, y1: b.y1 }, { x0: b.x0, x1: b.x1, y0: a.y0, y1: a.y1 }],
    [row(a), column(a), row(b), column(b)]
  ];
}
function find(r, p, ends) {
  const { l, ws, scene } = r;
  if (!l || !ws) return "budget";
  const open = [...around2(scene, p.s), ...around2(scene, p.t)];
  const q = {
    from: portsOf(l, ends[0], true),
    to: portsOf(l, ends[1], false),
    goal: ends[1].box,
    inside: ends[1].inside,
    self: p.index + 1
  };
  for (const turns of r.order.length > MANY ? turnZones(scene, p) : []) {
    for (const g of open) ws.open[g + 1] = ws.now + 1;
    const near = search(l, ws, { ...q, turns }, r.budget);
    if (near !== "none") return near;
  }
  for (const g of open) ws.open[g + 1] = ws.now + 1;
  return search(l, ws, q, r.budget);
}
function direct(r, p) {
  r.direct.push(p.edge.id);
  const d = route(r.scene.boxes[p.s], r.scene.boxes[p.t]);
  r.edges.set(p.edge.id, { points: toRoute(d.points), ports: d.ports });
}
function routePlan(r, p) {
  const ends = [endOf(r, p, true), endOf(r, p, false)];
  const found = find(r, p, ends);
  if (found === "none") throw notFound(p.edge, "other boxes shut one of its ends in on every side");
  if (found === "budget") return false;
  commit(r, p, found, ends);
  return true;
}
var overlap = (a, b) => a.x0 < b.x1 + CORNER && b.x0 - CORNER < a.x1 && a.y0 < b.y1 + CORNER && b.y0 - CORNER < a.y1;
function loopSides(r, p) {
  const box = r.scene.boxes[p.s];
  const at = r.scene.titles.get(p.s);
  const title = at === void 0 ? void 0 : r.scene.boxes[at];
  const low = title && title.y0 - box.y0 > box.y1 - title.y1;
  const load = (side) => (r.taken.get(p.s) ?? []).filter((t) => t.side === side).length + (r.loops.get(`${p.s}:${side}`) ?? 0);
  return ["left", "right", "top", "bottom"].filter((side) => !title || side !== (low ? "bottom" : "top")).sort((a, b) => load(a) - load(b));
}
var LOOP_ROOM = 26;
function freeStretch(r, i, side) {
  const b = r.scene.boxes[i];
  const [lo, hi] = side === "left" || side === "right" ? [b.y0, b.y1] : [b.x0, b.x1];
  const ports = (r.taken.get(i) ?? []).filter((t) => t.side === side).map((t) => t.at);
  const stops = [lo, ...ports.sort((x, y) => x - y), hi];
  let best = [(lo + hi) / 2, 0];
  for (let k = 1; k < stops.length; k++) {
    const length3 = stops[k] - stops[k - 1];
    if (length3 > best[1]) best = [(stops[k] + stops[k - 1]) / 2, length3];
  }
  return best;
}
var within = (a, b) => a.x0 >= b.x0 && a.x1 <= b.x1 && a.y0 >= b.y0 && a.y1 <= b.y1;
var LEVELS = 6;
function masts(r, p, walls, sides) {
  const box = r.scene.boxes[p.s];
  const parent = r.scene.boxes[box.parent];
  const out = [];
  const levels = (up) => {
    const edges = [box, ...walls].map((w) => up ? w.y0 : w.y1);
    const beyond = edges.filter((v) => up ? v <= box.y0 : v >= box.y1);
    const sorted = [...new Set(beyond)].sort((a, b) => up ? b - a : a - b);
    return sorted.slice(0, LEVELS).map((v) => v + (up ? -1 : 1) * (CORNER + 1));
  };
  const places = [true, false].flatMap(
    (up) => levels(up).flatMap((level) => [true, false].map((away) => ({ level, up, away })))
  );
  for (const side of sides.filter((s) => s === "left" || s === "right")) {
    const [at, room] = freeStretch(r, p.s, side);
    for (const place2 of places) {
      const loop = mastOn(box, side, p.edge.label, { at, room, ...place2 });
      if (!parent || loop.bounds.every((b) => within(b, parent))) out.push([side, loop, true]);
    }
  }
  return out;
}
function loopTries(r, p, walls) {
  const box = r.scene.boxes[p.s];
  const sides = loopSides(r, p);
  const count = (side) => r.loops.get(`${p.s}:${side}`) ?? 0;
  const ports = r.taken.get(p.s) ?? [];
  const tries = [];
  for (const side of p.edge.label ? sides : []) {
    const at = ports.some((t) => t.side === side) ? freeStretch(r, p.s, side)[0] : void 0;
    tries.push([side, loopOn(box, side, count(side), p.edge.label, at), true]);
  }
  if (p.edge.label) tries.push(...masts(r, p, walls, sides));
  const cramped = (side) => Number(freeStretch(r, p.s, side)[1] < LOOP_ROOM + 2 * SLOT * count(side));
  const roomy = [...sides].sort((a, b) => cramped(a) - cramped(b));
  for (const side of roomy) {
    const at = freeStretch(r, p.s, side)[0];
    for (const tight of [false, true]) {
      tries.push([side, loopOn(box, side, count(side), void 0, at, tight), false]);
    }
  }
  return tries;
}
function routeLoop(r, p) {
  const { scene } = r;
  const open = /* @__PURE__ */ new Set([p.s, ...around2(scene, p.s)]);
  const walls = scene.boxes.filter((b, i) => !open.has(i) && i !== scene.titles.get(p.s));
  const hit2 = loopTries(r, p, walls).find(
    ([, loop2]) => !walls.some((w) => loop2.bounds.some((b) => overlap(w, b)))
  );
  if (!hit2) throw notFound(p.edge, "no side of the box has room for the loop");
  const [side, loop, labelled] = hit2;
  const key2 = `${p.s}:${side}`;
  r.loops.set(key2, (r.loops.get(key2) ?? 0) + 1);
  if (labelled) r.loopLabels.set(p.edge.id, loop.label);
  r.edges.set(p.edge.id, { points: toRoute(loop.points), ports: { source: side, target: side } });
}
function routeAll(r, warn) {
  for (const p of r.order) if (!routePlan(r, p)) direct(r, p);
  const loops = r.plans.filter((p) => p.s === p.t);
  for (const p of loops.sort((a, b) => codeUnits(a.edge.id, b.edge.id))) routeLoop(r, p);
  if (r.direct.length > 0) {
    const more = r.direct.length - 1;
    warn?.({
      code: "GRID_ROUTE_BUDGET_EXHAUSTED",
      message: `The grid layout spent its routing budget: edge "${r.direct[0]}"${more > 0 ? ` and ${more} more` : ""} is drawn straight between its boxes and may cross other boxes.`
    });
  }
}

// layout-grid/src/avoid.ts
var PASSES = 2;
var ROOM = 4;
function paintLabels(r, graph, model) {
  const l = r.l;
  l.labelH.fill(0);
  l.labelV.fill(0);
  graph.edges.forEach((e, index) => {
    const placed = model.edges.get(e.id);
    for (const [at, size] of [
      [placed.label, e.label],
      [placed.startLabel, e.startLabel],
      [placed.endLabel, e.endLabel]
    ]) {
      if (!at || !size) continue;
      const b = rectAt(at, size);
      const room = { x0: b.x0 - ROOM, y0: b.y0 - ROOM, x1: b.x1 + ROOM, y1: b.y1 + ROOM };
      paintLabel(l, room, index + 1);
    }
  });
}
function crossesLabel(r, p) {
  const l = r.l;
  const path = p.path;
  if (!path) return false;
  for (let k = 0; k + 1 < path.length; k++) {
    const [a, b] = [path[k], path[k + 1]];
    const label = (isLevel(l, a, b) ? l.labelH : l.labelV)[arcOf(l, a, b)];
    if (label !== 0 && label !== p.index + 1) return true;
  }
  return false;
}
function avoidLabels(r, graph, model, place2, warn) {
  if (!r.l) return;
  for (let pass = 0; ; pass++) {
    paintLabels(r, graph, model);
    const moved = r.order.filter((p) => crossesLabel(r, p));
    if (moved.length === 0) return;
    if (pass === PASSES) {
      const more = moved.length - 1;
      warn?.({
        code: "GRID_ROUTE_THROUGH_LABEL",
        message: `The grid layout found no way around a label: edge "${moved[0].edge.id}"${more > 0 ? ` and ${more} more` : ""} runs through the label of another edge.`
      });
      return;
    }
    for (const p of moved) {
      const old = withdraw(r, p);
      if (!routePlan(r, p)) reinstate(r, p, old);
    }
    place2();
  }
}

// layout-grid/src/check.ts
function nonNegative(value, label) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`layout: ${label} must be a finite number >= 0, got ${value}`);
  }
}
function validateGroup(group) {
  const { top, right, bottom, left: left2 } = group.padding;
  for (const side of [top, right, bottom, left2])
    nonNegative(side, `padding of group '${group.id}'`);
  if (group.title) {
    nonNegative(group.title.width, `title width of group '${group.id}'`);
    nonNegative(group.title.height, `title height of group '${group.id}'`);
  }
}
function validateEdgeLabels(edge) {
  for (const box of [edge.label, edge.startLabel, edge.endLabel]) {
    if (!box) continue;
    nonNegative(box.width, `label width of edge '${edge.id}'`);
    nonNegative(box.height, `label height of edge '${edge.id}'`);
  }
}
function validateEdges(edges, knownIds) {
  const edgeIds = /* @__PURE__ */ new Set();
  for (const edge of edges) {
    if (edgeIds.has(edge.id)) throw new Error(`layout: duplicate edge id '${edge.id}'`);
    edgeIds.add(edge.id);
    if (!knownIds.has(edge.source))
      throw new Error(`layout: edge '${edge.id}' has unknown source '${edge.source}'`);
    if (!knownIds.has(edge.target))
      throw new Error(`layout: edge '${edge.id}' has unknown target '${edge.target}'`);
    validateEdgeLabels(edge);
  }
}
function checkGridGraph(graph) {
  const seen = /* @__PURE__ */ new Set();
  const register = (id, kind) => {
    if (seen.has(id)) throw new Error(`layout: duplicate ${kind} id '${id}'`);
    seen.add(id);
  };
  for (const node of graph.nodes) {
    register(node.id, "node");
    nonNegative(node.width, `width of node '${node.id}'`);
    nonNegative(node.height, `height of node '${node.id}'`);
  }
  for (const group of graph.groups) {
    register(group.id, "group");
    validateGroup(group);
  }
  validateEdges(graph.edges, seen);
  nonNegative(graph.spacing.node, "spacing.node");
  nonNegative(graph.spacing.rank, "spacing.rank");
  nonNegative(graph.spacing.edge, "spacing.edge");
  nonNegative(graph.diagramPadding ?? 0, "diagramPadding");
  if (graph.headRoom !== void 0) nonNegative(graph.headRoom, "headRoom");
}

// layout-grid/src/curve.ts
var CURVED = /* @__PURE__ */ new Set([
  "basis",
  "bumpX",
  "bumpY",
  "cardinal",
  "catmullRom",
  "monotoneX",
  "monotoneY",
  "natural"
]);
var KEPT = /* @__PURE__ */ new Set([
  "linear",
  "rounded",
  "step",
  "stepBefore",
  "stepAfter"
]);
var CURVE = "rounded";
var RADIUS = 5;
function gridCurve(value, warn) {
  if (value === void 0) return CURVE;
  if (CURVED.has(value)) return "curved";
  if (KEPT.has(value)) return value;
  warn?.({
    code: "CURVE_UNKNOWN",
    message: `Unknown curve "${typeof value === "string" ? value : JSON.stringify(value)}" in grid.curve: edges are drawn with the default curve (curve: ${CURVE})`
  });
  return CURVE;
}
var gridRadius = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : RADIUS;
function drawWith(model, section, warn) {
  const s = typeof section === "object" && section !== null ? section : {};
  const curve = gridCurve(s.curve, warn);
  const radius = gridRadius(s.edgeCornerRadius);
  for (const edge of model.edges.values()) {
    edge.curve = curve;
    edge.radius = radius;
  }
  return model;
}

// layout-grid/src/cells.ts
function conflict(cell, item, align, container) {
  const names = [...cell.items.map((p) => p.item.id), item.id].map((id) => `"${id}"`).join(", ");
  const message = `Conflicting vertical alignment in cell (${cell.row}, ${cell.column}) of ${container}: ${names} ask for "${cell.verticalAlign}" and "${align}".`;
  return new MermaidError("SEMANTIC", message, {
    diagnostics: [
      {
        severity: "error",
        code: "GRID_CELL_ALIGNMENT_CONFLICT",
        message,
        range: { start: 0, end: 0 }
      }
    ]
  });
}
var key = (row, column) => `${row}:${column}`;
function firstFree(from, taken) {
  let n = from;
  while (taken(n)) n++;
  return n;
}
function assignCells(items, s, container) {
  const cells = /* @__PURE__ */ new Map();
  const take2 = (row, column, item) => {
    const p = item.placement;
    const verticalAlign = p?.verticalAlign ?? s.verticalAlign;
    const placed = { item, horizontalAlign: p?.horizontalAlign ?? s.horizontalAlign };
    const cell = cells.get(key(row, column));
    if (!cell) {
      cells.set(key(row, column), { row, column, items: [placed], verticalAlign });
      return;
    }
    if (cell.verticalAlign !== verticalAlign) throw conflict(cell, item, verticalAlign, container);
    cell.items.push(placed);
  };
  for (const item of items) {
    const p = item.placement;
    if (p?.row !== void 0 && p.column !== void 0) take2(p.row, p.column, item);
  }
  const width = s.columns > 0 ? s.columns : Math.max(1, Math.ceil(Math.sqrt(items.length)));
  const nextColumn = /* @__PURE__ */ new Map();
  const nextRow = /* @__PURE__ */ new Map();
  let next = 0;
  for (const item of items) {
    const p = item.placement;
    if (p?.row !== void 0 && p.column !== void 0) continue;
    if (p?.row !== void 0) {
      const row = p.row;
      const column = firstFree(nextColumn.get(row) ?? 1, (c) => cells.has(key(row, c)));
      nextColumn.set(row, column + 1);
      take2(row, column, item);
    } else if (p?.column !== void 0) {
      const column = p.column;
      const row = firstFree(nextRow.get(column) ?? 1, (r) => cells.has(key(r, column)));
      nextRow.set(column, row + 1);
      take2(row, column, item);
    } else {
      next = firstFree(next, (i) => cells.has(key(Math.floor(i / width) + 1, i % width + 1)));
      take2(Math.floor(next / width) + 1, next % width + 1, item);
      next++;
    }
  }
  return [...cells.values()].sort((a, b) => a.row - b.row || a.column - b.column);
}

// layout-grid/src/labels.ts
var CLEAR3 = 4;
var ALONG = 4;
var ACROSS = 6;
var ROOM2 = 12;
var MARKER = 12;
var overlaps = (a, b) => !(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0);
var hit = (walls, p, size) => {
  const r = rectAt(p, size);
  return walls.find((w) => overlaps(w, r));
};
var upright = (a, b) => Math.abs(a.x - b.x) < 0.01;
var along = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t
});
var length = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
function spotsOn(a, b, size) {
  const up = upright(a, b);
  const off = (up ? size.width : size.height) / 2 + CLEAR3;
  return [1 / 2, 1 / 4, 3 / 4, 1 / 8, 7 / 8].flatMap((t) => {
    const c = along(a, b, t);
    return [0, 1, -1].map(
      (side) => up ? { x: c.x + side * off, y: c.y } : { x: c.x, y: c.y + side * off }
    );
  });
}
function onRuns(points, size, walls) {
  const runs = points.slice(1).map((_, k) => k);
  runs.sort(
    (a, b) => length(points[b], points[b + 1]) - length(points[a], points[a + 1]) || a - b
  );
  for (const k of runs) {
    const spot = spotsOn(points[k], points[k + 1], size).find((p) => !hit(walls, p, size));
    if (spot) return spot;
  }
  return void 0;
}
function clearOf(points, at, up, size, walls) {
  const first = hit(walls, at, size);
  if (!first) return at;
  const spot = onRuns(points, size, walls);
  if (spot) return spot;
  const p = { ...at };
  const forward = up ? p.x >= (first.x0 + first.x1) / 2 : p.y >= (first.y0 + first.y1) / 2;
  for (let w = first; w; w = hit(walls, p, size)) {
    if (up) p.x = forward ? w.x1 + size.width / 2 + CLEAR3 : w.x0 - size.width / 2 - CLEAR3;
    else p.y = forward ? w.y1 + size.height / 2 + CLEAR3 : w.y0 - size.height / 2 - CLEAR3;
  }
  return p;
}
function halfway(points) {
  let left2 = points.slice(1).reduce((sum, p, k) => sum + length(points[k], p), 0) / 2;
  for (let k = 0; k + 1 < points.length; k++) {
    const [a, b] = [points[k], points[k + 1]];
    const run = length(a, b);
    if (left2 <= run || k + 2 === points.length) {
      return [along(a, b, run > 0 ? Math.min(1, left2 / run) : 0), upright(a, b)];
    }
    left2 -= run;
  }
  return [points[0], true];
}
function carriers(points, size) {
  const total = points.slice(1).reduce((sum, p, k) => sum + length(points[k], p), 0);
  const out = [];
  let before = 0;
  for (let k = 0; k + 1 < points.length; k++) {
    const [a, b] = [points[k], points[k + 1]];
    const run = length(a, b);
    const lo = k === 0 ? MARKER : 0;
    const hi = run - (k + 2 === points.length ? MARKER : 0);
    const need = (upright(a, b) ? size.height : size.width) + ROOM2;
    if (run > 0 && hi - lo >= need) {
      const mid2 = (lo + hi) / 2;
      out.push({ at: along(a, b, mid2 / run), off: Math.abs(before + mid2 - total / 2) });
    }
    before += run;
  }
  return out.sort((x, y) => x.off - y.off).map((x) => x.at);
}
var OUT = {
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};
function besideEnd(points, side, size, out) {
  const p = points[0];
  const d = OUT[side];
  const deep = d.x !== 0 ? size.width : size.height;
  const wide = d.x !== 0 ? size.height : size.width;
  const turn = points.find((q) => d.x !== 0 ? q.y !== p.y : q.x !== p.x);
  const lean = turn ? Math.sign(d.x !== 0 ? turn.y - p.y : turn.x - p.x) : 1;
  const across = -lean * (ACROSS + wide / 2);
  const reach2 = out + deep / 2;
  return d.x !== 0 ? { x: p.x + d.x * reach2, y: p.y + across } : { x: p.x + across, y: p.y + d.y * reach2 };
}
function middle(points, size, walls) {
  const spots = carriers(points, size);
  const nodes = walls.all.slice(0, walls.nodes);
  const spot = spots.find((p) => !hit(walls.all, p, size)) ?? spots.find((p) => !hit(nodes, p, size));
  if (spot) return spot;
  const [at, up] = halfway(points);
  return clearOf(points, at, up, size, nodes);
}
var titles = (graph) => graph.groups.filter((g) => g.title).length;
function placeLabels(graph, model, loops) {
  const all = [...model.nodes.values()].map((n) => rectAt(n, n));
  const walls = { all, nodes: all.length };
  for (const g of graph.groups) {
    if (g.title) all.push(rectAt(model.groups.get(g.id).title, g.title));
  }
  for (const e of graph.edges) {
    const placed = model.edges.get(e.id);
    if (!e.label) continue;
    const loop = loops.get(e.id);
    placed.label = loop ? clearOf(
      placed.points,
      loop,
      OUT[placed.ports.source].x !== 0,
      e.label,
      all.slice(0, walls.nodes)
    ) : middle(placed.points, e.label, walls);
    all.push(rectAt(placed.label, e.label));
  }
  placeEndLabels(
    graph,
    model,
    all.filter((_, i) => i < walls.nodes || i >= walls.nodes + titles(graph))
  );
}
function placeEndLabels(graph, model, taken) {
  const out = graph.metrics?.endLabelAlong ?? ALONG;
  const head = graph.headRoom ?? 0;
  for (const e of graph.edges) {
    const placed = model.edges.get(e.id);
    for (const [key2, size, points, side, room] of [
      ["startLabel", e.startLabel, placed.points, placed.ports.source, out],
      ["endLabel", e.endLabel, [...placed.points].reverse(), placed.ports.target, out + head]
    ]) {
      if (!size) continue;
      const at = besideEnd(points, side, size, room);
      const spot = clearOf(points, at, upright(points[0], points[1]), size, taken);
      placed[key2] = spot;
      taken.push(rectAt(spot, size));
    }
  }
}

// layout-grid/src/frame.ts
var LABEL_ROOM = 12 + 12 + 2;
function tracks(cells, axis, sizes) {
  const out = /* @__PURE__ */ new Map();
  cells.forEach((c, i) => out.set(c[axis], Math.max(out.get(c[axis]) ?? 0, sizes[i])));
  return new Map([...out].sort((a, b) => a[0] - b[0]));
}
function fitsAcross(track, cross, sizes, gap) {
  let at = 0;
  const starts = /* @__PURE__ */ new Map();
  for (const [t, size] of sizes) {
    starts.set(t, at);
    at += size + gap;
  }
  const mid2 = starts.get(track) + sizes.get(track) / 2;
  return [...sizes].every(
    ([t, size]) => t === track || mid2 + cross / 2 <= starts.get(t) || mid2 - cross / 2 >= starts.get(t) + size
  );
}
function labelGaps(cells, edges, rows, columns, s) {
  const at = /* @__PURE__ */ new Map();
  for (const c of cells) for (const p of c.items) at.set(p.item.id, c);
  const row = /* @__PURE__ */ new Map();
  const column = /* @__PURE__ */ new Map();
  const neighbours = (order, a, b) => order.indexOf(Math.max(a, b)) === order.indexOf(Math.min(a, b)) + 1;
  const rowOrder = [...rows.keys()];
  const columnOrder = [...columns.keys()];
  const widen = (gaps, track, need) => gaps.set(track, Math.max(gaps.get(track) ?? 0, need));
  for (const e of edges) {
    const a = at.get(e.source);
    const b = at.get(e.target);
    if (!a || !b) continue;
    const across = a.row === b.row && neighbours(columnOrder, a.column, b.column);
    const down = !across && a.column === b.column && neighbours(rowOrder, a.row, b.row);
    if (across && fitsAcross(a.row, e.label.height, rows, s.rowGap))
      widen(column, Math.min(a.column, b.column), e.label.width + LABEL_ROOM);
    if (down && fitsAcross(a.column, e.label.width, columns, s.columnGap))
      widen(row, Math.min(a.row, b.row), e.label.height + LABEL_ROOM);
  }
  return { row, column };
}
function origins(sizes, gap) {
  const out = /* @__PURE__ */ new Map();
  let at = 0;
  let last = 0;
  for (const [track, size] of sizes) {
    if (out.size > 0) at += gap(last);
    out.set(track, at);
    at += size;
    last = track;
  }
  return [out, at];
}
var FACTOR = { left: 0, top: 0, center: 0.5, right: 1, bottom: 1 };
function layoutFrame(cells, edges, insets, s) {
  const stackWidths = cells.map((c) => c.items.reduce((w, p) => Math.max(w, p.item.width), 0));
  const stackHeights = cells.map(
    (c) => c.items.reduce((sum, p) => sum + p.item.height, 0) + s.cellGap * (c.items.length - 1)
  );
  const columns = tracks(cells, "column", stackWidths);
  const rows = tracks(cells, "row", stackHeights);
  const gaps = labelGaps(cells, edges, rows, columns, s);
  const [columnAt, contentWidth] = origins(
    columns,
    (t) => Math.max(s.columnGap, gaps.column.get(t) ?? 0)
  );
  const [rowAt, contentHeight] = origins(rows, (t) => Math.max(s.rowGap, gaps.row.get(t) ?? 0));
  const width = Math.max(contentWidth + insets.left + insets.right, insets.minWidth);
  const left2 = insets.left + (width - insets.left - insets.right - contentWidth) / 2;
  const centres = /* @__PURE__ */ new Map();
  cells.forEach((cell, i) => {
    const x0 = left2 + columnAt.get(cell.column);
    const w = columns.get(cell.column);
    let y = insets.top + rowAt.get(cell.row) + (rows.get(cell.row) - stackHeights[i]) * FACTOR[cell.verticalAlign];
    for (const { item, horizontalAlign } of cell.items) {
      centres.set(item.id, {
        x: x0 + (w - item.width) * FACTOR[horizontalAlign] + item.width / 2,
        y: y + item.height / 2
      });
      y += item.height + s.cellGap;
    }
  });
  return { width, height: contentHeight + insets.top + insets.bottom, centres };
}

// layout-grid/src/placements.ts
var HORIZONTAL = ["left", "center", "right"];
var VERTICAL = ["top", "center", "bottom"];
function shown(value) {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value !== "object" || value === null) return String(value);
  return Array.isArray(value) ? "[array]" : "[object]";
}
function invalid(id, field, given) {
  const value = Number.isNaN(given) ? null : given;
  const kind = value === null ? "null" : typeof value;
  const message = `Invalid ${field} for placement "${id}": expected a safe integer; received ${shown(value)} (${kind}).`;
  return new MermaidError("SEMANTIC", message, {
    diagnostics: [
      { severity: "error", code: "GRID_INVALID_COORDINATE", message, range: { start: 0, end: 0 } }
    ]
  });
}
function checked(id, data) {
  const d = Object(data);
  const p = {};
  for (const field of ["row", "column"]) {
    const value = d[field];
    if (!Object.hasOwn(d, field) || value === void 0) continue;
    if (!Number.isSafeInteger(value)) throw invalid(id, field, value);
    p[field] = value;
  }
  if (HORIZONTAL.includes(d.horizontalAlign)) {
    p.horizontalAlign = d.horizontalAlign;
  }
  if (VERTICAL.includes(d.verticalAlign)) {
    p.verticalAlign = d.verticalAlign;
  }
  return p;
}
var isMap = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function placementMap(placements) {
  const map = /* @__PURE__ */ new Map();
  if (!isMap(placements)) return map;
  for (const [key2, value] of Object.entries(placements)) {
    if (key2.startsWith("__")) continue;
    const list = Array.isArray(value) ? value : [value];
    map.set(
      key2,
      list.map((entry, i) => checked(Array.isArray(value) ? `${key2}[${i}]` : key2, entry))
    );
  }
  return map;
}
function resolvePlacements(graph, grid2, warn = () => void 0) {
  const section = isMap(grid2) ? grid2 : {};
  const map = placementMap(section.placements);
  const seen = /* @__PURE__ */ new Map();
  const place2 = (item) => {
    const { placement: own, ...rest } = item;
    const key2 = own?.key ?? item.id;
    const k = seen.get(key2) ?? 0;
    seen.set(key2, k + 1);
    const p = { ...map.get(key2)?.[k], ...checked(item.id, own) };
    return Object.keys(p).length > 0 ? { ...rest, placement: p } : rest;
  };
  const nodes = graph.nodes.map(place2);
  const groups = graph.groups.map(place2);
  for (const [key2, list] of map) {
    const n = seen.get(key2) ?? 0;
    if (n === 0) {
      warn({
        code: "GRID_PLACEMENT_UNKNOWN_ID",
        message: `grid.placements names "${key2}", which is no node or group of this diagram; ignored.`
      });
    } else if (list.length > n) {
      warn({
        code: "GRID_PLACEMENT_EXTRA",
        message: `grid.placements has ${list.length} entries for "${key2}", which occurs ${n} time(s); the last ${list.length - n} are ignored.`
      });
    }
  }
  return { ...graph, nodes, groups };
}

// layout-grid/src/settings.ts
var GRID_DEFAULTS = {
  columns: 0,
  rowGap: 50,
  columnGap: 50,
  cellGap: 20,
  containerPadding: 20,
  titleGap: 8,
  horizontalAlign: "center",
  verticalAlign: "center"
};
var HORIZONTAL2 = ["left", "center", "right"];
var VERTICAL2 = ["top", "center", "bottom"];
var length2 = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : void 0;
function gridSettings(section) {
  const s = typeof section === "object" && section !== null ? section : {};
  const d = GRID_DEFAULTS;
  const columns = length2(s.columns);
  return {
    columns: columns === void 0 ? d.columns : Math.trunc(columns),
    rowGap: length2(s.rowGap) ?? d.rowGap,
    columnGap: length2(s.columnGap) ?? d.columnGap,
    cellGap: length2(s.cellGap) ?? d.cellGap,
    containerPadding: length2(s.containerPadding) ?? d.containerPadding,
    titleGap: length2(s.titleGap) ?? d.titleGap,
    horizontalAlign: HORIZONTAL2.includes(s.horizontalAlign) ? s.horizontalAlign : d.horizontalAlign,
    verticalAlign: VERTICAL2.includes(s.verticalAlign) ? s.verticalAlign : d.verticalAlign
  };
}

// layout-grid/src/title.ts
var isBottomTitle = (group) => group.titlePosition?.startsWith("bottom") === true;
function groupTitleCentre(group, width, height, drop, inset) {
  const pos = group.titlePosition;
  let side = 0;
  if (pos?.endsWith("left")) side = -1;
  else if (pos?.endsWith("right")) side = 1;
  const reach2 = width / 2 - inset - (group.title?.width ?? 0) / 2;
  return { x: width / 2 + side * reach2, y: isBottomTitle(group) ? height - drop : drop };
}

// layout-grid/src/grid.ts
var GUTTER = 24;
function nesting(graph) {
  const groups = new Map(graph.groups.map((g) => [g.id, g]));
  const container = (item) => item.parent !== void 0 && groups.has(item.parent) ? item.parent : void 0;
  const depth = /* @__PURE__ */ new Map();
  for (const g of graph.groups) {
    const path = [];
    const onPath = /* @__PURE__ */ new Set();
    let at = g.id;
    while (at !== void 0 && !depth.has(at)) {
      if (onPath.has(at)) throw new RangeError(`layout: group '${at}' is nested inside itself`);
      path.push(at);
      onPath.add(at);
      at = container(groups.get(at));
    }
    let d = at === void 0 ? -1 : depth.get(at);
    for (let i = path.length - 1; i >= 0; i--) depth.set(path[i], ++d);
  }
  return { depth, container };
}
function insetsOf(g, s) {
  const p = g.padding;
  const pad = {
    left: Math.max(p.left, s.containerPadding),
    top: Math.max(p.top, s.containerPadding),
    right: Math.max(p.right, s.containerPadding),
    bottom: Math.max(p.bottom, s.containerPadding),
    minWidth: 0
  };
  const band = g.title && g.title.height > 0 ? g.title.height + s.titleGap : 0;
  const low = isBottomTitle(g);
  return {
    pad,
    left: pad.left + GUTTER,
    right: pad.right + GUTTER,
    top: pad.top + GUTTER + (low ? 0 : band),
    bottom: pad.bottom + GUTTER + (low ? band : 0),
    minWidth: (g.title?.width ?? 0) + pad.left + pad.right
  };
}
var NO_INSETS = { left: 0, top: 0, right: 0, bottom: 0, minWidth: 0 };
var rectOf = (b) => ({
  x0: b.x - b.width / 2,
  y0: b.y - b.height / 2,
  x1: b.x + b.width / 2,
  y1: b.y + b.height / 2
});
var rank = (item) => item.order ?? Number.MAX_SAFE_INTEGER;
function layoutContainers(graph, s, { depth, container }) {
  const children = /* @__PURE__ */ new Map();
  const add = (item) => {
    const c = container(item);
    const list = children.get(c);
    if (list) list.push(item);
    else children.set(c, [item]);
  };
  graph.groups.forEach(add);
  graph.nodes.forEach(add);
  for (const list of children.values()) list.sort((a, b) => rank(a) - rank(b));
  const labelled = /* @__PURE__ */ new Map();
  const parentOf = new Map(
    [...graph.nodes, ...graph.groups].map((x) => [x.id, container(x)])
  );
  for (const e of graph.edges) {
    if (!e.label || e.source === e.target) continue;
    const c = parentOf.get(e.source);
    if (c !== parentOf.get(e.target)) continue;
    const list = labelled.get(c) ?? [];
    list.push({ source: e.source, target: e.target, label: e.label });
    labelled.set(c, list);
  }
  const sizes = new Map(graph.nodes.map((n) => [n.id, n]));
  const frames = /* @__PURE__ */ new Map();
  const titles2 = /* @__PURE__ */ new Map();
  const lay = (id, insets) => {
    const items = (children.get(id) ?? []).map((x) => ({
      ...sizes.get(x.id),
      id: x.id,
      // `resolvePlacements` checked it: a `GridPlacement`.
      placement: x.placement
    }));
    const cells = assignCells(items, s, id === void 0 ? "the diagram" : `group "${id}"`);
    const frame = layoutFrame(cells, labelled.get(id) ?? [], insets, s);
    frames.set(id, frame);
    return frame;
  };
  const inner = [...graph.groups].sort((a, b) => depth.get(b.id) - depth.get(a.id));
  for (const g of inner) {
    const insets = insetsOf(g, s);
    const frame = lay(g.id, insets);
    sizes.set(g.id, frame);
    const low = isBottomTitle(g);
    const drop = (low ? insets.pad.bottom : insets.pad.top) + (g.title?.height ?? 0) / 2;
    titles2.set(g.id, groupTitleCentre(g, frame.width, frame.height, drop, insets.pad.left));
  }
  lay(void 0, NO_INSETS);
  return { frames, titles: titles2 };
}
function place(graph, laid, depth) {
  const centres = /* @__PURE__ */ new Map();
  const corner = (id) => {
    if (id === void 0) return { x: 0, y: 0 };
    const c = centres.get(id);
    const f = laid.frames.get(id);
    return { x: c.x - f.width / 2, y: c.y - f.height / 2 };
  };
  const enter = (id) => {
    const at = corner(id);
    for (const [child, c] of laid.frames.get(id).centres)
      centres.set(child, { x: at.x + c.x, y: at.y + c.y });
  };
  enter(void 0);
  const outer = [...graph.groups].sort((a, b) => depth.get(a.id) - depth.get(b.id));
  for (const g of outer) enter(g.id);
  const nodes = /* @__PURE__ */ new Map();
  for (const n of graph.nodes)
    nodes.set(n.id, { ...centres.get(n.id), width: n.width, height: n.height });
  const groups = /* @__PURE__ */ new Map();
  for (const g of graph.groups) {
    const f = laid.frames.get(g.id);
    const at = corner(g.id);
    const t = laid.titles.get(g.id);
    groups.set(g.id, {
      ...centres.get(g.id),
      width: f.width,
      height: f.height,
      title: { x: at.x + t.x, y: at.y + t.y }
    });
  }
  return { nodes, groups };
}
function frameDrawing(graph, model) {
  const pad = graph.diagramPadding ?? 0;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const take2 = (r) => {
    x0 = Math.min(x0, r.x0);
    y0 = Math.min(y0, r.y0);
    x1 = Math.max(x1, r.x1);
    y1 = Math.max(y1, r.y1);
  };
  for (const b of [...model.nodes.values(), ...model.groups.values()]) take2(rectOf(b));
  for (const g of graph.groups) {
    if (g.title) take2(rectOf({ ...model.groups.get(g.id).title, ...g.title }));
  }
  for (const e of graph.edges) {
    const m = model.edges.get(e.id);
    for (const p of m.points) take2(rectOf({ ...p, width: 0, height: 0 }));
    for (const [at, size] of [
      [m.label, e.label],
      [m.startLabel, e.startLabel],
      [m.endLabel, e.endLabel]
    ]) {
      if (at && size) take2(rectOf({ ...at, ...size }));
    }
  }
  if (x0 > x1) return { ...model, width: 2 * pad, height: 2 * pad };
  const dx = pad - x0;
  const dy = pad - y0;
  const move = (p) => ({ ...p, x: p.x + dx, y: p.y + dy });
  const moved = (p) => p ? { label: move(p) } : {};
  return {
    ...model,
    width: x1 - x0 + 2 * pad,
    height: y1 - y0 + 2 * pad,
    nodes: new Map([...model.nodes].map(([id, n]) => [id, move(n)])),
    groups: new Map([...model.groups].map(([id, g]) => [id, { ...move(g), title: move(g.title) }])),
    edges: new Map(
      [...model.edges].map(([id, e]) => [
        id,
        {
          points: e.points.map(move),
          ports: e.ports,
          ...moved(e.label),
          ...e.startLabel ? { startLabel: move(e.startLabel) } : {},
          ...e.endLabel ? { endLabel: move(e.endLabel) } : {}
        }
      ])
    )
  };
}
function layoutGrid(input, ctx, limits = LIMITS) {
  const grid2 = ctx?.config?.grid;
  const graph = resolvePlacements(input, grid2, ctx?.warn);
  checkGridGraph(graph);
  const nested = nesting(graph);
  const placed = place(graph, layoutContainers(graph, gridSettings(grid2), nested), nested.depth);
  const routing = startRouting(graph, placed, nested.depth, limits);
  routeAll(routing, ctx?.warn);
  routing.edges = new Map(graph.edges.map((e) => [e.id, routing.edges.get(e.id)]));
  const model = {
    width: 0,
    height: 0,
    ...placed,
    edges: routing.edges,
    direction: graph.direction
  };
  const label = () => placeLabels(graph, model, routing.loopLabels);
  label();
  avoidLabels(routing, graph, model, label, ctx?.warn);
  return drawWith(frameDrawing(graph, model), grid2, ctx?.warn);
}

// layout-grid/src/engine.ts
var grid = (graph, ctx) => layoutGrid(graph, ctx);
export {
  grid
};

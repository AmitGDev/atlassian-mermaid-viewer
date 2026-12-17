import {
  ellipseOf,
  pointAt
} from "./chunk-LROUCAGO.mjs";

// shared/src/shapes/outline.ts
function fromCorner(w, h, sweep, steps) {
  const start = { x: -w / 2, y: -h / 2 };
  let { x, y } = start;
  const arcs = steps.map(([rx, ry, rotation, dx, dy]) => {
    x += dx;
    y += dy;
    return { rx, ry, rotation, large: false, sweep, x, y };
  });
  return { start, arcs };
}
function cloudOutline(w, h) {
  const r1 = 0.15 * w;
  const r2 = 0.25 * w;
  const r3 = 0.35 * w;
  const r4 = 0.2 * w;
  return fromCorner(w, h, true, [
    [r1, r1, 0, w * 0.25, -w * 0.1],
    [r3, r3, 1, w * 0.4, -w * 0.1],
    [r2, r2, 1, w * 0.35, w * 0.2],
    [r1, r1, 1, w * 0.15, h * 0.35],
    [r4, r4, 1, -w * 0.15, h * 0.65],
    [r2, r1, 1, -w * 0.25, w * 0.15],
    [r3, r3, 1, -w * 0.5, 0],
    [r1, r1, 1, -w * 0.25, -w * 0.15],
    [r1, r1, 1, -w * 0.1, -h * 0.35],
    [r4, r4, 1, w * 0.1, -h * 0.65]
  ]);
}
var TAU = 2 * Math.PI;
function arcBox(from, a) {
  const box = { x0: Math.min(from.x, a.x), y0: Math.min(from.y, a.y) };
  const out = { ...box, x1: Math.max(from.x, a.x), y1: Math.max(from.y, a.y) };
  const e = ellipseOf(from, a);
  if (e === void 0) return out;
  const { rx, ry, cos, sin, t1, dt } = e;
  const on = (t) => {
    const along = ((t - t1) * Math.sign(dt) % TAU + TAU) % TAU;
    return along <= Math.abs(dt);
  };
  const tx = Math.atan2(-ry * sin, rx * cos);
  const ty = Math.atan2(ry * cos, rx * sin);
  for (const t of [tx, tx + Math.PI, ty, ty + Math.PI]) {
    if (!on(t)) continue;
    const p = pointAt(e, t);
    out.x0 = Math.min(out.x0, p.x);
    out.x1 = Math.max(out.x1, p.x);
    out.y0 = Math.min(out.y0, p.y);
    out.y1 = Math.max(out.y1, p.y);
  }
  return out;
}
function outlinePoints(o, steps, dx = 0, dy = 0) {
  const out = [];
  let at = o.start;
  for (const a of o.arcs) {
    const e = ellipseOf(at, a);
    for (let k = 1; e !== void 0 && k < steps; k++) {
      const p = pointAt(e, e.t1 + e.dt * k / steps);
      out.push(p.x + dx, p.y + dy);
    }
    out.push(a.x + dx, a.y + dy);
    at = a;
  }
  return out;
}
function outlineBox(o) {
  let box = { x0: o.start.x, y0: o.start.y, x1: o.start.x, y1: o.start.y };
  let at = o.start;
  for (const a of o.arcs) {
    const b = arcBox(at, a);
    box = {
      x0: Math.min(box.x0, b.x0),
      y0: Math.min(box.y0, b.y0),
      x1: Math.max(box.x1, b.x1),
      y1: Math.max(box.y1, b.y1)
    };
    at = a;
  }
  return box;
}

export {
  fromCorner,
  cloudOutline,
  outlinePoints,
  outlineBox
};

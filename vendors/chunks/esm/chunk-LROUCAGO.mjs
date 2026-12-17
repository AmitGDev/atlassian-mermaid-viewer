// core/src/svg/arc.ts
var TAU = 2 * Math.PI;
var signedAngle = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
function ellipseOf(from, a) {
  let rx = Math.abs(a.rx);
  let ry = Math.abs(a.ry);
  if (rx === 0 || ry === 0 || from.x === a.x && from.y === a.y) return void 0;
  const phi = a.rotation * Math.PI / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const hx = (from.x - a.x) / 2;
  const hy = (from.y - a.y) / 2;
  const x1 = cos * hx + sin * hy;
  const y1 = -sin * hx + cos * hy;
  const lambda = x1 * x1 / (rx * rx) + y1 * y1 / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const k = (a.large === a.sweep ? -1 : 1) * Math.sqrt(den === 0 ? 0 : Math.max(0, num / den));
  const cx1 = k * rx * y1 / ry;
  const cy1 = -k * ry * x1 / rx;
  const cx = cos * cx1 - sin * cy1 + (from.x + a.x) / 2;
  const cy = sin * cx1 + cos * cy1 + (from.y + a.y) / 2;
  const t1 = signedAngle(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry);
  let dt = signedAngle((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry);
  if (!a.sweep && dt > 0) dt -= TAU;
  if (a.sweep && dt < 0) dt += TAU;
  return { cx, cy, rx, ry, cos, sin, t1, dt };
}
var pointAt = ({ cx, cy, rx, ry, cos, sin }, t) => ({
  x: cx + rx * cos * Math.cos(t) - ry * sin * Math.sin(t),
  y: cy + rx * sin * Math.cos(t) + ry * cos * Math.sin(t)
});
function sampleArc(from, a, steps) {
  if (from.x === a.x && from.y === a.y) return [];
  const e = ellipseOf(from, a);
  const pts = [];
  for (let k = 1; e !== void 0 && k < steps; k++) {
    pts.push(pointAt(e, e.t1 + e.dt * k / steps));
  }
  pts.push({ x: a.x, y: a.y });
  return pts;
}

export {
  ellipseOf,
  pointAt,
  sampleArc
};

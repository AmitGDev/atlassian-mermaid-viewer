// core/src/layout/box-exit.ts
function boxExit(hw, hh, dx, dy) {
  const tx = dx === 0 ? Infinity : hw / Math.abs(dx);
  const ty = dy === 0 ? Infinity : hh / Math.abs(dy);
  return Math.min(tx, ty);
}

export {
  boxExit
};

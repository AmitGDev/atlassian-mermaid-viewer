import {
  Canvas,
  drawText
} from "./chunk-E6RZTZGI.mjs";
import "./chunk-VVXL4NBI.mjs";

// diagram-info/src/ascii.ts
function ascii(_model, layout, ctx) {
  const canvas = new Canvas(0, 0, ctx.styleCells);
  drawText(canvas, 0, 0, layout.text);
  canvas.ownership?.finish(0, 0, []);
  return canvas.toString();
}
export {
  ascii
};

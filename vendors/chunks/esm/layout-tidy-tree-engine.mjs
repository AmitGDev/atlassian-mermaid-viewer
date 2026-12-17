/*! @mermaid-js/layout-tidy-tree: adapted from non-layered-tidy-tree-layout v2.0.2 (van der Ploeg 2014), Copyright (c) 2019 Michael Wong, MIT: see THIRD_PARTY_NOTICES. */
import {
  boxExit
} from "./chunk-VPVLKUSS.mjs";
import {
  note
} from "./chunk-VVXL4NBI.mjs";

// layout-tidy-tree/src/algorithm.ts
var VIRTUAL_LABEL_INDEX = -2;
var isVirtualNode = (index) => index < 0;
function createTidyNode(index, width, height, y, children) {
  return {
    index,
    width,
    height,
    y,
    children,
    x: 0,
    preliminary: 0,
    modifier: 0,
    shift: 0,
    change: 0,
    leftThread: null,
    rightThread: null,
    extremeLeft: null,
    extremeRight: null,
    modSumLeft: 0,
    modSumRight: 0
  };
}
var bottom = (node) => node.y + node.height;
var nextLeftContour = (node) => node.children.length === 0 ? node.leftThread : node.children[0];
var nextRightContour = (node) => node.children.length === 0 ? node.rightThread : node.children[node.children.length - 1];
function setExtremes(node) {
  const count = node.children.length;
  if (count === 0) {
    node.extremeLeft = node;
    node.extremeRight = node;
    node.modSumLeft = 0;
    node.modSumRight = 0;
    return;
  }
  const first = node.children[0];
  const last = node.children[count - 1];
  node.extremeLeft = first.extremeLeft;
  node.modSumLeft = first.modSumLeft;
  node.extremeRight = last.extremeRight;
  node.modSumRight = last.modSumRight;
}
function updateBoundList(minY, index, head) {
  let cur = head;
  while (cur !== null && minY >= cur.lowY) {
    cur = cur.next;
  }
  return { lowY: minY, index, next: cur };
}
function distributeExtra(parent, i, siblingIndex, distance) {
  if (siblingIndex === i - 1) return;
  const span = i - siblingIndex;
  const step = distance / span;
  parent.children[siblingIndex + 1].shift += step;
  parent.children[i].shift -= step;
  parent.children[i].change -= distance - step;
}
function moveSubtree(parent, i, siblingIndex, distance) {
  const child = parent.children[i];
  child.modifier += distance;
  child.modSumLeft += distance;
  child.modSumRight += distance;
  distributeExtra(parent, i, siblingIndex, distance);
}
function setLeftThread(parent, i, cl, modSumCl) {
  const first = parent.children[0];
  const cur = parent.children[i];
  const li = first.extremeLeft;
  li.leftThread = cl;
  const diff = modSumCl - cl.modifier - first.modSumLeft;
  li.modifier += diff;
  li.preliminary -= diff;
  first.extremeLeft = cur.extremeLeft;
  first.modSumLeft = cur.modSumLeft;
}
function setRightThread(parent, i, sr, modSumSr) {
  const prev = parent.children[i - 1];
  const cur = parent.children[i];
  const ri = cur.extremeRight;
  ri.rightThread = sr;
  const diff = modSumSr - sr.modifier - cur.modSumRight;
  ri.modifier += diff;
  ri.preliminary -= diff;
  cur.extremeRight = prev.extremeRight;
  cur.modSumRight = prev.modSumRight;
}
function advanceBound(bound, y) {
  let cur = bound;
  while (cur.next !== null && y > cur.lowY) {
    cur = cur.next;
  }
  return cur;
}
function stepContours(cursor) {
  const sy = bottom(cursor.sr);
  const cy = bottom(cursor.cl);
  if (sy <= cy) {
    cursor.sr = nextRightContour(cursor.sr);
    if (cursor.sr !== null) cursor.modSumSr += cursor.sr.modifier;
  }
  if (sy >= cy) {
    cursor.cl = nextLeftContour(cursor.cl);
    if (cursor.cl !== null) cursor.modSumCl += cursor.cl.modifier;
  }
}
function separate(parent, i, head) {
  let bound = head;
  const firstRight = parent.children[i - 1];
  const firstLeft = parent.children[i];
  const cursor = {
    sr: firstRight,
    modSumSr: firstRight.modifier,
    cl: firstLeft,
    modSumCl: firstLeft.modifier
  };
  while (cursor.sr !== null && cursor.cl !== null) {
    bound = advanceBound(bound, bottom(cursor.sr));
    const distance = cursor.modSumSr + cursor.sr.preliminary + cursor.sr.width - (cursor.modSumCl + cursor.cl.preliminary);
    if (distance > 0) {
      cursor.modSumCl += distance;
      moveSubtree(parent, i, bound.index, distance);
    }
    stepContours(cursor);
  }
  if (cursor.sr === null && cursor.cl !== null) {
    setLeftThread(parent, i, cursor.cl, cursor.modSumCl);
  } else if (cursor.sr !== null && cursor.cl === null) {
    setRightThread(parent, i, cursor.sr, cursor.modSumSr);
  }
}
function positionRoot(node) {
  const first = node.children[0];
  const last = node.children[node.children.length - 1];
  node.preliminary = (first.preliminary + first.modifier + last.preliminary + last.modifier + last.width) / 2 - node.width / 2;
}
function addChildSpacing(node) {
  let d = 0;
  let modSumDelta = 0;
  for (const child of node.children) {
    d += child.shift;
    modSumDelta += d + child.change;
    child.modifier += modSumDelta;
  }
}
function layoutContourTree(root) {
  const postOrder = [];
  const collect = [root];
  while (collect.length > 0) {
    const current = collect.pop();
    postOrder.push(current);
    for (const child of current.children) {
      collect.push(child);
    }
  }
  for (let k = postOrder.length - 1; k >= 0; k--) {
    const node = postOrder[k];
    if (node.children.length === 0) {
      setExtremes(node);
      continue;
    }
    let bound = updateBoundList(bottom(node.children[0].extremeLeft), 0, null);
    for (let i = 1; i < node.children.length; i++) {
      const minY = bottom(node.children[i].extremeRight);
      separate(node, i, bound);
      bound = updateBoundList(minY, i, bound);
    }
    positionRoot(node);
    setExtremes(node);
  }
  const walk = [{ node: root, modSum: 0 }];
  while (walk.length > 0) {
    const { node, modSum } = walk.pop();
    const nextMod = modSum + node.modifier;
    node.x = node.preliminary + nextMod;
    addChildSpacing(node);
    for (let i = node.children.length - 1; i >= 0; i--) {
      walk.push({ node: node.children[i], modSum: nextMod });
    }
  }
}

// layout-tidy-tree/src/check.ts
function finiteNonNegative(value, what) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`layout: ${what} must be a finite number >= 0, got ${value}`);
  }
}
function checkGroup(group) {
  for (const v of [
    group.padding.top,
    group.padding.right,
    group.padding.bottom,
    group.padding.left
  ]) {
    finiteNonNegative(v, `padding of group '${group.id}'`);
  }
  if (group.title) {
    finiteNonNegative(group.title.width, `title width of group '${group.id}'`);
    finiteNonNegative(group.title.height, `title height of group '${group.id}'`);
  }
}
function checkEdgeSizes(edge) {
  for (const size of [edge.label, edge.startLabel, edge.endLabel]) {
    if (!size) continue;
    finiteNonNegative(size.width, `label width of edge '${edge.id}'`);
    finiteNonNegative(size.height, `label height of edge '${edge.id}'`);
  }
  for (const [end, marker] of [
    ["start", edge.startMarker],
    ["end", edge.endMarker]
  ]) {
    if (!marker) continue;
    finiteNonNegative(marker.length, `${end} marker length of edge '${edge.id}'`);
    finiteNonNegative(marker.width, `${end} marker width of edge '${edge.id}'`);
  }
}
function checkGraph(graph) {
  const ids = /* @__PURE__ */ new Set();
  const nodeIndex = /* @__PURE__ */ new Map();
  graph.nodes.forEach((node, index) => {
    if (ids.has(node.id)) throw new Error(`layout: duplicate node id '${node.id}'`);
    ids.add(node.id);
    nodeIndex.set(node.id, index);
    finiteNonNegative(node.width, `width of node '${node.id}'`);
    finiteNonNegative(node.height, `height of node '${node.id}'`);
  });
  for (const group of graph.groups) {
    if (ids.has(group.id)) throw new Error(`layout: duplicate group id '${group.id}'`);
    ids.add(group.id);
    checkGroup(group);
  }
  const edgeIds = /* @__PURE__ */ new Set();
  for (const edge of graph.edges) {
    if (edgeIds.has(edge.id)) throw new Error(`layout: duplicate edge id '${edge.id}'`);
    edgeIds.add(edge.id);
    if (!ids.has(edge.source)) {
      throw new Error(`layout: edge '${edge.id}' has unknown source '${edge.source}'`);
    }
    if (!ids.has(edge.target)) {
      throw new Error(`layout: edge '${edge.id}' has unknown target '${edge.target}'`);
    }
    checkEdgeSizes(edge);
  }
  finiteNonNegative(graph.spacing.node, "spacing.node");
  finiteNonNegative(graph.spacing.rank, "spacing.rank");
  finiteNonNegative(graph.spacing.edge, "spacing.edge");
  finiteNonNegative(graph.diagramPadding ?? 0, "diagramPadding");
  if (graph.headRoom !== void 0) finiteNonNegative(graph.headRoom, "headRoom");
  return nodeIndex;
}

// layout-tidy-tree/src/direction.ts
var DIRECTION_SPECS = {
  TB: {
    horizontal: false,
    axis: "v",
    sign: 1,
    fx: 0,
    fy: 1,
    exitPort: "bottom",
    entryPort: "top"
  },
  BT: {
    horizontal: false,
    axis: "v",
    sign: -1,
    fx: 0,
    fy: -1,
    exitPort: "top",
    entryPort: "bottom"
  },
  LR: {
    horizontal: true,
    axis: "h",
    sign: 1,
    fx: 1,
    fy: 0,
    exitPort: "right",
    entryPort: "left"
  },
  RL: {
    horizontal: true,
    axis: "h",
    sign: -1,
    fx: -1,
    fy: 0,
    exitPort: "left",
    entryPort: "right"
  }
};
var directionSpec = (direction) => DIRECTION_SPECS[direction];
function toDiagramCoords(direction, breadthCenter, depthCenter) {
  const { horizontal, sign } = DIRECTION_SPECS[direction];
  return horizontal ? { x: sign * depthCenter, y: breadthCenter } : { x: breadthCenter, y: sign * depthCenter };
}
function portPointOnBox(box, direction, kind) {
  const { horizontal, axis, sign } = DIRECTION_SPECS[direction];
  const useMax = kind === "exit" ? sign > 0 : sign < 0;
  if (horizontal) {
    return { x: useMax ? box.x1 : box.x0, y: (box.y0 + box.y1) / 2, axis };
  }
  return { x: (box.x0 + box.x1) / 2, y: useMax ? box.y1 : box.y0, axis };
}

// layout-tidy-tree/src/forest.ts
function assignFirstParents(graph, nodeIndex) {
  const count = graph.nodes.length;
  const parent = new Int32Array(count).fill(-1);
  const via = new Int32Array(count).fill(-1);
  for (let edgeIdx = 0; edgeIdx < graph.edges.length; edgeIdx++) {
    const edge = graph.edges[edgeIdx];
    const src = nodeIndex.get(edge.source);
    const dst = nodeIndex.get(edge.target);
    if (src === void 0 || dst === void 0 || src === dst) continue;
    if (via[dst] !== -1) continue;
    parent[dst] = src;
    via[dst] = edgeIdx;
  }
  return { parent, via };
}
function detachCycleFrom(start, parent, via, visitMark, generation) {
  let cursor = start;
  while (cursor !== -1 && visitMark[cursor] === 0) {
    visitMark[cursor] = generation;
    cursor = parent[cursor];
  }
  if (cursor === -1 || visitMark[cursor] !== generation) return;
  let earliest = cursor;
  let member = parent[cursor];
  while (member !== cursor) {
    if (member < earliest) earliest = member;
    member = parent[member];
  }
  parent[earliest] = -1;
  via[earliest] = -1;
}
function buildForest(graph, nodeIndex) {
  const count = graph.nodes.length;
  const { parent, via } = assignFirstParents(graph, nodeIndex);
  const visitMark = new Int32Array(count);
  for (let idx = 0; idx < count; idx++) {
    if (visitMark[idx] === 0) {
      detachCycleFrom(idx, parent, via, visitMark, idx + 1);
    }
  }
  const children = Array.from({ length: count }, () => []);
  const childByEdge = new Int32Array(graph.edges.length).fill(-1);
  const roots = [];
  for (let idx = 0; idx < count; idx++) {
    const edgeIdx = via[idx];
    if (edgeIdx === -1) {
      roots.push(idx);
    } else {
      childByEdge[edgeIdx] = idx;
    }
  }
  for (const childIdx of childByEdge) {
    if (childIdx !== -1) {
      children[parent[childIdx]].push(childIdx);
    }
  }
  return { via, parent, children, roots };
}

// layout-tidy-tree/src/groups.ts
function collectAncestors(startParent, byId) {
  const chain = [];
  const seen = /* @__PURE__ */ new Set();
  let cur = startParent;
  while (cur !== void 0 && byId.has(cur) && !seen.has(cur)) {
    seen.add(cur);
    chain.push(cur);
    cur = byId.get(cur).parent;
  }
  return chain;
}
function buildGroupHierarchy(graph) {
  const byId = new Map(graph.groups.map((g) => [g.id, g]));
  const ancestors = /* @__PURE__ */ new Map();
  for (const g of graph.groups) {
    ancestors.set(g.id, collectAncestors(g.parent, byId));
  }
  for (const n of graph.nodes) {
    ancestors.set(n.id, collectAncestors(n.parent, byId));
  }
  const innerFirst = [...graph.groups].map((g, order) => ({ g, order, depth: ancestors.get(g.id).length })).sort((a, b) => b.depth - a.depth || a.order - b.order).map((entry) => entry.g);
  return { byId, ancestors, innerFirst };
}
function edgeSidePadding(group, direction, entering) {
  const spec = directionSpec(direction);
  return group.padding[entering ? spec.entryPort : spec.exitPort];
}
function groupBoundaryDepthGap(hierarchy, parentId, childId, direction, spacingNode) {
  const parentSet = new Set(hierarchy.ancestors.get(parentId) ?? []);
  const childSet = new Set(hierarchy.ancestors.get(childId) ?? []);
  let total = 0;
  for (const gId of parentSet) {
    if (!childSet.has(gId)) {
      total += edgeSidePadding(hierarchy.byId.get(gId), direction, false);
    }
  }
  for (const gId of childSet) {
    if (!parentSet.has(gId)) {
      total += edgeSidePadding(hierarchy.byId.get(gId), direction, true);
    }
  }
  return total > 0 ? total + spacingNode : 0;
}
function mergeRect(target, id, rect) {
  const existing = target.get(id);
  if (!existing) {
    target.set(id, { ...rect });
    return;
  }
  existing.x0 = Math.min(existing.x0, rect.x0);
  existing.y0 = Math.min(existing.y0, rect.y0);
  existing.x1 = Math.max(existing.x1, rect.x1);
  existing.y1 = Math.max(existing.y1, rect.y1);
}
function sideBit(sideValue) {
  if (sideValue === 1) return 1;
  if (sideValue === -1) return 2;
  return 4;
}
function widenModeFromMask(bits) {
  if (bits === 1) return "right";
  if (bits === 2) return "left";
  return "symmetric";
}
function computeGroupWidenModes(graph, hierarchy, orientation, side) {
  const modes = /* @__PURE__ */ new Map();
  if (orientation === "TB" || orientation === "BT") return modes;
  if (orientation === "LR" || orientation === "RL") {
    const mode = orientation === "LR" ? "right" : "left";
    for (const g of graph.groups) modes.set(g.id, mode);
    return modes;
  }
  const mask = /* @__PURE__ */ new Map();
  graph.nodes.forEach((n, idx) => {
    const bit = sideBit(side?.[idx] ?? 0);
    for (const gId of hierarchy.ancestors.get(n.id) ?? []) {
      mask.set(gId, (mask.get(gId) ?? 0) | bit);
    }
  });
  for (const g of graph.groups) {
    modes.set(g.id, widenModeFromMask(mask.get(g.id) ?? 0));
  }
  return modes;
}
function wrapContent(group, content, mode = "symmetric") {
  const pad = group.padding;
  let x0 = content.x0 - pad.left;
  let x1 = content.x1 + pad.right;
  const minWidth = (group.title?.width ?? 0) + pad.left + pad.right;
  const deficit = minWidth - (x1 - x0);
  if (deficit > 0) {
    if (mode === "right") {
      x1 += deficit;
    } else if (mode === "left") {
      x0 -= deficit;
    } else {
      x0 -= deficit / 2;
      x1 += deficit / 2;
    }
  }
  return { x0, y0: content.y0 - pad.top, x1, y1: content.y1 + pad.bottom };
}
function closeGroupBox(group, inner, hierarchy, boxes, content, widenModes) {
  const rect = wrapContent(group, inner, widenModes?.get(group.id) ?? "symmetric");
  boxes.set(group.id, rect);
  if (group.parent !== void 0 && group.parent !== group.id && hierarchy.byId.has(group.parent)) {
    mergeRect(content, group.parent, rect);
  }
  return rect;
}
function nearestPopulatedAncestor(groupId, hierarchy, populatedIds) {
  for (const anc of hierarchy.ancestors.get(groupId) ?? []) {
    if (populatedIds.has(anc)) return anc;
  }
  return void 0;
}
function placeHostEmptyGroups(state, hostId, nested) {
  const { graph, hierarchy, boxes, content, widenModes } = state;
  const hostContent = content.get(hostId);
  const left = widenModes?.get(hostId) === "left";
  const inList = new Set(nested.map((g) => g.id));
  const kids = /* @__PURE__ */ new Map();
  for (const g of nested) {
    const key = inList.has(g.parent ?? "") ? g.parent : void 0;
    (kids.get(key) ?? kids.set(key, []).get(key)).push(g);
  }
  const place = (g, edgeX, top) => {
    const x = edgeX + (left ? -g.padding.right : g.padding.left);
    const y0 = top + g.padding.top;
    let y2 = y0;
    for (const child of kids.get(g.id) ?? []) y2 = place(child, x, y2).y1 + graph.spacing.node;
    const inner = content.get(g.id) ?? { x0: x, y0, x1: x, y1: y0 };
    const rect = wrapContent(g, inner, left ? "left" : "right");
    boxes.set(g.id, rect);
    if (g.parent !== void 0 && g.parent !== g.id && hierarchy.byId.has(g.parent)) {
      mergeRect(content, g.parent, rect);
    }
    return rect;
  };
  let y = hostContent.y1 + graph.spacing.node;
  for (const g of kids.get(void 0) ?? []) {
    y = Math.max(y, place(g, left ? hostContent.x1 : hostContent.x0, y).y1 + graph.spacing.node);
  }
}
function placeNestedEmptyGroups(state, empty, populatedIds) {
  const { hierarchy, boxes, content, widenModes } = state;
  const topEmpty = [];
  const byHost = /* @__PURE__ */ new Map();
  for (const g of empty) {
    const host = nearestPopulatedAncestor(g.id, hierarchy, populatedIds);
    if (host === void 0) {
      topEmpty.push(g);
    } else {
      const list = byHost.get(host);
      if (list) list.push(g);
      else byHost.set(host, [g]);
    }
  }
  if (byHost.size === 0) return topEmpty;
  for (const [hostId, nested] of byHost) {
    placeHostEmptyGroups(state, hostId, nested);
  }
  for (const g of hierarchy.innerFirst) {
    if (populatedIds.has(g.id)) {
      closeGroupBox(g, content.get(g.id), hierarchy, boxes, content, widenModes);
    }
  }
  return topEmpty;
}
function computePopulatedGroups(graph, hierarchy, boxes, widenModes) {
  const content = /* @__PURE__ */ new Map();
  for (const n of graph.nodes) {
    if (n.parent !== void 0 && hierarchy.byId.has(n.parent)) {
      mergeRect(content, n.parent, boxes.get(n.id));
    }
  }
  const populatedIds = /* @__PURE__ */ new Set();
  const empty = [];
  for (const g of hierarchy.innerFirst) {
    const inner = content.get(g.id);
    if (!inner) {
      empty.push(g);
      continue;
    }
    populatedIds.add(g.id);
    closeGroupBox(g, inner, hierarchy, boxes, content, widenModes);
  }
  const topEmpty = empty.length > 0 ? placeNestedEmptyGroups(
    { graph, hierarchy, boxes, content, widenModes },
    empty,
    populatedIds
  ) : empty;
  return { content, empty: topEmpty };
}
function emptyGroupStartY(boxes, spacingNode) {
  let bottomY = -Infinity;
  for (const rect of boxes.values()) {
    if (rect.y1 > bottomY) bottomY = rect.y1;
  }
  return bottomY === -Infinity ? 0 : bottomY + spacingNode;
}
function populateAllGroupBoxes(graph, hierarchy, boxes, widenModes) {
  if (graph.groups.length === 0) return;
  const { content, empty } = computePopulatedGroups(graph, hierarchy, boxes, widenModes);
  if (empty.length === 0) return;
  let cursor = emptyGroupStartY(boxes, graph.spacing.node);
  const emptySet = new Set(empty);
  for (const g of empty) {
    const inner = content.get(g.id) ?? {
      x0: 0,
      y0: cursor + g.padding.top,
      x1: 0,
      y1: cursor + g.padding.top
    };
    const rect = closeGroupBox(g, inner, hierarchy, boxes, content);
    cursor = Math.max(cursor, rect.y1 + graph.spacing.node);
  }
  for (const g of hierarchy.innerFirst) {
    if (!emptySet.has(g)) {
      closeGroupBox(g, content.get(g.id), hierarchy, boxes, content, widenModes);
    }
  }
}
function collectSubtreeNodes(forest, rootIdx) {
  const result = [];
  const stack = [rootIdx];
  while (stack.length > 0) {
    const u = stack.pop();
    result.push(u);
    for (const c of forest.children[u]) stack.push(c);
  }
  return result;
}
function subtreeGroupSet(graph, hierarchy, members, excluded) {
  const groups = /* @__PURE__ */ new Set();
  for (const idx of members) {
    const id = graph.nodes[idx].id;
    for (const gId of hierarchy.ancestors.get(id) ?? []) {
      if (!excluded.has(gId)) groups.add(gId);
    }
  }
  return groups;
}
function measureSubtreeSpan(graph, members, extraGroups, boxes, acrossY) {
  let acrossStart = Infinity;
  let acrossEnd = -Infinity;
  let depthStart = Infinity;
  let depthEnd = -Infinity;
  const take = (r) => {
    const a0 = acrossY ? r.y0 : r.x0;
    const a1 = acrossY ? r.y1 : r.x1;
    const d0 = acrossY ? r.x0 : r.y0;
    const d1 = acrossY ? r.x1 : r.y1;
    if (a0 < acrossStart) acrossStart = a0;
    if (a1 > acrossEnd) acrossEnd = a1;
    if (d0 < depthStart) depthStart = d0;
    if (d1 > depthEnd) depthEnd = d1;
  };
  for (const idx of members) take(boxes.get(graph.nodes[idx].id));
  for (const gId of extraGroups) {
    const r = boxes.get(gId);
    if (r) take(r);
  }
  return { acrossStart, acrossEnd, depthStart, depthEnd };
}
function translateNodes(ctx, members, dx, dy) {
  for (const idx of members) {
    const id = ctx.graph.nodes[idx].id;
    const c = ctx.centres.get(id);
    const b = ctx.boxes.get(id);
    ctx.centres.set(id, { x: c.x + dx, y: c.y + dy });
    ctx.boxes.set(id, { x0: b.x0 + dx, y0: b.y0 + dy, x1: b.x1 + dx, y1: b.y1 + dy });
  }
}
function shiftNodes(ctx, members, delta) {
  translateNodes(ctx, members, ctx.acrossY ? 0 : delta, ctx.acrossY ? delta : 0);
}
function exclusiveItems(a, b) {
  const out = [];
  for (const id of a) {
    if (!b.has(id)) out.push(id);
  }
  return out;
}
function hasSharedGroup(groups, target) {
  for (const gId of groups) {
    if (target.has(gId)) return true;
  }
  return false;
}
function pairSeparationDelta(ctx, left, right) {
  const onlyLeft = exclusiveItems(left.groups, right.groups);
  const onlyRight = exclusiveItems(right.groups, left.groups);
  if (onlyLeft.length === 0 && onlyRight.length === 0) return { delta: 0, blockingLeft: [] };
  const spanL = measureSubtreeSpan(ctx.graph, left.members, onlyLeft, ctx.boxes, ctx.acrossY);
  const spanR = measureSubtreeSpan(ctx.graph, right.members, onlyRight, ctx.boxes, ctx.acrossY);
  if (spanL.depthEnd <= spanR.depthStart || spanR.depthEnd <= spanL.depthStart) {
    return { delta: 0, blockingLeft: [] };
  }
  if (spanL.acrossStart >= spanR.acrossEnd + ctx.graph.spacing.node) {
    return { delta: 0, blockingLeft: [] };
  }
  const delta = Math.max(0, spanL.acrossEnd + ctx.graph.spacing.node - spanR.acrossStart);
  return { delta, blockingLeft: delta > 0 ? onlyLeft : [] };
}
function requiredShiftForSibling(ctx, infos, j) {
  let required = 0;
  const blockingLeft = /* @__PURE__ */ new Set();
  for (let i = 0; i < j; i++) {
    const { delta, blockingLeft: leftOnly } = pairSeparationDelta(ctx, infos[i], infos[j]);
    if (delta <= 0) continue;
    for (const gId of leftOnly) blockingLeft.add(gId);
    if (delta > required) required = delta;
  }
  return { required, blockingLeft };
}
function separateSiblingList(ctx, siblings, excludedGroups) {
  if (siblings.length < 2) return false;
  const infos = siblings.map((s) => {
    const members = collectSubtreeNodes(ctx.forest, s);
    return { members, groups: subtreeGroupSet(ctx.graph, ctx.hierarchy, members, excludedGroups) };
  });
  let shifted = false;
  for (let j = 1; j < siblings.length; j++) {
    const { required, blockingLeft } = requiredShiftForSibling(ctx, infos, j);
    if (required <= 0) continue;
    shifted = true;
    for (let k = j; k < siblings.length; k++) {
      if (!hasSharedGroup(infos[k].groups, blockingLeft)) {
        shiftNodes(ctx, infos[k].members, required);
      }
    }
    computePopulatedGroups(ctx.graph, ctx.hierarchy, ctx.boxes, ctx.widenModes);
  }
  return shifted;
}
function recenterNode(ctx, id, kids) {
  const c = ctx.centres.get(id);
  let minPos = Infinity;
  let maxPos = -Infinity;
  for (const k of kids) {
    const p = ctx.centres.get(ctx.graph.nodes[k].id);
    const coord = ctx.acrossY ? p.y : p.x;
    if (coord < minPos) minPos = coord;
    if (coord > maxPos) maxPos = coord;
  }
  const target = (minPos + maxPos) / 2;
  const delta = target - (ctx.acrossY ? c.y : c.x);
  if (delta === 0) return;
  const b = ctx.boxes.get(id);
  if (ctx.acrossY) {
    ctx.centres.set(id, { x: c.x, y: target });
    ctx.boxes.set(id, { x0: b.x0, y0: b.y0 + delta, x1: b.x1, y1: b.y1 + delta });
  } else {
    ctx.centres.set(id, { x: target, y: c.y });
    ctx.boxes.set(id, { x0: b.x0 + delta, y0: b.y0, x1: b.x1 + delta, y1: b.y1 });
  }
}
function postOrderNodes(forest) {
  const order = [];
  const stack = [];
  for (let i = forest.roots.length - 1; i >= 0; i--) stack.push(forest.roots[i]);
  while (stack.length > 0) {
    const u = stack.pop();
    order.push(u);
    for (const c of forest.children[u]) stack.push(c);
  }
  order.reverse();
  return order;
}
function horizontalEdgeSign(orientation, childIdx, side) {
  if (orientation === "LR") return 1;
  if (orientation === "RL") return -1;
  return side?.[childIdx] === -1 ? -1 : 1;
}
function enteringHorizontalPadding(hierarchy, entering, sign) {
  const sideKey = sign === 1 ? "left" : "right";
  let total = 0;
  for (const gId of entering) {
    total += hierarchy.byId.get(gId).padding[sideKey];
  }
  return total;
}
function groupExitOverflow(gBox, childBox, clearance, sign) {
  return sign === 1 ? gBox.x1 + clearance - childBox.x0 : childBox.x1 - (gBox.x0 - clearance);
}
function exitingShiftForChild(ctx, parentId, childIdx, subtree, sign) {
  const childId = ctx.graph.nodes[childIdx].id;
  const parentAnc = new Set(ctx.hierarchy.ancestors.get(parentId) ?? []);
  const childAnc = new Set(ctx.hierarchy.ancestors.get(childId) ?? []);
  const exited = exclusiveItems(parentAnc, childAnc);
  if (exited.length === 0) return 0;
  const subtreeGroups = subtreeGroupSet(ctx.graph, ctx.hierarchy, subtree(), /* @__PURE__ */ new Set());
  const exiting = exited.filter((gId) => !subtreeGroups.has(gId));
  if (exiting.length === 0) return 0;
  const enterPad = enteringHorizontalPadding(
    ctx.hierarchy,
    exclusiveItems(childAnc, parentAnc),
    sign
  );
  const childBox = ctx.boxes.get(childId);
  const clearance = ctx.graph.spacing.node + enterPad;
  let shift = 0;
  for (const gId of exiting) {
    const gBox = ctx.boxes.get(gId);
    if (gBox) shift = Math.max(shift, groupExitOverflow(gBox, childBox, clearance, sign));
  }
  return shift;
}
function clearExitedGroupsHorizontally(ctx, orientation, side) {
  if (orientation === "TB" || orientation === "BT") return;
  const stack = [];
  for (let i = ctx.forest.roots.length - 1; i >= 0; i--) stack.push(ctx.forest.roots[i]);
  while (stack.length > 0) {
    const u = stack.pop();
    const parentId = ctx.graph.nodes[u].id;
    const kids = ctx.forest.children[u];
    for (const v of kids) {
      const sign = horizontalEdgeSign(orientation, v, side);
      const subtreeOf = () => collectSubtreeNodes(ctx.forest, v);
      const shift = exitingShiftForChild(ctx, parentId, v, subtreeOf, sign);
      if (shift > 0) {
        translateNodes(ctx, subtreeOf(), sign * shift, 0);
        computePopulatedGroups(ctx.graph, ctx.hierarchy, ctx.boxes, ctx.widenModes);
      }
    }
    for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
  }
}
var OVERLAP_EPS = 1e-6;
function boxesOverlap(a, b) {
  return a.x0 < b.x1 - OVERLAP_EPS && b.x0 < a.x1 - OVERLAP_EPS && a.y0 < b.y1 - OVERLAP_EPS && b.y0 < a.y1 - OVERLAP_EPS;
}
function acrossBounds(r, acrossY) {
  return acrossY ? [r.y0, r.y1] : [r.x0, r.x1];
}
function isNestedPair(hierarchy, aId, bId) {
  return (hierarchy.ancestors.get(aId)?.includes(bId) ?? false) || (hierarchy.ancestors.get(bId)?.includes(aId) ?? false);
}
function highestDisjointAncestor(hierarchy, itemId, otherId) {
  const otherAnc = new Set(hierarchy.ancestors.get(otherId) ?? []);
  otherAnc.add(otherId);
  let top;
  for (const anc of hierarchy.ancestors.get(itemId) ?? []) {
    if (otherAnc.has(anc)) break;
    top = anc;
  }
  return top;
}
function groupMemberIndices(graph, hierarchy, groupId) {
  const members = [];
  graph.nodes.forEach((n, idx) => {
    if (hierarchy.ancestors.get(n.id)?.includes(groupId)) members.push(idx);
  });
  return members;
}
function collectSameScopeSubtree(ctx, rootIdx, excludeIdx) {
  const allowed = new Set(ctx.hierarchy.ancestors.get(ctx.graph.nodes[rootIdx].id) ?? []);
  const result = [];
  const stack = [rootIdx];
  while (stack.length > 0) {
    const u = stack.pop();
    if (u === excludeIdx) continue;
    result.push(u);
    for (const c of ctx.forest.children[u]) {
      const cAnc = ctx.hierarchy.ancestors.get(ctx.graph.nodes[c].id) ?? [];
      if (cAnc.every((gId) => allowed.has(gId))) stack.push(c);
    }
  }
  return result;
}
function minAcrossOf(ctx, members) {
  let minStart = Infinity;
  for (const idx of members) {
    const [start] = acrossBounds(ctx.boxes.get(ctx.graph.nodes[idx].id), ctx.acrossY);
    if (start < minStart) minStart = start;
  }
  return minStart;
}
function applyOverlapShift(ctx, mover, delta) {
  if (delta <= 0) return false;
  shiftNodes(ctx, mover, delta);
  computePopulatedGroups(ctx.graph, ctx.hierarchy, ctx.boxes, ctx.widenModes);
  return true;
}
function shiftNodePastBlocker(ctx, moverIdx, otherId, otherEnd, excludeIdx) {
  const moverId = ctx.graph.nodes[moverIdx].id;
  const topGroup = highestDisjointAncestor(ctx.hierarchy, moverId, otherId);
  const mover = topGroup ? groupMemberIndices(ctx.graph, ctx.hierarchy, topGroup) : collectSameScopeSubtree(ctx, moverIdx, excludeIdx);
  const moverStart = topGroup ? acrossBounds(ctx.boxes.get(topGroup), ctx.acrossY)[0] : minAcrossOf(ctx, mover);
  return applyOverlapShift(ctx, mover, otherEnd + ctx.graph.spacing.node - moverStart);
}
function shiftGroupPair(ctx, g1, g2) {
  const top1 = highestDisjointAncestor(ctx.hierarchy, g1, g2) ?? g1;
  const top2 = highestDisjointAncestor(ctx.hierarchy, g2, g1) ?? g2;
  const m1 = groupMemberIndices(ctx.graph, ctx.hierarchy, top1);
  const m2 = groupMemberIndices(ctx.graph, ctx.hierarchy, top2);
  if (m1.length === 0 && m2.length === 0) return false;
  const [s1, e1] = acrossBounds(ctx.boxes.get(top1), ctx.acrossY);
  const [s2, e2] = acrossBounds(ctx.boxes.get(top2), ctx.acrossY);
  const moveSecond = m2.length > 0 && (m1.length === 0 || s2 >= s1);
  const mover = moveSecond ? m2 : m1;
  const delta = moveSecond ? e1 + ctx.graph.spacing.node - s2 : e2 + ctx.graph.spacing.node - s1;
  return applyOverlapShift(ctx, mover, delta);
}
function resolveGroupPairOverlap(ctx) {
  const populated = ctx.graph.groups.filter((g) => ctx.boxes.has(g.id));
  for (let i = 0; i < populated.length; i++) {
    const g1 = populated[i].id;
    const b1 = ctx.boxes.get(g1);
    for (let j = i + 1; j < populated.length; j++) {
      const g2 = populated[j].id;
      if (isNestedPair(ctx.hierarchy, g1, g2) || !boxesOverlap(b1, ctx.boxes.get(g2))) continue;
      if (shiftGroupPair(ctx, g1, g2)) return true;
    }
  }
  return false;
}
function resolveNodeGroupOverlap(ctx) {
  for (let ni = 0; ni < ctx.graph.nodes.length; ni++) {
    const nodeId = ctx.graph.nodes[ni].id;
    const nodeBox = ctx.boxes.get(nodeId);
    for (const g of ctx.graph.groups) {
      const gBox = ctx.boxes.get(g.id);
      if (!gBox || isNestedPair(ctx.hierarchy, nodeId, g.id) || !boxesOverlap(nodeBox, gBox)) {
        continue;
      }
      const [, gEnd] = acrossBounds(gBox, ctx.acrossY);
      if (shiftNodePastBlocker(ctx, ni, g.id, gEnd)) return true;
    }
  }
  return false;
}
function shiftNodePair(ctx, i, j) {
  const idI = ctx.graph.nodes[i].id;
  const idJ = ctx.graph.nodes[j].id;
  const boxI = ctx.boxes.get(idI);
  const boxJ = ctx.boxes.get(idJ);
  if (!boxesOverlap(boxI, boxJ)) return false;
  const [sI, eI] = acrossBounds(boxI, ctx.acrossY);
  const [sJ, eJ] = acrossBounds(boxJ, ctx.acrossY);
  if (sJ >= sI) return shiftNodePastBlocker(ctx, j, idI, eI, i);
  return shiftNodePastBlocker(ctx, i, idJ, eJ, j);
}
function resolveNodePairOverlap(ctx) {
  const n = ctx.graph.nodes.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (shiftNodePair(ctx, i, j)) return true;
    }
  }
  return false;
}
function clearNonNestedOverlaps(ctx) {
  const maxPasses = (ctx.graph.nodes.length + ctx.graph.groups.length + 1) * 4;
  for (let pass = 0; pass < maxPasses; pass++) {
    if (resolveGroupPairOverlap(ctx)) continue;
    if (resolveNodeGroupOverlap(ctx)) continue;
    if (resolveNodePairOverlap(ctx)) continue;
    return;
  }
}
function separateOverlappingGroups(ctx, orientation, side) {
  if (ctx.graph.groups.length === 0) return;
  computePopulatedGroups(ctx.graph, ctx.hierarchy, ctx.boxes, ctx.widenModes);
  clearExitedGroupsHorizontally(ctx, orientation, side);
  for (const u of postOrderNodes(ctx.forest)) {
    const kids = ctx.forest.children[u];
    if (kids.length < 2) continue;
    const parentId = ctx.graph.nodes[u].id;
    const excluded = new Set(ctx.hierarchy.ancestors.get(parentId) ?? []);
    const isTwoSidedRoot = side !== void 0 && ctx.forest.parent[u] === -1;
    if (isTwoSidedRoot) {
      const rightKids = kids.filter((c) => side[c] === 1);
      const leftKids = kids.filter((c) => side[c] === -1);
      separateSiblingList(ctx, rightKids, excluded);
      separateSiblingList(ctx, leftKids, excluded);
    } else if (separateSiblingList(ctx, kids, excluded)) {
      recenterNode(ctx, parentId, kids);
      computePopulatedGroups(ctx.graph, ctx.hierarchy, ctx.boxes, ctx.widenModes);
    }
  }
  separateSiblingList(ctx, ctx.forest.roots, /* @__PURE__ */ new Set());
  clearNonNestedOverlaps(ctx);
}
function titleAlignment(group) {
  if (group.titlePosition?.endsWith("left")) return -1;
  return group.titlePosition?.endsWith("right") ? 1 : 0;
}
function groupTitlePoint(group, rect) {
  const isBottom = group.titlePosition?.startsWith("bottom") === true;
  const align = titleAlignment(group);
  const drop = (isBottom ? group.padding.bottom : group.padding.top) / 2;
  const inset = align < 0 ? group.padding.left : group.padding.right;
  const reach = (rect.x1 - rect.x0) / 2 - inset - (group.title?.width ?? 0) / 2;
  return {
    x: (rect.x0 + rect.x1) / 2 + align * reach,
    y: isBottom ? rect.y1 - drop : rect.y0 + drop
  };
}
function buildModelGroups(graph, boxes, dx, dy) {
  const groups = /* @__PURE__ */ new Map();
  for (const g of graph.groups) {
    const raw = boxes.get(g.id);
    const shifted = {
      x0: raw.x0 + dx,
      y0: raw.y0 + dy,
      x1: raw.x1 + dx,
      y1: raw.y1 + dy
    };
    groups.set(g.id, {
      x: (shifted.x0 + shifted.x1) / 2,
      y: (shifted.y0 + shifted.y1) / 2,
      width: shifted.x1 - shifted.x0,
      height: shifted.y1 - shifted.y0,
      title: groupTitlePoint(g, shifted)
    });
  }
  return groups;
}

// layout-tidy-tree/src/routes.ts
var LABEL_GAP = 4;
var CLEAR_SLACK = 0.25;
var OWN_EPS = 1e-6;
function sizeDepth(size, horizontal) {
  if (!size) return 0;
  return horizontal ? size.width : size.height;
}
function sizeBreadth(size, horizontal) {
  if (!size) return 0;
  return horizontal ? size.height : size.width;
}
function endReserves(edge, headRoom) {
  return {
    start: edge.startMarker?.length ?? 0,
    end: Math.max(edge.endMarker?.length ?? 0, headRoom)
  };
}
function edgeLabelDepth(edge, horizontal, headRoom = 0, stepped = false) {
  const dm = sizeDepth(edge.label, horizontal);
  const ds = sizeDepth(edge.startLabel, horizontal);
  const de = sizeDepth(edge.endLabel, horizontal);
  if (dm === 0 && ds === 0 && de === 0) return 0;
  if (ds === 0 && de === 0) return dm;
  const { start, end } = endReserves(edge, headRoom);
  if (dm === 0 && !stepped) {
    const startSpan = ds > 0 ? start + ds + LABEL_GAP : start;
    const endSpan = de > 0 ? end + de + LABEL_GAP : end;
    return startSpan + endSpan + LABEL_GAP;
  }
  const startHalf = ds > 0 ? start + ds + 2 * LABEL_GAP + dm / 2 : start + dm / 2;
  const endHalf = de > 0 ? end + de + 2 * LABEL_GAP + dm / 2 : end + dm / 2;
  return 2 * Math.max(startHalf, endHalf);
}
function edgeLabelBreadth(edge, horizontal) {
  return Math.max(
    sizeBreadth(edge.label, horizontal),
    sizeBreadth(edge.startLabel, horizontal),
    sizeBreadth(edge.endLabel, horizontal)
  );
}
function treeEndpoints(direction, sourceBox, targetBox) {
  const { exitPort, entryPort } = directionSpec(direction);
  return {
    start: portPointOnBox(sourceBox, direction, "exit"),
    end: portPointOnBox(targetBox, direction, "entry"),
    ports: { source: exitPort, target: entryPort }
  };
}
function routeTreeEdge(direction, sourceBox, targetBox, routing) {
  const { start, end, ports } = treeEndpoints(direction, sourceBox, targetBox);
  if (routing !== "stepped") {
    return { points: [start, end], ports };
  }
  if (start.axis === "v") {
    const midY = (start.y + end.y) / 2;
    return {
      points: [start, { x: start.x, y: midY, axis: "v" }, { x: end.x, y: midY, axis: "h" }, end],
      ports
    };
  }
  const midX = (start.x + end.x) / 2;
  return {
    points: [start, { x: midX, y: start.y, axis: "h" }, { x: midX, y: end.y, axis: "v" }, end],
    ports
  };
}
function exitPoint(box, dx, dy) {
  const hw = (box.x1 - box.x0) / 2;
  const hh = (box.y1 - box.y0) / 2;
  const cx = box.x0 + hw;
  const cy = box.y0 + hh;
  const tx = dx === 0 ? Infinity : hw / Math.abs(dx);
  const ty = dy === 0 ? Infinity : hh / Math.abs(dy);
  const t = boxExit(hw, hh, dx, dy);
  const horizontal = tx <= ty;
  let side;
  if (horizontal) {
    side = dx >= 0 ? "right" : "left";
  } else {
    side = dy >= 0 ? "bottom" : "top";
  }
  return {
    point: { x: cx + dx * t, y: cy + dy * t, axis: horizontal ? "h" : "v" },
    side
  };
}
function routeNonTreeEdge(sourceBox, targetBox, loopReach) {
  if (sourceBox === targetBox) {
    const q = (sourceBox.y1 - sourceBox.y0) / 4;
    const cy = (sourceBox.y0 + sourceBox.y1) / 2;
    return {
      points: [
        { x: sourceBox.x1, y: cy - q, axis: "h" },
        { x: sourceBox.x1 + loopReach, y: cy - q, axis: "h" },
        { x: sourceBox.x1 + loopReach, y: cy + q, axis: "v" },
        { x: sourceBox.x1, y: cy + q, axis: "h" }
      ],
      ports: { source: "right", target: "right" }
    };
  }
  let dx = (targetBox.x0 + targetBox.x1 - sourceBox.x0 - sourceBox.x1) / 2;
  const dy = (targetBox.y0 + targetBox.y1 - sourceBox.y0 - sourceBox.y1) / 2;
  if (dx === 0 && dy === 0) dx = 1;
  const a = exitPoint(sourceBox, dx, dy);
  const b = exitPoint(targetBox, -dx, -dy);
  return {
    points: [a.point, { ...b.point, axis: a.point.axis }],
    ports: { source: a.side, target: b.side }
  };
}
function labelRectAt(center, size) {
  return {
    x0: center.x - size.width / 2,
    y0: center.y - size.height / 2,
    x1: center.x + size.width / 2,
    y1: center.y + size.height / 2
  };
}
function rectsOverlap(a, b) {
  return a.x0 < b.x1 - CLEAR_SLACK && b.x0 < a.x1 - CLEAR_SLACK && a.y0 < b.y1 - CLEAR_SLACK && b.y0 < a.y1 - CLEAR_SLACK;
}
function outwardVector(side) {
  if (side === "left") return { x: -1, y: 0 };
  if (side === "right") return { x: 1, y: 0 };
  return side === "top" ? { x: 0, y: -1 } : { x: 0, y: 1 };
}
function markerEnvelope(anchor, next, side, marker, followSegment) {
  let ux;
  let uy;
  const segLen = followSegment ? Math.hypot(next.x - anchor.x, next.y - anchor.y) : 0;
  if (segLen > 0) {
    ux = (next.x - anchor.x) / segLen;
    uy = (next.y - anchor.y) / segLen;
  } else {
    const out = outwardVector(side);
    ux = out.x;
    uy = out.y;
  }
  const tipX = anchor.x + ux * marker.length;
  const tipY = anchor.y + uy * marker.length;
  const halfW = marker.width / 2;
  const spreadX = Math.abs(uy) * halfW;
  const spreadY = Math.abs(ux) * halfW;
  return {
    x0: Math.min(anchor.x, tipX) - spreadX,
    y0: Math.min(anchor.y, tipY) - spreadY,
    x1: Math.max(anchor.x, tipX) + spreadX,
    y1: Math.max(anchor.y, tipY) + spreadY
  };
}
function collectMarkerRects(graph, routed) {
  const rects = [];
  graph.edges.forEach((edge, i) => {
    const { route, treeDir, isSelfLoop } = routed[i];
    const pts = route.points;
    if (pts.length < 2) return;
    const followSegment = graph.routing === "straight" || !treeDir && !isSelfLoop;
    if (edge.startMarker) {
      rects.push(
        markerEnvelope(pts[0], pts[1], route.ports.source, edge.startMarker, followSegment)
      );
    }
    if (edge.endMarker) {
      const n = pts.length;
      rects.push(
        markerEnvelope(pts[n - 1], pts[n - 2], route.ports.target, edge.endMarker, followSegment)
      );
    }
  });
  return rects;
}
function isClear(rect, isEnd, ctx) {
  for (const box of ctx.nodeRects) {
    if (rectsOverlap(rect, box)) return false;
  }
  for (const other of ctx.placed) {
    if (rectsOverlap(rect, other)) return false;
  }
  if (isEnd) {
    for (const marker of ctx.markerRects) {
      if (rectsOverlap(rect, marker)) return false;
    }
  }
  return true;
}
function segmentCrossesRect(a, b, rect) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  const edges = [
    [-dx, a.x - rect.x0],
    [dx, rect.x1 - a.x],
    [-dy, a.y - rect.y0],
    [dy, rect.y1 - a.y]
  ];
  for (const [p, q] of edges) {
    if (Math.abs(p) < OWN_EPS) {
      if (q <= OWN_EPS) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
  }
  return t1 - t0 > OWN_EPS;
}
function isClearOf(at, { ctx, size, isEnd, own }) {
  const rect = labelRectAt(at, size);
  return isClear(rect, isEnd, ctx) && !(own && segmentCrossesRect(own[0], own[1], rect));
}
function besideSegmentPoint(anchor, ux, uy, size, sideSign) {
  const nx = -uy * sideSign;
  const ny = ux * sideSign;
  const halfPerp = (Math.abs(nx) * size.width + Math.abs(ny) * size.height) / 2;
  const off = halfPerp + LABEL_GAP;
  return { x: anchor.x + nx * off, y: anchor.y + ny * off };
}
function preferredSteppedSide(cross, isStart) {
  if (isStart) return cross > 1e-6 ? -1 : 1;
  return cross < -1e-6 ? -1 : 1;
}
function preferredChordSide(dotPlus, isStart) {
  if (isStart) return dotPlus >= 0 ? 1 : -1;
  return dotPlus <= 0 ? 1 : -1;
}
function treeEndLabelCandidates(edge, ctx, dir, slot, size) {
  const first = ctx.route.points[0];
  const last = ctx.route.points[ctx.route.points.length - 1];
  const { fx, fy, horizontal } = directionSpec(dir);
  const gap = (last.x - first.x) * fx + (last.y - first.y) * fy;
  const depth = horizontal ? size.width : size.height;
  const reserves = endReserves(edge, ctx.headRoom);
  const isStart = slot === "startLabel";
  const offset = isStart ? reserves.start + LABEL_GAP + depth / 2 : gap - (reserves.end + LABEL_GAP + depth / 2);
  if (ctx.stepped) {
    const base2 = isStart ? { x: first.x + fx * offset, y: first.y + fy * offset } : { x: last.x - fx * (gap - offset), y: last.y - fy * (gap - offset) };
    const cross = (last.x - first.x) * -fy + (last.y - first.y) * fx;
    const preferred2 = preferredSteppedSide(cross, isStart);
    return [
      besideSegmentPoint(base2, fx, fy, size, preferred2),
      besideSegmentPoint(base2, fx, fy, size, -preferred2)
    ];
  }
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const len = Math.hypot(dx, dy);
  const ux = len > 0 ? dx / len : fx;
  const uy = len > 0 ? dy / len : fy;
  const fraction = gap > 0 ? offset / gap : 0.5;
  const base = { x: first.x + dx * fraction, y: first.y + dy * fraction };
  const preferred = preferredChordSide(-uy * fx + ux * fy, isStart);
  return [
    besideSegmentPoint(base, ux, uy, size, preferred),
    besideSegmentPoint(base, ux, uy, size, -preferred)
  ];
}
function treeLabelCandidates(edge, ctx, dir, slot, size) {
  if (slot !== "label") {
    return treeEndLabelCandidates(edge, ctx, dir, slot, size);
  }
  const first = ctx.route.points[0];
  const last = ctx.route.points[ctx.route.points.length - 1];
  const { fx, fy } = directionSpec(dir);
  const halfGap = ((last.x - first.x) * fx + (last.y - first.y) * fy) / 2;
  const onChildColumn = { x: last.x - fx * halfGap, y: last.y - fy * halfGap };
  const onChord = { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 };
  return ctx.stepped ? [onChildColumn, onChord] : [onChord, onChildColumn];
}
function selfLoopCandidates(edge, route, slot, size) {
  const outer = route.points[1];
  const outerEnd = route.points[2];
  const cy = (outer.y + outerEnd.y) / 2;
  const x = outer.x + size.width / 2 + LABEL_GAP;
  if (slot === "label") return [{ x, y: cy }];
  const midHalf = edge.label ? edge.label.height / 2 + LABEL_GAP : LABEL_GAP;
  const dy = midHalf + size.height / 2;
  return [{ x, y: slot === "startLabel" ? cy - dy : cy + dy }];
}
function straightEdgeCandidates(edge, route, slot, size, headRoom) {
  const first = route.points[0];
  const last = route.points[route.points.length - 1];
  if (slot === "label") {
    return [{ x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }];
  }
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const len = Math.hypot(dx, dy);
  const ux = len > 0 ? dx / len : 1;
  const uy = len > 0 ? dy / len : 0;
  const halfAlong = (Math.abs(ux) * size.width + Math.abs(uy) * size.height) / 2;
  const reserves = endReserves(edge, headRoom);
  const isStart = slot === "startLabel";
  const reserve = isStart ? reserves.start : reserves.end;
  const rawAlong = reserve + LABEL_GAP + halfAlong;
  const fits = reserve > 0 && rawAlong + halfAlong <= len;
  const along = fits ? rawAlong : Math.min(len / 2, rawAlong);
  const base = isStart ? { x: first.x + ux * along, y: first.y + uy * along } : { x: last.x - ux * along, y: last.y - uy * along };
  return [besideSegmentPoint(base, ux, uy, size, 1), besideSegmentPoint(base, ux, uy, size, -1)];
}
function unionRects(groups) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const list of groups) {
    for (const r of list) {
      x0 = Math.min(x0, r.x0);
      y0 = Math.min(y0, r.y0);
      x1 = Math.max(x1, r.x1);
      y1 = Math.max(y1, r.y1);
    }
  }
  return x0 <= x1 ? { x0, y0, x1, y1 } : void 0;
}
function clearBeyondBlockers(anchor, normalX, normalY, search) {
  const { ctx, size, isEnd } = search;
  const bounds = unionRects(
    isEnd ? [ctx.nodeRects, ctx.placed, ctx.markerRects] : [ctx.nodeRects, ctx.placed]
  );
  if (!bounds) return anchor;
  const hw = size.width / 2;
  const hh = size.height / 2;
  const candidates = [
    { x: bounds.x1 + hw + LABEL_GAP, y: anchor.y },
    { x: bounds.x0 - hw - LABEL_GAP, y: anchor.y },
    { x: anchor.x, y: bounds.y1 + hh + LABEL_GAP },
    { x: anchor.x, y: bounds.y0 - hh - LABEL_GAP }
  ];
  const corners = [
    { x: bounds.x0, y: bounds.y0 },
    { x: bounds.x1, y: bounds.y0 },
    { x: bounds.x0, y: bounds.y1 },
    { x: bounds.x1, y: bounds.y1 }
  ];
  const halfProj = Math.abs(normalX) * hw + Math.abs(normalY) * hh;
  for (const sign of [1, -1]) {
    const vx = normalX * sign;
    const vy = normalY * sign;
    let maxProj = 0;
    for (const c of corners) {
      const proj = (c.x - anchor.x) * vx + (c.y - anchor.y) * vy;
      if (proj > maxProj) maxProj = proj;
    }
    const dist = maxProj + halfProj + LABEL_GAP;
    candidates.push({ x: anchor.x + vx * dist, y: anchor.y + vy * dist });
  }
  candidates.sort(
    (a, b) => Math.hypot(a.x - anchor.x, a.y - anchor.y) - Math.hypot(b.x - anchor.x, b.y - anchor.y)
  );
  for (const candidate of candidates) {
    if (isClearOf(candidate, search)) {
      return candidate;
    }
  }
  return candidates[0];
}
function searchOutward(anchor, normalX, normalY, search) {
  const { size } = search;
  const step = Math.max(Math.min(size.width, size.height), 8) + LABEL_GAP;
  for (let ring = 1; ring <= 200; ring++) {
    const dist = ring * step;
    for (const sign of [1, -1]) {
      const candidate = {
        x: anchor.x + normalX * dist * sign,
        y: anchor.y + normalY * dist * sign
      };
      if (isClearOf(candidate, search)) {
        return candidate;
      }
    }
  }
  return clearBeyondBlockers(anchor, normalX, normalY, search);
}
function normalForSlot(route, slot, isSelfLoop) {
  if (isSelfLoop) return { nx: 1, ny: 0 };
  const pts = route.points;
  const n = pts.length;
  let a = pts[0];
  let b = pts[n - 1];
  if (n >= 2 && slot === "startLabel") {
    b = pts[1];
  } else if (n >= 2 && slot === "endLabel") {
    a = pts[n - 2];
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) return { nx: 1, ny: 0 };
  return { nx: -dy / len, ny: dx / len };
}
function ownSegment(ctx, slot) {
  const pts = ctx.route.points;
  if (slot === "label" || ctx.isSelfLoop || pts.length < 2) return void 0;
  return slot === "startLabel" ? [pts[0], pts[1]] : [pts[pts.length - 2], pts[pts.length - 1]];
}
function placeSingleLabel(candidates, ctx, slot, size) {
  const isEnd = slot !== "label";
  for (const candidate of candidates) {
    const rect = labelRectAt(candidate, size);
    if (isClear(rect, isEnd, ctx)) {
      ctx.placed.push(rect);
      return candidate;
    }
  }
  const { nx, ny } = normalForSlot(ctx.route, slot, ctx.isSelfLoop);
  const own = ownSegment(ctx, slot);
  const chosen = searchOutward(candidates[0], nx, ny, { ctx, size, isEnd, own });
  ctx.placed.push(labelRectAt(chosen, size));
  return chosen;
}
function candidatesForSlot(edge, ctx, treeDir, slot, size) {
  if (treeDir) return treeLabelCandidates(edge, ctx, treeDir, slot, size);
  if (ctx.isSelfLoop) return selfLoopCandidates(edge, ctx.route, slot, size);
  return straightEdgeCandidates(edge, ctx.route, slot, size, ctx.headRoom);
}
function attachAllEdgeLabels(graph, routed, nodeRects) {
  const placed = [];
  const markerRects = collectMarkerRects(graph, routed);
  const stepped = graph.routing === "stepped";
  const headRoom = graph.headRoom ?? 0;
  return graph.edges.map((edge, edgeIdx) => {
    const { route, treeDir, isSelfLoop } = routed[edgeIdx];
    const ctx = {
      route,
      isSelfLoop,
      stepped,
      headRoom,
      nodeRects,
      markerRects,
      placed
    };
    const out = { points: route.points, ports: route.ports };
    const slots = [
      ["label", edge.label],
      ["startLabel", edge.startLabel],
      ["endLabel", edge.endLabel]
    ];
    for (const [slot, size] of slots) {
      if (!size) continue;
      const candidates = candidatesForSlot(edge, ctx, treeDir, slot, size);
      out[slot] = placeSingleLabel(candidates, ctx, slot, size);
    }
    return out;
  });
}

// layout-tidy-tree/src/engine.ts
function parentDepthGap(ctx, parentIdx, childIndices) {
  const { horizontal } = directionSpec(ctx.direction);
  const parentId = ctx.graph.nodes[parentIdx].id;
  let gap = ctx.graph.spacing.rank;
  for (const childIdx of childIndices) {
    const edgeIdx = ctx.forest.via[childIdx];
    if (edgeIdx >= 0) {
      const labelNeed = edgeLabelDepth(
        ctx.graph.edges[edgeIdx],
        horizontal,
        ctx.graph.headRoom ?? 0,
        ctx.graph.routing === "stepped"
      );
      if (labelNeed > gap) gap = labelNeed;
    }
    if (ctx.graph.groups.length > 0) {
      const groupNeed = groupBoundaryDepthGap(
        ctx.hierarchy,
        parentId,
        ctx.graph.nodes[childIdx].id,
        ctx.direction,
        ctx.graph.spacing.node
      );
      if (groupNeed > gap) gap = groupNeed;
    }
  }
  return gap;
}
function wrapChildWithLabel(ctx, childIdx, childNode, labelY, gap) {
  const edgeIdx = ctx.forest.via[childIdx];
  if (edgeIdx < 0) return { node: childNode };
  const { horizontal } = directionSpec(ctx.direction);
  const labelB = edgeLabelBreadth(ctx.graph.edges[edgeIdx], horizontal);
  if (labelB <= 0) return { node: childNode };
  const childRaw = ctx.graph.nodes[childIdx];
  const childBreadth = horizontal ? childRaw.height : childRaw.width;
  const width = Math.max(labelB, childBreadth) + ctx.graph.spacing.node;
  const virtual = createTidyNode(VIRTUAL_LABEL_INDEX, width, gap, labelY, [childNode]);
  return { node: virtual, virtual };
}
function collectSubtreeOrder(ctx, rootIndex, startY) {
  const { horizontal } = directionSpec(ctx.direction);
  const order = [];
  const stack = [{ index: rootIndex, y: startY }];
  while (stack.length > 0) {
    const item = stack.pop();
    const raw = ctx.graph.nodes[item.index];
    const depth = horizontal ? raw.width : raw.height;
    const kids = ctx.forest.children[item.index];
    const gap = parentDepthGap(ctx, item.index, kids);
    order.push({ index: item.index, y: item.y, gap });
    const childY = item.y + depth + gap;
    for (let i = kids.length - 1; i >= 0; i--) {
      stack.push({ index: kids[i], y: childY });
    }
  }
  return order;
}
function buildSubtree(ctx, rootIndex, startY) {
  const { horizontal } = directionSpec(ctx.direction);
  const siblingGap = ctx.graph.spacing.node;
  const order = collectSubtreeOrder(ctx, rootIndex, startY);
  const byIndex = /* @__PURE__ */ new Map();
  const built = [];
  for (let k = order.length - 1; k >= 0; k--) {
    const { index, y, gap } = order[k];
    const raw = ctx.graph.nodes[index];
    const breadth = horizontal ? raw.height : raw.width;
    const depth = horizontal ? raw.width : raw.height;
    let hasVirtual = false;
    const childNodes = [];
    for (const c of ctx.forest.children[index]) {
      const wrapped = wrapChildWithLabel(ctx, c, byIndex.get(c), y + depth, gap);
      if (wrapped.virtual) {
        hasVirtual = true;
        built.push(wrapped.virtual);
      }
      childNodes.push(wrapped.node);
    }
    const tidy = createTidyNode(
      index,
      breadth + siblingGap,
      hasVirtual ? depth : depth + gap,
      y,
      childNodes
    );
    byIndex.set(index, tidy);
    built.push(tidy);
  }
  return { root: byIndex.get(rootIndex), nodes: built };
}
function subtreeBreadthSpan(nodes, siblingGap) {
  const halfGap = siblingGap / 2;
  let minB = Infinity;
  let maxB = -Infinity;
  for (const node of nodes) {
    const start = node.x + halfGap;
    const end = node.x + node.width - halfGap;
    if (start < minB) minB = start;
    if (end > maxB) maxB = end;
  }
  return [minB, maxB];
}
function measureSubtreeHeight(input, childIndex) {
  const { root, nodes } = buildSubtree({ ...input, direction: "LR" }, childIndex, 0);
  layoutContourTree(root);
  const [minY, maxY] = subtreeBreadthSpan(nodes, input.graph.spacing.node);
  return maxY - minY;
}
function splitRootChildren(childIndices, heights, siblingGap) {
  const count = childIndices.length;
  if (count <= 1) return { right: childIndices, left: [] };
  let total = 0;
  for (const h of heights) total += h;
  let bestCut = 1;
  let bestDiff = Infinity;
  let rightSum = 0;
  for (let k = 1; k < count; k++) {
    rightSum += heights[k - 1];
    const diff = Math.abs(2 * rightSum - total + (2 * k - count) * siblingGap);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestCut = k;
    }
  }
  return {
    right: childIndices.slice(0, bestCut),
    left: childIndices.slice(bestCut)
  };
}
function placeTwoSidedHalf(input, rootIndex, childIndices, sign) {
  if (childIndices.length === 0) return [];
  const subCtx = { ...input, direction: sign === 1 ? "LR" : "RL" };
  const siblingGap = input.graph.spacing.node;
  const rootRaw = input.graph.nodes[rootIndex];
  const rootGap = parentDepthGap(subCtx, rootIndex, childIndices);
  const startY = rootRaw.width + rootGap;
  const childRoots = [];
  const descendants = [];
  let hasVirtual = false;
  for (const childIndex of childIndices) {
    const sub = buildSubtree(subCtx, childIndex, startY);
    const wrapped = wrapChildWithLabel(subCtx, childIndex, sub.root, rootRaw.width, rootGap);
    if (wrapped.virtual) hasVirtual = true;
    childRoots.push(wrapped.node);
    descendants.push(...sub.nodes);
  }
  const sideRoot = createTidyNode(
    rootIndex,
    rootRaw.height + siblingGap,
    hasVirtual ? rootRaw.width : rootRaw.width + rootGap,
    0,
    childRoots
  );
  layoutContourTree(sideRoot);
  const rootCenterY = sideRoot.x + sideRoot.width / 2;
  const halfRootW = rootRaw.width / 2;
  const placed = [];
  for (const tidy of descendants) {
    if (isVirtualNode(tidy.index)) continue;
    const raw = input.graph.nodes[tidy.index];
    placed.push({
      index: tidy.index,
      x: sign * (tidy.y + raw.width / 2 - halfRootW),
      y: tidy.x + tidy.width / 2 - rootCenterY
    });
  }
  return placed;
}
function layoutTwoSided(input) {
  const { graph, forest } = input;
  const centres = /* @__PURE__ */ new Map();
  const boxes = /* @__PURE__ */ new Map();
  const side = new Int8Array(graph.nodes.length);
  let cursor = 0;
  forest.roots.forEach((rootIndex, treeIdx) => {
    const childIndices = forest.children[rootIndex];
    const heights = childIndices.map((c) => measureSubtreeHeight(input, c));
    const { right, left } = splitRootChildren(childIndices, heights, graph.spacing.node);
    const placed = [{ index: rootIndex, x: 0, y: 0 }];
    for (const item of placeTwoSidedHalf(input, rootIndex, right, 1)) {
      side[item.index] = 1;
      placed.push(item);
    }
    for (const item of placeTwoSidedHalf(input, rootIndex, left, -1)) {
      side[item.index] = -1;
      placed.push(item);
    }
    let minY = Infinity;
    let maxY = -Infinity;
    for (const item of placed) {
      const hh = graph.nodes[item.index].height / 2;
      if (item.y - hh < minY) minY = item.y - hh;
      if (item.y + hh > maxY) maxY = item.y + hh;
    }
    const shiftY = treeIdx === 0 ? 0 : cursor - minY;
    for (const item of placed) {
      const raw = graph.nodes[item.index];
      const y = item.y + shiftY;
      centres.set(raw.id, { x: item.x, y });
      boxes.set(raw.id, {
        x0: item.x - raw.width / 2,
        y0: y - raw.height / 2,
        x1: item.x + raw.width / 2,
        y1: y + raw.height / 2
      });
    }
    cursor = maxY + shiftY + graph.spacing.node;
  });
  return { centres, boxes, side };
}
function computeBounds(graph, boxes, routes) {
  const all = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const include = (x0, y0, x1, y1) => {
    all.x0 = Math.min(all.x0, x0);
    all.y0 = Math.min(all.y0, y0);
    all.x1 = Math.max(all.x1, x1);
    all.y1 = Math.max(all.y1, y1);
  };
  for (const box of boxes.values()) include(box.x0, box.y0, box.x1, box.y1);
  graph.edges.forEach((edge, i) => {
    const route = routes[i];
    for (const p of route.points) include(p.x, p.y, p.x, p.y);
    for (const [size, p] of [
      [edge.label, route.label],
      [edge.startLabel, route.startLabel],
      [edge.endLabel, route.endLabel]
    ]) {
      if (size && p) {
        include(
          p.x - size.width / 2,
          p.y - size.height / 2,
          p.x + size.width / 2,
          p.y + size.height / 2
        );
      }
    }
  });
  return all.x0 > all.x1 ? { x0: 0, y0: 0, x1: 0, y1: 0 } : all;
}
function layoutDirectional(input, direction) {
  const { graph, forest } = input;
  const { horizontal } = directionSpec(direction);
  const siblingGap = graph.spacing.node;
  const boxes = /* @__PURE__ */ new Map();
  const centres = /* @__PURE__ */ new Map();
  let cursor = 0;
  const subCtx = { ...input, direction };
  forest.roots.forEach((rootIndex, treeIdx) => {
    const { root, nodes: tidyNodes } = buildSubtree(subCtx, rootIndex, 0);
    layoutContourTree(root);
    const [minB, maxB] = subtreeBreadthSpan(tidyNodes, siblingGap);
    const shiftB = treeIdx === 0 ? 0 : cursor - minB;
    for (const tidy of tidyNodes) {
      if (isVirtualNode(tidy.index)) continue;
      const raw = graph.nodes[tidy.index];
      const depth = horizontal ? raw.width : raw.height;
      const pos = toDiagramCoords(direction, tidy.x + shiftB + tidy.width / 2, tidy.y + depth / 2);
      centres.set(raw.id, pos);
      boxes.set(raw.id, {
        x0: pos.x - raw.width / 2,
        y0: pos.y - raw.height / 2,
        x1: pos.x + raw.width / 2,
        y1: pos.y + raw.height / 2
      });
    }
    cursor = maxB + shiftB + siblingGap;
  });
  return { centres, boxes };
}
var TIDY_TREE_CONFIG_IGNORED = "TIDY_TREE_CONFIG_IGNORED";
var EXPLICIT_ORIENTATIONS = /* @__PURE__ */ new Set([
  "two-sided",
  "TB",
  "BT",
  "LR",
  "RL"
]);
function describeValue(value) {
  if (typeof value === "string") return `'${value}'`;
  if (typeof value === "number" || typeof value === "boolean" || value === null) {
    return String(value);
  }
  return typeof value;
}
function autoOrientation(graph) {
  return graph.twoSided === true ? "two-sided" : graph.direction;
}
function readRawOrientation(ctx) {
  const cfg = ctx?.config;
  return cfg?.tidyTree?.orientation;
}
function resolveOrientation(graph, ctx) {
  const raw = readRawOrientation(ctx);
  if (raw === void 0 || raw === "auto") return autoOrientation(graph);
  if (typeof raw === "string" && EXPLICIT_ORIENTATIONS.has(raw)) {
    return raw;
  }
  const warning = {
    code: TIDY_TREE_CONFIG_IGNORED,
    message: `Ignored tidyTree.orientation (${describeValue(raw)}): expected 'auto', 'two-sided', 'TB', 'BT', 'LR', or 'RL'; using 'auto'.`
  };
  if (ctx?.warn) {
    ctx.warn(warning);
  } else {
    note(ctx?.config, warning);
  }
  return autoOrientation(graph);
}
function treeEdgeDirection(side, targetIdx, fallback) {
  if (!side) return fallback;
  return side[targetIdx] === -1 ? "RL" : "LR";
}
function resolveEndpointBox(id, useBorder, nodeParent, hierarchy, boxes) {
  if (useBorder && !hierarchy.byId.has(id)) {
    const up = nodeParent.get(id);
    if (up !== void 0 && hierarchy.byId.has(up)) {
      return { box: boxes.get(up), forcedBorder: true };
    }
  }
  return { box: boxes.get(id), forcedBorder: false };
}
var tidyTreeEngine = (graph, ctx) => {
  const nodeIndex = checkGraph(graph);
  const pad = graph.diagramPadding ?? 0;
  const orientation = resolveOrientation(graph, ctx);
  const modelDirection = orientation === "two-sided" ? graph.direction : orientation;
  if (graph.nodes.length === 0 && graph.groups.length === 0) {
    return {
      width: 2 * pad,
      height: 2 * pad,
      nodes: /* @__PURE__ */ new Map(),
      edges: /* @__PURE__ */ new Map(),
      groups: /* @__PURE__ */ new Map(),
      direction: modelDirection
    };
  }
  const input = {
    graph,
    forest: buildForest(graph, nodeIndex),
    hierarchy: buildGroupHierarchy(graph)
  };
  const { forest, hierarchy } = input;
  const { centres, boxes, side } = orientation === "two-sided" ? layoutTwoSided(input) : layoutDirectional(input, orientation);
  const acrossY = orientation === "two-sided" || directionSpec(orientation).horizontal;
  const widenModes = computeGroupWidenModes(graph, hierarchy, orientation, side);
  separateOverlappingGroups(
    { graph, forest, hierarchy, centres, boxes, acrossY, widenModes },
    orientation,
    side
  );
  populateAllGroupBoxes(graph, hierarchy, boxes, widenModes);
  const nodeParent = new Map(graph.nodes.map((n) => [n.id, n.parent]));
  const loopReach = Math.max(graph.spacing.rank / 2, 10);
  const routedEdges = graph.edges.map((edge, edgeIndex) => {
    const targetIdx = nodeIndex.get(edge.target);
    const src = resolveEndpointBox(edge.source, edge.border?.source, nodeParent, hierarchy, boxes);
    const dst = resolveEndpointBox(edge.target, edge.border?.target, nodeParent, hierarchy, boxes);
    const isTree = !src.forcedBorder && !dst.forcedBorder && targetIdx !== void 0 && forest.via[targetIdx] === edgeIndex;
    if (isTree) {
      const treeDir = treeEdgeDirection(side, targetIdx, modelDirection);
      return {
        route: routeTreeEdge(treeDir, src.box, dst.box, graph.routing),
        treeDir,
        isSelfLoop: false
      };
    }
    return {
      route: routeNonTreeEdge(src.box, dst.box, loopReach),
      treeDir: void 0,
      isSelfLoop: src.box === dst.box
    };
  });
  const nodeRects = graph.nodes.map((n) => boxes.get(n.id));
  const routes = attachAllEdgeLabels(graph, routedEdges, nodeRects);
  const all = computeBounds(graph, boxes, routes);
  const dx = pad - all.x0;
  const dy = pad - all.y0;
  const shiftPoint = (p) => ({ ...p, x: p.x + dx, y: p.y + dy });
  const nodes = /* @__PURE__ */ new Map();
  for (const raw of graph.nodes) {
    const pos = centres.get(raw.id);
    nodes.set(raw.id, { x: pos.x + dx, y: pos.y + dy, width: raw.width, height: raw.height });
  }
  const edges = /* @__PURE__ */ new Map();
  graph.edges.forEach((edge, i) => {
    const r = routes[i];
    edges.set(edge.id, {
      points: r.points.map(shiftPoint),
      ports: r.ports,
      ...r.label ? { label: shiftPoint(r.label) } : {},
      ...r.startLabel ? { startLabel: shiftPoint(r.startLabel) } : {},
      ...r.endLabel ? { endLabel: shiftPoint(r.endLabel) } : {}
    });
  });
  return {
    width: all.x1 - all.x0 + 2 * pad,
    height: all.y1 - all.y0 + 2 * pad,
    nodes,
    edges,
    groups: buildModelGroups(graph, boxes, dx, dy),
    direction: modelDirection
  };
};
export {
  tidyTreeEngine
};

import {
  AT,
  BACKSLASH,
  COLON,
  DASH,
  DOT,
  DQUOTE,
  HASH,
  LBRACE,
  LBRACKET,
  RBRACKET,
  UNDERSCORE,
  isBlank,
  isDigit,
  isLetter,
  lineEnd,
  newlineAt,
  scanWhile
} from "./chunk-VVXL4NBI.mjs";

// core/src/parser-kit/json-fold.ts
var DOLLAR = 36;
var isJsonWordChar = (c) => isLetter(c) || isDigit(c) || c === DASH || c === UNDERSCORE;
var isPathChar = (c) => isLetter(c) || isDigit(c) || c === UNDERSCORE || c === DOLLAR || c === DOT || c === LBRACKET || c === RBRACKET;
function quotedStringEnd(src, i) {
  const stop = lineEnd(src, i);
  let j = i + 1;
  while (j < stop) {
    const c = src.charCodeAt(j);
    if (c === DQUOTE) return j + 1;
    j += c === BACKSLASH ? 2 : 1;
  }
  return stop;
}
function foldPathEnd(src, i) {
  let j = i;
  while (j < src.length) {
    const c = src.charCodeAt(j);
    if (c === DQUOTE) j = quotedStringEnd(src, j);
    else if (isPathChar(c)) j++;
    else break;
  }
  return j > i && src.charCodeAt(j) === AT && src.charCodeAt(j + 1) === LBRACE ? j : -1;
}
var isStatementWord = (word) => word === "direction" || word === "classDef" || word === "class" || word === "style";
function hasKeywordOperand(src, end) {
  if (end === src.length || newlineAt(src, end) > 0 || src.startsWith("%%", end)) return true;
  if (!isBlank(src.charCodeAt(end))) return false;
  const ch = src.charCodeAt(scanWhile(src, end, isBlank));
  return ch !== COLON && ch !== HASH;
}
function isYamlKeywordStatement(src, word, end) {
  return isStatementWord(word) && hasKeywordOperand(src, end);
}

export {
  isJsonWordChar,
  quotedStringEnd,
  foldPathEnd,
  isYamlKeywordStatement
};

// Face layout constants shared by the DOM faces. Every size is in container
// query width units (cqw: 1cqw = 1% of the page width), so type and insets scale
// with the page, never with the window. The canvas renderer uses the same
// proportions (its PAD of 88 on a 1024 wide page is 8.6%).

/** Safe-area inset on every side of a face, in cqw. Never below 8%. */
export const FACE_INSET_CQW = 9;

/** Width available to type inside the safe area, in cqw. */
export const FACE_TEXT_WIDTH_CQW = 100 - FACE_INSET_CQW * 2;

/** Largest the big stat line ever gets, in cqw (canvas: 230 / 1024). */
export const STAT_MAX_CQW = 22;

/** Smallest the big stat line ever gets, in cqw. */
export const STAT_MIN_CQW = 7;

/** Average advance of a bold heading glyph, in em. A little generous so it errs small. */
const GLYPH_EM = 0.6;

/**
 * Font size (cqw) for the big stat line. The longest unbreakable word has to fit
 * the text width on one line, so a word is never split mid-word; words may wrap
 * between each other. A long multi-word line is also capped so it stays a
 * headline rather than filling the page.
 */
export function statSizeCqw(big: string, unit?: string): number {
  const text = unit ? `${big} ${unit}` : big;
  const longestWord = Math.max(1, ...big.split(/\s+/).map((w) => w.length));
  const byWord = FACE_TEXT_WIDTH_CQW / (longestWord * GLYPH_EM);
  const byTotal = (FACE_TEXT_WIDTH_CQW * 2.4) / (Math.max(text.length, 1) * GLYPH_EM);
  return Math.max(STAT_MIN_CQW, Math.min(STAT_MAX_CQW, byWord, byTotal));
}

/** Largest / smallest the quote text gets, in cqw. */
export const QUOTE_MAX_CQW = 7.4;
export const QUOTE_MIN_CQW = 4.6;

/**
 * Font size (cqw) for the quote text. Short Thoughts read big, a 200 character
 * one steps down so it stays within about nine lines of the text width.
 */
export function quoteSizeCqw(text: string): number {
  const n = Math.max(text.length, 1);
  // Lines needed at size s: n * GLYPH_EM * s / width; keep it under ~7 lines of the safe height.
  const bySpace = Math.sqrt((FACE_TEXT_WIDTH_CQW * 46) / (n * GLYPH_EM * 1.15));
  return Math.max(QUOTE_MIN_CQW, Math.min(QUOTE_MAX_CQW, bySpace));
}

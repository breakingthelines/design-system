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

/** Gap between the cover's left text column and the leagues grid, in cqw. */
export const COVER_COLUMN_GAP_CQW = 3;

/** Width of the cover's bottom-left text column, in cqw: the safe width less the leagues grid. */
export function coverColumnWidthCqw(leagueCount: number): number {
  if (leagueCount <= 0) return FACE_TEXT_WIDTH_CQW;
  // The DOM grid is always two columns wide, even for a single league.
  const grid = 2 * COVER_LOGO_CQW + COVER_LOGO_GAP_CQW;
  return FACE_TEXT_WIDTH_CQW - grid - COVER_COLUMN_GAP_CQW;
}

/** A cover crest/logo cell and the gap between cells, in cqw. */
export const COVER_LOGO_CQW = 7.6;
export const COVER_LOGO_GAP_CQW = 1.8;

/** Largest / smallest the cover line gets, in cqw. */
export const COVER_LINE_MAX_CQW = 6.4;
export const COVER_LINE_MIN_CQW = 4.4;

/** Font size (cqw) for the cover line: as big as fits in three lines of the column. */
export function coverLineSizeCqw(text: string, columnCqw: number): number {
  const n = Math.max(text.length, 1);
  const bySpace = (3 * columnCqw) / (n * 0.58);
  return Math.max(COVER_LINE_MIN_CQW, Math.min(COVER_LINE_MAX_CQW, bySpace));
}

/**
 * Cover furniture metrics, in cqw, shared by FaceDOM and drawFaceCanvas so both
 * place the parts alike. The left column stacks bottom-up: handle, byline,
 * "This week" row (with the stamp at its right end), cover line.
 */
export const COVER_TYPE = {
  handle: 2.3,
  avatar: 4.4,
  avatarOverlap: 1.4,
  bylineText: 2.4,
  bylineGap: 1.2,
  weekLabel: 1.6,
  fixture: 4.2,
  kickoff: 2.4,
  stampLabel: 1.5,
  stampValue: 4.6,
  stampPadX: 1.4,
  stampPadY: 1.0,
  stampBorder: 0.3,
  stampGap: 2,
  /** Space below each block, in cqw. */
  gapBelowByline: 2.2,
  gapBelowWeek: 3.2,
  gapBelowLine: 3.2,
  /** Line-height multipliers. */
  lhLabel: 1.2,
  lhFixture: 1.1,
  lhKickoff: 1.25,
  lhLine: 1.06,
} as const;

/** Stamp tilt in degrees. */
export const STAMP_ROTATE_DEG = -8;

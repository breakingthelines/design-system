import { describe, expect, it } from 'vitest';

import { bylineText, clampCoverLine } from './face-spec';
import {
  COVER_LINE_MAX_CQW,
  COVER_LINE_MIN_CQW,
  FACE_INSET_CQW,
  FACE_TEXT_WIDTH_CQW,
  QUOTE_MAX_CQW,
  QUOTE_MIN_CQW,
  STAT_MAX_CQW,
  coverColumnWidthCqw,
  coverLineSizeCqw,
  quoteSizeCqw,
  statSizeCqw,
} from './face-layout';

describe('face layout', () => {
  it('keeps at least an 8% inset', () => {
    expect(FACE_INSET_CQW).toBeGreaterThanOrEqual(8);
    expect(FACE_TEXT_WIDTH_CQW).toBe(100 - FACE_INSET_CQW * 2);
  });

  describe('statSizeCqw', () => {
    it('keeps a short grade at full size', () => {
      expect(statSizeCqw('2')).toBe(STAT_MAX_CQW);
    });

    it('fits the longest word on one line, so "Como" is never split', () => {
      const size = statSizeCqw('Como');
      expect(size * 0.6 * 'Como'.length).toBeLessThanOrEqual(FACE_TEXT_WIDTH_CQW + 0.001);
    });

    it('shrinks long names and never drops below the floor', () => {
      expect(statSizeCqw('Bosnia & Herzegovina')).toBeLessThan(statSizeCqw('Como'));
      expect(statSizeCqw('Pneumonoultramicroscopicsilicovolcanoconiosis')).toBeGreaterThanOrEqual(
        7
      );
    });
  });

  describe('quoteSizeCqw', () => {
    it('reads big for a short Thought and steps down for a long one', () => {
      expect(quoteSizeCqw('Como are fifth.')).toBe(QUOTE_MAX_CQW);
      expect(quoteSizeCqw('x'.repeat(200))).toBeLessThan(quoteSizeCqw('x'.repeat(60)));
      expect(quoteSizeCqw('x'.repeat(200))).toBeGreaterThanOrEqual(QUOTE_MIN_CQW);
    });
  });
});

describe('cover parts', () => {
  it('clampCoverLine takes the first sentence, drops the full stop, cuts on a word', () => {
    expect(clampCoverLine('Como are fifth. San Siro tells us.')).toBe('Como are fifth');
    expect(clampCoverLine('  Como   are fifth.  ')).toBe('Como are fifth');
    const long = 'Arteta is right to rotate because a title race is won in March by the squad';
    const out = clampCoverLine(long);
    expect(out.length).toBeLessThanOrEqual(60);
    expect(long.startsWith(out)).toBe(true);
    expect(long[out.length]).toBe(' ');
    expect(clampCoverLine(out)).toBe(out);
  });

  it('bylineText words one, two and many follows', () => {
    expect(bylineText([])).toBe('');
    expect(bylineText(['btl'])).toBe('With @btl');
    expect(bylineText(['@btl', 'tommy'])).toBe('With @btl and @tommy');
    expect(bylineText(['btl', 'tommy', 'gab'])).toBe('With @btl, @tommy and 1 more');
    expect(bylineText(['a', 'b', 'c', 'd'])).toBe('With @a, @b and 2 more');
  });

  it('the text column leaves room for the leagues grid', () => {
    expect(coverColumnWidthCqw(0)).toBe(FACE_TEXT_WIDTH_CQW);
    expect(coverColumnWidthCqw(1)).toBeLessThan(coverColumnWidthCqw(0));
    expect(coverColumnWidthCqw(1)).toBe(coverColumnWidthCqw(2));
    expect(coverColumnWidthCqw(4)).toBe(coverColumnWidthCqw(2));
  });

  it('cover line size steps down for longer lines within bounds', () => {
    const col = coverColumnWidthCqw(2);
    expect(coverLineSizeCqw('Short', col)).toBe(COVER_LINE_MAX_CQW);
    expect(coverLineSizeCqw('x'.repeat(60), col)).toBeLessThan(COVER_LINE_MAX_CQW);
    expect(coverLineSizeCqw('x'.repeat(60), col)).toBeGreaterThanOrEqual(COVER_LINE_MIN_CQW);
  });
});

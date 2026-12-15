import { describe, expect, it } from 'vitest';

import {
  FACE_INSET_CQW,
  FACE_TEXT_WIDTH_CQW,
  QUOTE_MAX_CQW,
  QUOTE_MIN_CQW,
  STAT_MAX_CQW,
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

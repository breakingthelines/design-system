import { describe, expect, it } from 'vitest';

import { GradeBox } from '../grade-box';
import { getSlotAttr, hasSlot, render, sliceSlot } from './test-utils';

describe('GradeBox', () => {
  it('renders a valued box with its grade label', () => {
    const markup = render(<GradeBox value={2} size="sm" />);
    expect(getSlotAttr(markup, 'grade-box', 'data-value')).toBe('2');
    expect(markup).toContain('aria-label="Grade 2');
  });

  it('renders an empty outlined box with no number and an accessible label', () => {
    const markup = render(<GradeBox size="sm" emptyLabel="Rate Saka" />);
    expect(getSlotAttr(markup, 'grade-box', 'data-empty')).toBe('true');
    expect(markup).toContain('aria-label="Rate Saka"');
    expect(markup).toContain('border-dashed');
    expect(markup).not.toContain('data-value');
    expect(sliceSlot(markup, 'grade-box-square')).not.toMatch(/>\d</);
  });

  it('defaults the empty label and keeps the valued box size', () => {
    const empty = render(<GradeBox size="lg" />);
    const valued = render(<GradeBox size="lg" value={1} />);
    expect(empty).toContain('aria-label="Not rated yet"');
    expect(hasSlot(empty, 'grade-box-label')).toBe(false);
    expect(empty).toContain('h-16 w-16');
    expect(valued).toContain('h-16 w-16');
  });
});

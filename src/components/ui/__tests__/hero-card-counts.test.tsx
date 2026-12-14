import * as React from 'react';
import { describe, expect, it } from 'vitest';

import { HeroCard } from '../hero-card';
import { render } from './test-utils';

const item = {
  id: 'c1',
  title: 'A piece',
  author: { name: 'Breaking The Lines' },
  publishedAt: '2026-12-01T00:00:00Z',
  stats: { likes: 1234, comments: 56 },
};

describe('HeroCard counts', () => {
  it('shows the like and comment numbers by default', () => {
    const markup = render(<HeroCard item={item} />);
    expect(markup).toContain('1.2k');
    expect(markup).toContain('>56<');
  });

  it('drops the numbers and keeps the icons with showCounts={false}', () => {
    const markup = render(<HeroCard item={item} showCounts={false} />);
    expect(markup).not.toContain('1.2k');
    expect(markup).not.toContain('>56<');
    expect(markup.match(/<svg/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});

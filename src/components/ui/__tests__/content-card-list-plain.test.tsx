import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ContentCard } from '../content-card';
import type { ContentItem } from '#/types/content';

const item: ContentItem = {
  id: '1',
  title: 'A title',
  imageUrl: 'https://example.test/a.jpg',
  author: { name: 'Zach Lowy', handle: 'zachlowy', initials: 'ZL' },
  publishedAt: '2h ago',
  readTime: '8 min read',
  stats: { likes: 10, comments: 2 },
};

describe('ContentCard list hideEngagement', () => {
  it('keeps the engagement bar by default', () => {
    const html = renderToStaticMarkup(<ContentCard variant="list" item={item} />);
    expect(html).toContain('data-slot="engagement-bar"');
  });

  it('drops it when asked, keeping title and author', () => {
    const html = renderToStaticMarkup(<ContentCard variant="list" item={item} hideEngagement />);
    expect(html).not.toContain('data-slot="engagement-bar"');
    expect(html).toContain('A title');
    expect(html).toContain('Zach Lowy');
  });
});

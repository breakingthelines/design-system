import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { ContentItem } from '#/types/content';
import { ContentCard } from '../content-card';

const item = {
  id: 'a1',
  title: 'Who is Valentin Barco, the prickly Chelsea signing',
  excerpt: 'A standfirst',
  imageUrl: 'https://example.test/a.jpg',
  author: { name: 'Gabriel Foligno', handle: 'gab', initials: 'GF' },
  stats: { likes: 3400, comments: 52 },
} as unknown as ContentItem;

describe('ContentCard mini', () => {
  it('draws thumbnail, title and byline with no engagement bar', () => {
    const html = renderToStaticMarkup(<ContentCard item={item} variant="mini" href="/a" />);
    expect(html).toContain('data-variant="mini"');
    expect(html).toContain('Who is Valentin Barco');
    expect(html).toContain('Gabriel Foligno');
    expect(html).not.toContain('3.4k');
    expect(html).not.toContain('3400');
  });

  it('makes the whole card the link', () => {
    const html = renderToStaticMarkup(<ContentCard item={item} variant="mini" href="/a" />);
    expect(html).toMatch(
      /<a[^>]*href="\/a"[^>]*aria-label="Who is Valentin[^"]*"[^>]*class="[^"]*absolute inset-0/
    );
  });
});

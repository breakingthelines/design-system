import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { HeroCard } from '../hero-card';
import type { ContentItem } from '#/types/content';

const item: ContentItem = {
  id: '1',
  title: 'A title',
  imageUrl: 'https://example.test/a.jpg',
  author: {
    name: 'Zach Lowy',
    handle: 'zachlowy',
    initials: 'ZL',
    avatarUrl: 'https://example.test/z.jpg',
  },
  publishedAt: '2h ago',
  readTime: '8 min read',
  stats: { likes: 10, comments: 2 },
};

describe('HeroCard byline', () => {
  it('keeps the red bars under the title by default', () => {
    const html = renderToStaticMarkup(<HeroCard item={item} authorHref="/zachlowy" />);
    expect(html).toContain('bg-red-100');
    expect(html).not.toContain('data-slot="hero-card-byline"');
  });

  it('draws the avatar and name above the title when asked', () => {
    const html = renderToStaticMarkup(
      <HeroCard item={item} bylinePlacement="above-title" authorHref="/zachlowy" />
    );
    expect(html).toContain('data-slot="hero-card-byline"');
    expect(html).toContain('Zach Lowy');
    expect(html.indexOf('hero-card-byline')).toBeLessThan(html.indexOf('<h2'));
    expect(html).not.toContain('h-4 w-[3px]');
    expect(html).toContain('[@media(pointer:coarse)]:min-h-11');
  });

  it('shows the initials when there is no avatar image', () => {
    const html = renderToStaticMarkup(
      <HeroCard
        item={{ ...item, author: { ...item.author, avatarUrl: undefined } }}
        bylinePlacement="above-title"
      />
    );
    expect(html).toContain('ZL');
  });
});

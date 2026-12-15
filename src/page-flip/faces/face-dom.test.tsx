import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { FaceDOM } from './face-dom';
import type { FaceSpec } from './face-spec';

const cover: FaceSpec = {
  kind: 'cover',
  issueNumber: 1,
  kicker: 'Official First Touch',
  date: '15 DEC 2026',
  handle: '@you',
  clubs: [{ url: 'https://cdn.example/como.png', monogram: 'CO', fit: 'contain' }],
  leagues: [{ url: 'https://cdn.example/seriea.png', monogram: 'SA', fit: 'contain' }],
};

describe('cover crests', () => {
  it('shows the real crest in colour on a light plate, not a whitened canvas', () => {
    const html = renderToStaticMarkup(<FaceDOM spec={cover} headingFont="inter" />);
    for (const part of ['club', 'league']) {
      const m = html.match(new RegExp(`<span data-part="${part}"[^>]*>(.*?)</span>`));
      expect(m, part).toBeTruthy();
      expect(m![0]).toContain('data-plate="white"');
      expect(m![1]).toMatch(/<img[^>]+src="https:\/\/cdn\.example\/[a-z]+\.png"/);
    }
    expect(html).not.toContain('<canvas');
  });
});

describe('inner-page crests', () => {
  const inner: FaceSpec = {
    kind: 'content',
    eyebrow: 'Your football',
    body: {
      type: 'list',
      items: [
        {
          media: {
            url: 'https://cdn.example/pl.png',
            monogram: 'PL',
            fit: 'contain',
            plate: 'grey',
          },
          name: 'Premier League',
        },
        {
          media: { url: 'https://cdn.example/arsenal.png', monogram: 'AR', fit: 'contain' },
          name: 'Arsenal',
        },
      ],
    },
  } as unknown as FaceSpec;

  it('draws crests in colour on a plate whose tone follows the mark', () => {
    const html = renderToStaticMarkup(<FaceDOM spec={inner} headingFont="inter" />);
    expect(html).not.toContain('<canvas');
    expect(html).toMatch(/data-plate="grey"[^>]*>\s*<img[^>]+pl\.png/);
    expect(html).toMatch(/data-plate="white"[^>]*>\s*<img[^>]+arsenal\.png/);
  });
});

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
      expect(m![0]).toContain('bg-white');
      expect(m![1]).toMatch(/<img[^>]+src="https:\/\/cdn\.example\/[a-z]+\.png"/);
    }
    expect(html).not.toContain('<canvas');
  });
});

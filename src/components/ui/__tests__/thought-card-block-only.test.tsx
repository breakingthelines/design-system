import { describe, expect, it } from 'vitest';

import type { ThoughtItem } from '#/types/content';

import { bodyJsonHasBlocks } from '../thought-body';
import { ThoughtCard } from '../thought-card';
import { ThoughtComment } from '../thought-comment';
import { render } from './test-utils';

/*
 * A Thought with no text but a block in its body (a lineup, a shared First Touch
 * issue) still shows the block. A Thought whose body is only empty paragraphs
 * (a GIF with no line) shows no body at all, as before.
 */

const cardOnly = JSON.stringify({
  root: { children: [{ type: 'issue-card', version: 1 }] },
});
const emptyParagraph = JSON.stringify({
  root: { children: [{ type: 'paragraph', children: [] }] },
});

const base: ThoughtItem = {
  id: 't1',
  body: '',
  author: { name: 'Rahul', handle: 'rahul', initials: 'R' },
  createdAt: '1m',
  stats: { likes: 0, comments: 0 },
};

const blockRenderers = { 'issue-card': () => <div data-testid="the-card" /> };

describe('bodyJsonHasBlocks', () => {
  it('is true for a body with a non-paragraph block', () => {
    expect(bodyJsonHasBlocks(cardOnly)).toBe(true);
  });
  it('is false for empty paragraphs, text-only bodies, nothing and garbage', () => {
    expect(bodyJsonHasBlocks(emptyParagraph)).toBe(false);
    expect(bodyJsonHasBlocks(undefined)).toBe(false);
    expect(bodyJsonHasBlocks('not json')).toBe(false);
  });
});

describe('a Thought with no text and a block', () => {
  it('ThoughtCard renders the block', () => {
    const markup = render(
      <ThoughtCard thought={{ ...base, bodyJson: cardOnly }} blockRenderers={blockRenderers} />
    );
    expect(markup).toContain('data-testid="the-card"');
  });

  it('ThoughtComment renders the block', () => {
    const markup = render(
      <ThoughtComment thought={{ ...base, bodyJson: cardOnly }} blockRenderers={blockRenderers} />
    );
    expect(markup).toContain('data-testid="the-card"');
  });

  it('shows no body for an empty paragraph with no text', () => {
    const markup = render(
      <ThoughtCard
        thought={{ ...base, bodyJson: emptyParagraph }}
        blockRenderers={blockRenderers}
      />
    );
    expect(markup).not.toContain('data-slot="thought-body"');
  });
});

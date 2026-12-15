import * as fs from 'node:fs';
import * as path from 'node:path';

import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  ThoughtComment,
  type ThoughtCommentProps,
  type ThoughtCommentThought,
} from '../thought-comment';
import { ThoughtOverflowMenu } from '../thought-overflow-menu';
import { ThoughtsPanel } from '../thoughts-panel';
import { render } from './test-utils';

const root: ThoughtCommentThought = {
  id: 'root-1',
  body: 'Give it to the left back.',
  author: { name: 'Tommy Adams', handle: 'tommy', initials: 'TA' },
  createdAt: '12s',
  stats: { likes: 0, comments: 0 },
};

const pinnedRoot: ThoughtCommentThought = {
  ...root,
  id: 'root-2',
  body: 'The pinned one.',
  pinnedBy: 'Gab',
};

const row = (props: Partial<ThoughtCommentProps> & { thought: ThoughtCommentThought }) => (
  <ThoughtComment
    replyingTo={null}
    onStartReply={vi.fn()}
    onCancelReply={vi.fn()}
    onReplySubmit={vi.fn()}
    {...props}
  />
);

const TRIGGER = 'data-slot="thought-overflow-menu-trigger"';

describe('Thought pin menu', () => {
  it('shows the overflow menu to a viewer who can pin a root Thought', () => {
    const markup = render(row({ thought: root, canPin: true, onPin: vi.fn() }));
    expect(markup).toContain(TRIGGER);
  });

  it('shows no menu when the viewer cannot pin and nothing else is wired', () => {
    const markup = render(row({ thought: root, onPin: vi.fn() }));
    expect(markup).not.toContain(TRIGGER);
  });

  it('never offers Pin on a reply', () => {
    const markup = render(row({ thought: root, isReply: true, canPin: true, onPin: vi.fn() }));
    expect(markup).not.toContain(TRIGGER);
  });

  it('offers Unpin on the pinned Thought and nothing when no unpin handler is wired', () => {
    expect(render(row({ thought: pinnedRoot, canPin: true, onUnpin: vi.fn() }))).toContain(TRIGGER);
    expect(render(row({ thought: pinnedRoot, canPin: true, onPin: vi.fn() }))).not.toContain(
      TRIGGER
    );
  });

  it('keeps the existing Pinned by line', () => {
    expect(render(row({ thought: pinnedRoot }))).toContain('Pinned by Gab');
  });

  it('renders no menu from the bare overflow menu without a pin handler', () => {
    const markup = render(<ThoughtOverflowMenu thought={root} canPin />);
    expect(markup).toBe('');
  });
});

describe('ThoughtsPanel pinned Thought', () => {
  const panel = (thoughts: ThoughtCommentThought[]) =>
    render(<ThoughtsPanel open onClose={vi.fn()} thoughts={thoughts} />);

  it('puts the pinned Thought first whatever its position', () => {
    const markup = panel([root, pinnedRoot]);
    expect(markup.indexOf('The pinned one.')).toBeGreaterThan(-1);
    expect(markup.indexOf('The pinned one.')).toBeLessThan(
      markup.indexOf('Give it to the left back.')
    );
  });

  it('keeps order when nothing is pinned', () => {
    const second = { ...root, id: 'root-3', body: 'Second.' };
    const markup = panel([root, second]);
    expect(markup.indexOf('Give it to the left back.')).toBeLessThan(markup.indexOf('Second.'));
  });
});

describe('No thumbs-down control', () => {
  const files = ['thought-comment.tsx', 'thought-overflow-menu.tsx', 'thoughts-panel.tsx'];
  it.each(files)('%s has no thumbs-down icon or downvote handler', (file) => {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    expect(source).not.toMatch(/ThumbsDown|thumb-down|thumbs-down|downvote|onDislike/i);
  });

  it('renders no thumbs-down control in a thought row', () => {
    const markup = render(row({ thought: pinnedRoot, canPin: true, onUnpin: vi.fn() }));
    expect(markup).not.toMatch(/thumbs?-?down|downvote|dislike/i);
  });
});

type AnyProps = Record<string, unknown> & { children?: React.ReactNode };

function collect(node: React.ReactNode, out: AnyProps[] = []): AnyProps[] {
  if (Array.isArray(node)) node.forEach((c) => collect(c, out));
  else if (React.isValidElement(node)) {
    const props = node.props as AnyProps;
    out.push(props);
    collect(props.children, out);
  }
  return out;
}

function text(node: React.ReactNode): string {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(text).join('');
  if (React.isValidElement(node)) return text((node.props as AnyProps).children);
  return '';
}

/** The menu holds no hooks, so calling it returns its tree with every item. */
function menuItems(props: React.ComponentProps<typeof ThoughtOverflowMenu>) {
  const tree = ThoughtOverflowMenu(props);
  // A menu item wraps an icon and a <span>; the content wrapper only stops propagation.
  return collect(tree).filter(
    (p) =>
      typeof p.onClick === 'function' &&
      React.Children.toArray(p.children).some((c) => React.isValidElement(c) && c.type === 'span')
  );
}

describe('Pin menu item', () => {
  const evt = { stopPropagation: vi.fn() };

  it('reads Pin on an unpinned root and passes the Thought to onPin', () => {
    const onPin = vi.fn();
    const onUnpin = vi.fn();
    const items = menuItems({ thought: root, canPin: true, onPin, onUnpin });
    const pin = items.find((i) => text(i.children) === 'Pin');
    expect(pin).toBeDefined();
    expect(items.find((i) => text(i.children) === 'Unpin')).toBeUndefined();
    (pin?.onClick as ((e: unknown) => void) | undefined)?.(evt);
    expect(onPin).toHaveBeenCalledWith(root);
    expect(onUnpin).not.toHaveBeenCalled();
  });

  it('reads Unpin on the pinned root and passes the Thought to onUnpin', () => {
    const onPin = vi.fn();
    const onUnpin = vi.fn();
    const items = menuItems({ thought: pinnedRoot, canPin: true, pinned: true, onPin, onUnpin });
    const unpin = items.find((i) => text(i.children) === 'Unpin');
    expect(unpin).toBeDefined();
    expect(items.find((i) => text(i.children) === 'Pin')).toBeUndefined();
    (unpin?.onClick as ((e: unknown) => void) | undefined)?.(evt);
    expect(onUnpin).toHaveBeenCalledWith(pinnedRoot);
    expect(onPin).not.toHaveBeenCalled();
  });

  it('has no pin item without canPin', () => {
    const items = menuItems({ thought: root, onPin: vi.fn(), onReport: vi.fn() });
    expect(items.some((i) => ['Pin', 'Unpin'].includes(text(i.children)))).toBe(false);
  });
});

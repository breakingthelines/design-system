import { afterEach, describe, expect, it, vi } from 'vitest';

import { ThoughtCard } from '../thought-card';
import { ThoughtComment, type ThoughtCommentThought } from '../thought-comment';
import { ThoughtComposer } from '../thought-composer';
import { ThoughtOverflowMenu, isThoughtEditable } from '../thought-overflow-menu';
import { hasSlot, render } from './test-utils';

const POSTED = Date.parse('2026-12-15T12:00:00Z');
const WINDOW_MS = 15 * 60 * 1000;
const UNTIL = new Date(POSTED + WINDOW_MS).toISOString();

const thought: ThoughtCommentThought = {
  id: 't1',
  publisherId: 'author-1',
  body: 'First take',
  author: { name: 'Tommy Adams', handle: 'tommy', initials: 'TA' },
  createdAt: '3m',
  stats: { likes: 0, comments: 0 },
  editableUntil: UNTIL,
};

afterEach(() => vi.useRealTimers());

describe('isThoughtEditable around the window boundary', () => {
  const at = (ms: number) => {
    vi.useFakeTimers();
    vi.setSystemTime(ms);
    return isThoughtEditable(thought);
  };

  it('is open at posting time and one second before the end', () => {
    expect(at(POSTED)).toBe(true);
    expect(at(POSTED + WINDOW_MS - 1000)).toBe(true);
  });

  it('is closed at the boundary and after it', () => {
    expect(at(POSTED + WINDOW_MS)).toBe(false);
    expect(at(POSTED + WINDOW_MS + 1000)).toBe(false);
  });

  it('is closed when the thought carries no window', () => {
    expect(isThoughtEditable({ ...thought, editableUntil: undefined })).toBe(false);
    expect(isThoughtEditable({ ...thought, editableUntil: 'not a date' })).toBe(false);
  });
});

describe('Edit in the overflow menu', () => {
  it('renders the trigger for an author who can edit', () => {
    const markup = render(<ThoughtOverflowMenu thought={thought} canEdit onEdit={vi.fn()} />);
    expect(markup).toContain('thought-overflow-menu-trigger');
  });

  it('renders nothing when the viewer is not the author', () => {
    expect(render(<ThoughtOverflowMenu thought={thought} onEdit={vi.fn()} />)).toBe('');
  });

  it('a card shows the menu only to its author', () => {
    const own = render(<ThoughtCard thought={thought} viewerId="author-1" onEdit={vi.fn()} />);
    const other = render(
      <ThoughtCard thought={thought} viewerId="someone-else" onEdit={vi.fn()} />
    );
    expect(own).toContain('thought-overflow-menu-trigger');
    expect(other).not.toContain('thought-overflow-menu-trigger');
  });
});

describe('the Edited label', () => {
  it('shows beside the time on a card and a comment only when edited', () => {
    const edited = { ...thought, edited: true };
    expect(hasSlot(render(<ThoughtCard thought={edited} />), 'thought-edited')).toBe(true);
    expect(hasSlot(render(<ThoughtCard thought={thought} />), 'thought-edited')).toBe(false);
    const row = (t: ThoughtCommentThought) =>
      render(
        <ThoughtComment
          thought={t}
          replyingTo={null}
          onStartReply={vi.fn()}
          onCancelReply={vi.fn()}
          onReplySubmit={vi.fn()}
        />
      );
    expect(hasSlot(row(edited), 'thought-edited')).toBe(true);
    expect(hasSlot(row(thought), 'thought-edited')).toBe(false);
  });
});

describe('ThoughtComposer in edit mode', () => {
  it('opens expanded with Save and Cancel instead of the collapsed prompt', () => {
    const markup = render(
      <ThoughtComposer editing initialText="First take" onCancel={vi.fn()} onSubmit={vi.fn()} />
    );
    expect(markup).toContain('Save');
    expect(markup).toContain('Cancel');
    expect(markup).not.toContain('>Create<');
  });

  it('keeps Create and no Cancel outside edit mode', () => {
    const markup = render(<ThoughtComposer onSubmit={vi.fn()} />);
    expect(markup).not.toContain('Cancel');
    expect(markup).not.toContain('>Post<');
  });
});

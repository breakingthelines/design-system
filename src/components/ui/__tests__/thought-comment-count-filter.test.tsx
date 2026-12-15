import { describe, expect, it } from 'vitest';

import {
  ThoughtComment,
  type ThoughtCommentCountFilter,
  type ThoughtCommentProps,
  type ThoughtCommentThought,
} from '../thought-comment';
import { render } from './test-utils';

/*
 * `countFilter` lets a host apply its public count rule to the like and reply
 * numbers a row prints. The Like control and the Reply control stay whatever it
 * returns; only the numbers go. Without it the row prints any count above 0, as
 * it did before the prop existed.
 */

const base: ThoughtCommentThought = {
  id: '1',
  body: 'Give it to the left back and let him run at them.',
  author: { name: 'Tommy Adams', handle: 'tommy', initials: 'TA' },
  createdAt: '12s',
  permalinkHref: '/@tommy/thoughts/1',
  stats: { likes: 7, comments: 0 },
  replyCount: 2,
};

/* The rule a host passes: likes from 10, replies from 3. */
const floors: ThoughtCommentCountFilter = (kind, value) =>
  value >= (kind === 'likes' ? 10 : 3) ? value : undefined;

function renderRow(
  thought: ThoughtCommentThought = base,
  props: Partial<ThoughtCommentProps> = {}
): string {
  return render(
    <ThoughtComment
      thought={thought}
      user={{ initials: 'V' }}
      replyingTo={null}
      onStartReply={() => {}}
      onCancelReply={() => {}}
      onReplySubmit={() => {}}
      {...props}
    />
  );
}

describe('ThoughtComment countFilter', () => {
  it('prints any count above 0 by default', () => {
    const html = renderRow();
    expect(html).toContain('>7<');
    expect(html).toContain('Reply (2)');
    expect(html).toContain('View 2 replies');
  });

  it('keeps the controls and drops the numbers under the floors', () => {
    const html = renderRow(base, { countFilter: floors });
    expect(html).not.toContain('>7<');
    expect(html).toContain('Reply');
    expect(html).not.toContain('Reply (');
    expect(html).toContain('View replies');
    expect(html).not.toContain('View 2');
  });

  it('prints the numbers at the floors', () => {
    const html = renderRow(
      { ...base, stats: { likes: 10, comments: 0 }, replyCount: 3 },
      { countFilter: floors }
    );
    expect(html).toContain('>10<');
    expect(html).toContain('Reply (3)');
    expect(html).toContain('View 3 replies');
  });

  it('never prints 0', () => {
    const html = renderRow(
      { ...base, stats: { likes: 0, comments: 0 }, replyCount: 0 },
      { countFilter: floors }
    );
    expect(html).not.toContain('>0<');
    expect(html).not.toContain('(0)');
  });

  it('applies to nested replies', () => {
    const reply: ThoughtCommentThought = {
      ...base,
      id: '2',
      stats: { likes: 4, comments: 0 },
      replyCount: 0,
    };
    const html = renderRow({ ...base, replies: [reply], replyCount: 1 }, { countFilter: floors });
    expect(html).not.toContain('>4<');
    expect(html).not.toContain('>7<');
    expect(renderRow({ ...base, replies: [reply], replyCount: 1 })).toContain('>4<');
  });

  it('keeps the signed-out replies label when the number is hidden', () => {
    const html = renderRow(base, { user: undefined, countFilter: floors });
    expect(html).toContain('Replies');
    expect(html).not.toContain('2 replies');
  });
});

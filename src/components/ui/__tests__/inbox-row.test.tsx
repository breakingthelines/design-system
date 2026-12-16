import { describe, expect, it } from 'vitest';

import { inboxEntryOf, groupInbox, type InboxNotice } from '../inbox-model';
import { InboxGroups, InboxRow } from '../inbox-row';
import { InboxPanel } from '../inbox-panel';
import { getSlotAttr, hasSlot, render, slotText, textContent } from './test-utils';

const NOW = new Date(2026, 11, 16, 15, 0);

function notice(p: Partial<InboxNotice> & Pick<InboxNotice, 'id' | 'kind'>): InboxNotice {
  return { createdAt: new Date(NOW.getTime() - 2 * 3_600_000), read: false, ...p };
}

const zach = { id: 'z', name: 'Zach Lowy', avatarUrl: 'https://cdn/z.png', href: '/@zachlowy' };

describe('InboxRow', () => {
  it('reads "Name published" with the title, the time and the cover', () => {
    const markup = render(
      <InboxRow
        now={NOW}
        href="/@zachlowy/john-aldridge"
        entry={inboxEntryOf(
          notice({
            id: 'p',
            kind: 'published',
            actor: zach,
            body: 'John Aldridge',
            coverUrl: 'https://cdn/cover.png',
          })
        )}
      />
    );
    expect(slotText(markup, 'inbox-line')).toBe('Zach Lowy published');
    expect(slotText(markup, 'inbox-subject')).toBe('John Aldridge');
    expect(slotText(markup, 'inbox-time')).toBe('2h ago');
    expect(getSlotAttr(markup, 'inbox-cover', 'src')).toBe('https://cdn/cover.png');
    expect(getSlotAttr(markup, 'inbox-row-link', 'href')).toBe('/@zachlowy/john-aldridge');
    expect(markup).toContain('aria-label="Zach Lowy published. John Aldridge, unread"');
    expect(markup).toContain('href="/@zachlowy"');
  });

  it('shows the blue dot only while unread', () => {
    const unread = render(
      <InboxRow now={NOW} entry={inboxEntryOf(notice({ id: 'a', kind: 'reply', actor: zach }))} />
    );
    const read = render(
      <InboxRow
        now={NOW}
        entry={inboxEntryOf(notice({ id: 'a', kind: 'reply', actor: zach, read: true }))}
      />
    );
    expect(getSlotAttr(unread, 'inbox-unread-dot', 'class')).toContain('bg-[#00a1eb]');
    expect(getSlotAttr(read, 'inbox-unread-dot', 'class')).toContain('bg-transparent');
    expect(unread).toContain('data-unread="true"');
    expect(read).not.toContain('data-unread');
  });

  it('gives a person without a photo a silhouette, not initials or the BTL mark', () => {
    const markup = render(
      <InboxRow
        now={NOW}
        entry={inboxEntryOf(
          notice({ id: 'f', kind: 'follow', actor: { id: 'l', name: 'Leo Thomas' } })
        )}
      />
    );
    expect(getSlotAttr(markup, 'inbox-avatar', 'data-avatar')).toBe('actor');
    expect(markup).toContain('<svg');
    expect(textContent(markup)).not.toContain('LT');
  });

  it('uses the BTL mark only for BTL, and the crest for a league', () => {
    const btl = render(
      <InboxRow
        now={NOW}
        entry={inboxEntryOf(notice({ id: 't', kind: 'task', title: 'Finish your profile' }))}
      />
    );
    expect(getSlotAttr(btl, 'inbox-avatar', 'data-avatar')).toBe('btl');
    const crest = render(
      <InboxRow
        now={NOW}
        entry={inboxEntryOf(
          notice({
            id: 'r',
            kind: 'result',
            title: 'Line Breakers League',
            crestSources: ['https://cdn/pl.png'],
          })
        )}
      />
    );
    expect(getSlotAttr(crest, 'inbox-avatar', 'data-avatar')).toBe('crest');
  });

  it('has a red badge only when picks are closing', () => {
    const picks = render(
      <InboxRow
        now={NOW}
        entry={inboxEntryOf(
          notice({
            id: 'pk',
            kind: 'picks',
            title: 'L',
            deadline: new Date(NOW.getTime() + 3_600_000),
          })
        )}
      />
    );
    expect(getSlotAttr(picks, 'inbox-badge', 'data-accent')).toBe('');
    expect(hasSlot(picks, 'inbox-time')).toBe(false);
    for (const kind of [
      'published',
      'follow',
      'like',
      'reply',
      'mention',
      'result',
      'task',
    ] as const) {
      const markup = render(
        <InboxRow now={NOW} entry={inboxEntryOf(notice({ id: kind, kind, actor: zach }))} />
      );
      expect(getSlotAttr(markup, 'inbox-badge', 'data-accent')).toBeUndefined();
    }
  });

  it('shows Follow back when asked and not otherwise', () => {
    const entry = inboxEntryOf(notice({ id: 'f', kind: 'follow', actor: zach }));
    const withButton = render(
      <InboxRow now={NOW} entry={entry} followBack={{ onClick: () => {} }} />
    );
    expect(slotText(withButton, 'inbox-follow-back')).toBe('Follow back');
    expect(hasSlot(render(<InboxRow now={NOW} entry={entry} />), 'inbox-follow-back')).toBe(false);
  });

  it('never underlines, and turns the name and title red on row hover', () => {
    const markup = render(
      <InboxRow
        now={NOW}
        href="/x"
        entry={inboxEntryOf(notice({ id: 'u', kind: 'published', actor: zach, body: 'John' }))}
      />
    );
    expect(markup).not.toMatch(/hover:underline|[" ]underline[" ]/);
    expect(getSlotAttr(markup, 'inbox-subject', 'class')).toContain(
      'group-hover/inbox-row:text-red-100'
    );
    expect(markup).toMatch(/class="[^"]*hover:text-red-100[^"]*"[^>]*>Zach Lowy/);
    expect(markup).toContain('group-hover/inbox-row:text-red-100');
  });

  it('draws Follow back in BTL red without dimming on hover', () => {
    const entry = inboxEntryOf(notice({ id: 'f', kind: 'follow', actor: zach }));
    const markup = render(<InboxRow now={NOW} entry={entry} followBack={{ onClick: () => {} }} />);
    const cls = getSlotAttr(markup, 'inbox-follow-back', 'class') ?? '';
    expect(cls).toContain('bg-red-100');
    expect(cls).toContain('hover:bg-red-300');
    expect(cls).not.toContain('hover:opacity');
    expect(cls).toContain('focus-visible:ring-2');
  });

  it('wraps long words and holds the lists inside their own width', () => {
    const row = render(
      <InboxRow
        now={NOW}
        entry={inboxEntryOf(notice({ id: 'w', kind: 'published', actor: zach, body: 'x' }))}
      />
    );
    expect(getSlotAttr(row, 'inbox-line', 'class')).toContain('[overflow-wrap:anywhere]');
    expect(getSlotAttr(row, 'inbox-subject', 'class')).toContain('[overflow-wrap:anywhere]');
    const panel = render(<InboxPanel activity={<p>a</p>} tasks={<p>t</p>} />);
    expect(panel).toContain('overflow-x-hidden');
  });

  it('draws faces under a bundle of more than two people', () => {
    const actors = ['Leo Thomas', 'Dean', 'Gabriel', 'Hank', 'Zeke'].map((name) => ({
      id: name,
      name,
    }));
    const markup = render(
      <InboxRow
        now={NOW}
        entry={inboxEntryOf(
          notice({
            id: 'b',
            kind: 'follow',
            actor: actors[0],
            actors,
            actorCount: 5,
            bundleKey: 'follows:2026-12-16',
          })
        )}
      />
    );
    expect(slotText(markup, 'inbox-line')).toBe('Leo Thomas and 4 others followed you');
    expect(hasSlot(markup, 'inbox-faces')).toBe(true);
  });

  it('is plain text with no row link when there is nowhere to go', () => {
    const markup = render(
      <InboxRow
        now={NOW}
        entry={inboxEntryOf(notice({ id: 'a', kind: 'other', title: 'Hidden' }))}
      />
    );
    expect(hasSlot(markup, 'inbox-row-link')).toBe(false);
  });
});

describe('InboxGroups', () => {
  it('heads each group with its label', () => {
    const groups = groupInbox(
      [
        notice({
          id: 'a',
          kind: 'reply',
          actor: zach,
          createdAt: new Date(NOW.getTime() - 3_600_000),
        }),
        notice({
          id: 'b',
          kind: 'reply',
          actor: zach,
          createdAt: new Date(NOW.getTime() - 30 * 3_600_000),
        }),
      ],
      { now: NOW }
    );
    const markup = render(
      <InboxGroups
        groups={groups}
        renderEntry={(e) => <InboxRow key={e.key} now={NOW} entry={e} />}
      />
    );
    expect(markup).toContain('<h3');
    expect(textContent(markup)).toMatch(/^Today .* Yesterday /);
  });
});

describe('InboxPanel', () => {
  it('heads the panel "Inbox", with a back caret only when it can close', () => {
    const dropdown = render(<InboxPanel activity={<p>a</p>} tasks={<p>t</p>} />);
    expect(dropdown).toContain('>Inbox</h2>');
    expect(hasSlot(dropdown, 'inbox-back')).toBe(false);
    const sheet = render(<InboxPanel activity={<p>a</p>} tasks={<p>t</p>} onBack={() => {}} />);
    expect(hasSlot(sheet, 'inbox-back')).toBe(true);
  });

  it('marks Tasks with a dot while one is unread and offers Mark all read', () => {
    const markup = render(
      <InboxPanel activity={<p>a</p>} tasks={<p>t</p>} tasksUnread onMarkAllRead={() => {}} />
    );
    expect(hasSlot(markup, 'inbox-tasks-dot')).toBe(true);
    expect(slotText(markup, 'inbox-mark-all')).toBe('Mark all read');
  });

  it('animates its two panels inside one grid cell', () => {
    const markup = render(<InboxPanel activity={<p>a</p>} tasks={<p>t</p>} />);
    expect(hasSlot(markup, 'tabs-panels')).toBe(true);
    expect(markup).toContain('data-animated="true"');
  });
});

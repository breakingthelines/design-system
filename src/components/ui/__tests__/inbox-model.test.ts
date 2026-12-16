import { describe, expect, it } from 'vitest';

import {
  formatInboxDeadline,
  groupInbox,
  inboxCopy,
  inboxEntryOf,
  inboxSentence,
  sortInboxTasks,
  type InboxActor,
  type InboxNotice,
} from '../inbox-model';

const NOW = new Date(2026, 11, 16, 15, 0);
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000);
const person = (name: string, avatarUrl?: string): InboxActor => ({
  id: name.toLowerCase().replace(/\s/g, '-'),
  name,
  avatarUrl,
  href: `/@${name.toLowerCase().replace(/\s/g, '')}`,
});

function notice(p: Partial<InboxNotice> & Pick<InboxNotice, 'id' | 'kind'>): InboxNotice {
  return { createdAt: NOW, read: false, ...p };
}

describe('groupInbox', () => {
  it('puts rows under Today, Yesterday, This week and Earlier', () => {
    const groups = groupInbox(
      [
        notice({ id: 'a', kind: 'reply', actor: person('A'), createdAt: hoursAgo(1) }),
        notice({ id: 'b', kind: 'reply', actor: person('B'), createdAt: hoursAgo(24) }),
        notice({ id: 'c', kind: 'reply', actor: person('C'), createdAt: hoursAgo(24 * 4) }),
        notice({ id: 'd', kind: 'reply', actor: person('D'), createdAt: hoursAgo(24 * 30) }),
      ],
      { now: NOW }
    );
    expect(groups.map((g) => g.label)).toEqual(['Today', 'Yesterday', 'This week', 'Earlier']);
  });

  it('keeps one row per notice: the server bundles, not the client', () => {
    const [today] = groupInbox(
      [
        notice({ id: 'f1', kind: 'follow', actor: person('A') }),
        notice({ id: 'f2', kind: 'follow', actor: person('B') }),
      ],
      { now: NOW }
    );
    expect(today.entries).toHaveLength(2);
  });

  it('reads a server bundle: its actors, newest first, and its count', () => {
    const actors = [person('Leo Thomas'), person('Dean'), person('Hank')];
    const [today] = groupInbox(
      [
        notice({
          id: 's1',
          kind: 'follow',
          actor: actors[0],
          bundleKey: 'follows:2026-12-16',
          bundleCount: 9,
          actors,
          actorCount: 9,
          read: false,
        }),
      ],
      { now: NOW }
    );
    expect(today.entries).toHaveLength(1);
    expect(today.entries[0].actorCount).toBe(9);
    expect(today.entries[0].read).toBe(false);
    expect(today.entries[0].actors.map((a) => a.name)).toEqual(['Leo Thomas', 'Dean', 'Hank']);
  });

  it('falls back to the lone actor on a row with no actors list', () => {
    const [today] = groupInbox([notice({ id: 'r', kind: 'reply', actor: person('Sandi') })], {
      now: NOW,
    });
    expect(today.entries[0].actors.map((a) => a.name)).toEqual(['Sandi']);
    expect(today.entries[0].actorCount).toBe(1);
  });
});

describe('sortInboxTasks', () => {
  it('puts what closes first first, and tasks without a deadline after, newest first', () => {
    const sorted = sortInboxTasks([
      notice({ id: 'invite', kind: 'task', createdAt: hoursAgo(26) }),
      notice({ id: 'onboard', kind: 'task', createdAt: hoursAgo(1) }),
      notice({
        id: 'bundesliga',
        kind: 'picks',
        deadline: new Date(NOW.getTime() + 20 * 3_600_000),
      }),
      notice({ id: 'pl', kind: 'picks', deadline: new Date(NOW.getTime() + 3 * 3_600_000) }),
    ]);
    expect(sorted.map((e) => e.lead.id)).toEqual(['pl', 'bundesliga', 'onboard', 'invite']);
  });
});

describe('inboxSentence', () => {
  it('reads the title when it names the actor and the body is an instruction', () => {
    expect(
      inboxSentence(
        'Kofi Milla',
        'Kofi Milla invited you to join The Half-Space',
        'Review the squad invitation in Studio.'
      )
    ).toEqual({
      predicate: 'invited you to join The Half-Space',
      detail: 'Review the squad invitation in Studio.',
      activity: false,
    });
  });

  it('does not name the actor twice when the body opens with the name', () => {
    expect(inboxSentence('Zach', undefined, 'Zach invited you to review a squad')).toEqual({
      predicate: 'invited you to review a squad',
      activity: false,
    });
  });

  it('keeps an activity body as the predicate', () => {
    expect(inboxSentence('Zach', 'Zach liked your thought', 'liked your thought')).toEqual({
      predicate: 'liked your thought',
      activity: true,
    });
  });
});

describe('inboxCopy', () => {
  it('reads "Name published" with the piece title under it', () => {
    const copy = inboxCopy(
      inboxEntryOf(
        notice({
          id: 'p',
          kind: 'published',
          actor: person('Zach Lowy'),
          title: 'Zach Lowy published "John Aldridge"',
          body: 'John Aldridge',
        })
      ),
      NOW
    );
    expect(copy).toMatchObject({ who: 'Zach Lowy', rest: 'published', subject: 'John Aldridge' });
    expect(copy.whoHref).toBe('/@zachlowy');
  });

  it('does not invent a subject for an untitled piece', () => {
    const copy = inboxCopy(
      inboxEntryOf(
        notice({ id: 'p', kind: 'published', actor: person('Z'), body: 'published a new article' })
      ),
      NOW
    );
    expect(copy.subject).toBeUndefined();
  });

  const bundle = (kind: 'follow' | 'like', names: string[], extra: Partial<InboxNotice> = {}) =>
    inboxEntryOf(
      notice({
        id: 'b',
        kind,
        actor: person(names[0]),
        actors: names.slice(0, 5).map((name) => person(name)),
        actorCount: names.length,
        bundleCount: names.length,
        ...extra,
      })
    );

  it('names one follower, two followers, then "and N others" with faces', () => {
    expect(inboxCopy(bundle('follow', ['Leo Thomas']), NOW)).toMatchObject({
      who: 'Leo Thomas',
      rest: 'followed you',
    });
    expect(inboxCopy(bundle('follow', ['Leo Thomas', 'Dean']), NOW)).toMatchObject({
      who: 'Leo Thomas and Dean',
      rest: 'followed you',
      faces: [],
    });
    const five = inboxCopy(
      bundle('follow', ['Leo Thomas', 'Dean', 'Gabriel', 'Hank', 'Zeke']),
      NOW
    );
    expect(five).toMatchObject({ who: 'Leo Thomas', rest: 'and 4 others followed you' });
    expect(five.faces.map((f) => f.name)).toEqual(['Dean', 'Gabriel', 'Hank', 'Zeke']);
  });

  it('counts people on a liked Thought and shows the Thought', () => {
    const names = Array.from({ length: 12 }, (_, i) => `P${i}`);
    const copy = inboxCopy(
      bundle('like', names, { targetId: 't', subject: 'Havertz wins more aerial duels' }),
      NOW
    );
    expect(copy).toMatchObject({
      who: '12 people',
      rest: 'liked your Thought',
      subject: 'Havertz wins more aerial duels',
    });
    expect(copy.faces).toHaveLength(4);
  });

  it("reads a creator's pieces bundle with the newest title under it", () => {
    const copy = inboxCopy(
      inboxEntryOf(
        notice({
          id: 'pc',
          kind: 'published',
          actor: person('Zach Lowy'),
          title: 'Zach Lowy published 3 pieces',
          body: 'John Aldridge',
          bundleKey: 'pieces:z:2026-12-16',
          bundleCount: 3,
          actorCount: 1,
        })
      ),
      NOW
    );
    expect(copy).toMatchObject({
      who: 'Zach Lowy',
      rest: 'published 3 pieces',
      subject: 'John Aldridge',
    });
  });

  it('uses the server count when the bundle holds more people than it sends', () => {
    const entry = groupInbox(
      [
        notice({
          id: 's',
          kind: 'like',
          bundleKey: 'likes:thought:t',
          actor: person('A'),
          actors: [person('A'), person('B'), person('C')],
          actorCount: 40,
        }),
      ],
      { now: NOW }
    )[0].entries[0];
    expect(inboxCopy(entry, NOW).who).toBe('40 people');
  });

  it('says when picks close from the deadline, with the round under it and no time', () => {
    const copy = inboxCopy(
      inboxEntryOf(
        notice({
          id: 'pk',
          kind: 'picks',
          title: 'Line Breakers League',
          body: 'Premier League Round 16 picks close in 1 hour.',
          deadline: new Date(NOW.getTime() + 3 * 3_600_000),
        })
      ),
      NOW
    );
    expect(copy).toMatchObject({
      who: 'Line Breakers League',
      rest: 'picks close in 3 hours',
      subject: 'Premier League Round 16',
      showTime: false,
    });
  });

  it('falls back to the body for picks with no deadline', () => {
    const copy = inboxCopy(
      inboxEntryOf(
        notice({
          id: 'pk',
          kind: 'picks',
          title: 'L',
          body: 'Bundesliga Round 15 picks close tomorrow.',
        })
      ),
      NOW
    );
    expect(copy.rest).toBe('picks close tomorrow');
  });

  it('never prefixes the actor onto a body that is not a predicate', () => {
    const copy = inboxCopy(
      inboxEntryOf(
        notice({
          id: 'inv',
          kind: 'task',
          actor: person('Kofi Milla'),
          title: 'Kofi Milla invited you to join The Half-Space',
          body: 'Review the squad invitation in Studio.',
        })
      ),
      NOW
    );
    expect(copy).toMatchObject({
      who: 'Kofi Milla',
      rest: 'invited you to join The Half-Space',
      subject: 'Review the squad invitation in Studio.',
    });
  });

  it("reads a BTL notice's title as the line and its body under it", () => {
    const copy = inboxCopy(
      inboxEntryOf(
        notice({ id: 'ft', kind: 'task', title: 'Finish your profile', body: 'Add a photo.' })
      ),
      NOW
    );
    expect(copy).toMatchObject({ who: 'Finish your profile', rest: '', subject: 'Add a photo.' });
  });

  it('puts a task deadline in the line instead of the time', () => {
    const copy = inboxCopy(
      inboxEntryOf(
        notice({
          id: 't',
          kind: 'task',
          actor: person('Zach'),
          title: 'Zach assigned you a task',
          body: 'Write the Arsenal preview',
          deadline: new Date(NOW.getTime() + 26 * 3_600_000),
        })
      ),
      NOW
    );
    expect(copy.rest).toBe('assigned you a task, due tomorrow');
    expect(copy.showTime).toBe(false);
  });
});

describe('formatInboxDeadline', () => {
  it('reads minutes, hours, tomorrow, then a weekday', () => {
    const at = (h: number) => new Date(NOW.getTime() + h * 3_600_000);
    expect(formatInboxDeadline(at(0.5), NOW)).toBe('in 30 minutes');
    expect(formatInboxDeadline(at(3), NOW)).toBe('in 3 hours');
    expect(formatInboxDeadline(at(20), NOW)).toBe('tomorrow');
    expect(formatInboxDeadline(at(24 * 3), NOW)).toBe('on Saturday');
    expect(formatInboxDeadline(at(-1), NOW)).toBe('now');
  });
});

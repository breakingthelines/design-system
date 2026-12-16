import { expect } from 'storybook/test';

import preview from '#.storybook/preview';
import { groupInbox, sortInboxTasks, type InboxActor, type InboxNotice } from './inbox-model';
import { InboxEmpty, InboxGroups, InboxList, InboxRow } from './inbox-row';
import { InboxPanel } from './inbox-panel';

const meta = preview.meta({
  title: 'UI/Inbox',
  component: InboxRow,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
});

const CDN = 'https://cdn.breakingthelines.app/media/visual_image/';
const NOW = new Date();
const ago = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000);
const ahead = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000);

const face = (name: string, avatar = ''): InboxActor => ({
  id: name,
  name,
  avatarUrl: avatar ? CDN + avatar : undefined,
  href: `/@${name.toLowerCase().replace(/\s/g, '')}`,
});

const people = {
  zach: face(
    'Zach Lowy',
    '686568a3-c02c-40a2-981d-a3abd1aa8308/20260624T184027Z-images-6-avatar.png'
  ),
  kofi: face('Kofi Milla', '89e1f1ff-97de-4e1a-98c5-30c270a346ac/20261117T182134Z-kofi-avatar.png'),
  dean: face(
    'Dean',
    '907ba8e2-7739-46e9-bf64-412bc118c632/20261208T110944Z-dean-rabbani-avatar.png'
  ),
  hank: face(
    'Hank259',
    'f9bbbcec-4654-45e4-a416-903327443511/20260824T000608Z-img_9709-avatar.png'
  ),
  zeke: face('Zeke', 'cdfeafe6-b56f-4d56-80ee-1c191232eba6/20260824T000341Z-img_7129-avatar.png'),
  leo: face('Leo Thomas'),
  sandi: face('Sandi Basu'),
  gabriel: face('Gabriel Foligno'),
  jack: face(
    'Jack Patmore',
    '766e4ea8-58c6-4138-a7cd-a49deff70b77/20261128T131604Z-pfp-avatar.png'
  ),
};

const n = (p: Partial<InboxNotice> & Pick<InboxNotice, 'id' | 'kind'>): InboxNotice => ({
  createdAt: NOW,
  read: false,
  ...p,
});

const thought =
  'Havertz wins more aerial duels than any Arsenal forward and still loses the ball in the same three spots.';

const likers = [people.kofi, people.dean, people.hank, people.zeke, people.leo];
const followers = [people.leo, people.dean, people.gabriel, people.hank, people.zeke];

// Bundles arrive from notification-service as one notice each.
const activity: InboxNotice[] = [
  n({
    id: 'likes',
    kind: 'like',
    actor: likers[0],
    actors: likers,
    actorCount: 12,
    bundleCount: 12,
    bundleKey: 'likes:thought:thought-1',
    targetId: 'thought-1',
    subject: thought,
    createdAt: ago(2),
  }),
  n({
    id: 'reply',
    kind: 'reply',
    actor: people.sandi,
    subject: 'Agree on the duels, but look where he wins them. Almost all in the left half-space.',
    createdAt: ago(6),
  }),
  n({
    id: 'pub',
    kind: 'published',
    actor: people.zach,
    body: "John Aldridge: From Apprentice Toolmaker to One of English Football's Greatest Goalscorers",
    coverUrl: CDN + 'e1f3fb9a-f9e3-4f16-8aaf-349967d6b5b9/20261212T012615Z-ja.png',
    createdAt: ago(8),
  }),
  n({
    id: 'follows',
    kind: 'follow',
    actor: followers[0],
    actors: followers,
    actorCount: 5,
    bundleCount: 5,
    bundleKey: 'follows:yesterday',
    createdAt: ago(27),
  }),
  n({ id: 'follow-one', kind: 'follow', actor: people.kofi, createdAt: ago(9) }),
  n({
    id: 'result',
    kind: 'result',
    title: 'Line Breakers League',
    body: 'Round 15 scored. 14 points, up 4 places to 3rd.',
    crestSources: ['https://media.api-sports.io/football/leagues/39.png'],
    createdAt: ago(30),
  }),
  n({
    id: 'mention',
    kind: 'mention',
    actor: people.jack,
    subject: '@sebplatini called this in August.',
    createdAt: ago(70),
    read: true,
  }),
  n({ id: 'old-follow', kind: 'follow', actor: people.kofi, createdAt: ago(24 * 9), read: true }),
];

const tasks: InboxNotice[] = [
  n({
    id: 'invite',
    kind: 'task',
    actor: people.kofi,
    title: 'Kofi Milla invited you to join The Half-Space',
    body: 'Review the squad invitation in Studio.',
    createdAt: ago(26),
  }),
  n({
    id: 'bundesliga',
    kind: 'picks',
    title: 'BTL Bundesliga Predictions',
    body: 'Bundesliga Round 15 picks close in 1 day.',
    deadline: ahead(30),
    createdAt: ago(5),
  }),
  n({
    id: 'pl',
    kind: 'picks',
    title: 'Line Breakers League',
    body: 'Premier League Round 16 picks close in 3 hours.',
    deadline: ahead(3),
    crestSources: ['https://media.api-sports.io/football/leagues/39.png'],
    createdAt: ago(2),
  }),
];

const following = new Set<string>();

function Activity() {
  return (
    <InboxGroups
      groups={groupInbox(activity)}
      renderEntry={(entry) => (
        <InboxRow
          key={entry.key}
          entry={entry}
          href="#"
          onOpen={(event) => event.preventDefault()}
          followBack={
            entry.kind === 'follow' && entry.actorCount === 1 && !following.has(entry.actors[0].id)
              ? { onClick: () => undefined }
              : undefined
          }
        />
      )}
    />
  );
}

function Tasks() {
  return (
    <InboxList
      entries={sortInboxTasks(tasks)}
      renderEntry={(entry) => (
        <InboxRow
          key={entry.key}
          entry={entry}
          href="#"
          onOpen={(event) => event.preventDefault()}
        />
      )}
    />
  );
}

const footer = (
  <a
    href="#"
    className="block py-3 text-center text-xs tracking-[-0.36px] text-red-100 hover:opacity-80"
  >
    View Inbox
  </a>
);

/** The header dropdown: fixed height, so switching tabs never resizes it. */
export const Dropdown = meta.story({
  render: () => (
    <div className="bg-grey-200 h-[640px] w-[385px] rounded-[4px] border border-white/5 px-4">
      <InboxPanel
        activity={<Activity />}
        tasks={<Tasks />}
        tasksUnread
        onMarkAllRead={() => undefined}
        footer={footer}
      />
    </div>
  ),
});

/** The phone sheet: the same panel full screen, with a back caret. */
export const PhoneSheet = meta.story({
  parameters: { layout: 'fullscreen', viewport: { defaultViewport: 'mobile1' } },
  render: () => (
    <div className="bg-grey-200 h-[780px] w-[390px] px-4">
      <InboxPanel
        activity={<Activity />}
        tasks={<Tasks />}
        tasksUnread
        onMarkAllRead={() => undefined}
        onBack={() => undefined}
        footer={footer}
      />
    </div>
  ),
});

export const TasksFirst = meta.story({
  render: () => (
    <div className="bg-grey-200 h-[480px] w-[385px] rounded-[4px] border border-white/5 px-4">
      <InboxPanel activity={<Activity />} tasks={<Tasks />} defaultTab="tasks" footer={footer} />
    </div>
  ),
});

export const Empty = meta.story({
  render: () => (
    <div className="bg-grey-200 h-[320px] w-[385px] rounded-[4px] border border-white/5 px-4">
      <InboxPanel
        activity={<InboxEmpty>No activity</InboxEmpty>}
        tasks={<InboxEmpty>No tasks</InboxEmpty>}
      />
    </div>
  ),
});

/** A single row, as Studio draws it with its own row menu. */
export const WithActions = meta.story({
  render: () => (
    <ul className="bg-grey-200 w-[640px] px-4">
      <InboxRow
        entry={groupInbox([tasks[0]])[0].entries[0]}
        href="#"
        meta="Snoozed"
        actions={
          <button type="button" className="text-grey-500 text-xs hover:text-white">
            More
          </button>
        }
      />
    </ul>
  ),
});

const LONG_WORD = 'Supercalifragilisticexpialidocious'.repeat(4);
const longHandle = face(`averylonghandle${'x'.repeat(60)}`);
const longNotices: InboxNotice[] = [
  n({
    id: 'long-title',
    kind: 'published',
    actor: longHandle,
    body: LONG_WORD,
    coverUrl: `${CDN}686568a3-c02c-40a2-981d-a3abd1aa8308/20260624T184027Z-images-6-avatar.png`,
    createdAt: ago(1),
  }),
  n({ id: 'long-follow', kind: 'follow', actor: longHandle, createdAt: ago(2) }),
  n({
    id: 'long-mention',
    kind: 'mention',
    actor: longHandle,
    subject: LONG_WORD,
    createdAt: ago(3),
  }),
];

function LongActivity() {
  return (
    <InboxGroups
      groups={groupInbox(longNotices)}
      renderEntry={(entry) => (
        <InboxRow
          key={entry.key}
          entry={entry}
          href="#"
          onOpen={(event) => event.preventDefault()}
          followBack={entry.kind === 'follow' ? { onClick: () => undefined } : undefined}
        />
      )}
    />
  );
}

/** Nothing in the panel may scroll sideways, whatever a title or handle is. */
async function expectNoSideScroll(canvasElement: HTMLElement) {
  const nodes = [
    canvasElement.querySelector('[data-slot="inbox-panel"]'),
    ...canvasElement.querySelectorAll('[data-slot="tabs-content"]'),
  ];
  expect(nodes.length).toBeGreaterThan(1);
  for (const node of nodes) {
    expect((node as HTMLElement).scrollWidth).toBe((node as HTMLElement).clientWidth);
  }
}

/** A title and a handle with no break points, in the 385px dropdown. */
export const LongContentDropdown = meta.story({
  render: () => (
    <div className="bg-grey-200 h-[640px] w-[385px] rounded-[4px] border border-white/5 px-4">
      <InboxPanel activity={<LongActivity />} tasks={<Tasks />} footer={footer} />
    </div>
  ),
  play: ({ canvasElement }) => expectNoSideScroll(canvasElement),
});

/** The same at 390px, full screen. */
export const LongContentPhone = meta.story({
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="bg-grey-200 h-[780px] w-[390px] px-4">
      <InboxPanel
        activity={<LongActivity />}
        tasks={<Tasks />}
        onBack={() => undefined}
        footer={footer}
      />
    </div>
  ),
  play: ({ canvasElement }) => expectNoSideScroll(canvasElement),
});

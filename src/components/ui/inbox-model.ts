/**
 * The Inbox model behind `InboxRow`: what one notice is, how notices bundle
 * into rows, how rows fall into time groups, and how a row reads.
 *
 * Apps map their own records (the platform and Studio read notification
 * service `InboxItem`s) into `InboxNotice`s; everything after that lives here
 * so the header dropdown, the phone sheet and the Studio Inbox read the same.
 *
 * Bundling happens in notification-service: a bundle (followers per day,
 * likes per piece or Thought, a creator's pieces per day) is one notice with
 * `bundleKey`, `bundleCount`, `actorCount` and up to five `actors`.
 */

/** What a row is about. Decides the badge and the sentence. */
export type InboxKind =
  | 'published'
  | 'follow'
  | 'like'
  | 'repost'
  | 'reply'
  | 'mention'
  | 'result'
  | 'picks'
  | 'task'
  | 'moderated'
  | 'other';

/** A person or squad behind a notice. A notice with no actor is from BTL. */
export interface InboxActor {
  id: string;
  name: string;
  avatarUrl?: string;
  /** A squad without a photo gets the group silhouette. Defaults to a person. */
  kind?: 'person' | 'squad';
  /** The actor's profile. The name in the row links here. */
  href?: string;
}

export interface InboxNotice {
  id: string;
  kind: InboxKind;
  createdAt: Date;
  read: boolean;
  /** Absent for BTL's own notices (results, picks, onboarding). */
  actor?: InboxActor;
  title?: string;
  body?: string;
  href?: string;
  /** The thing acted on (a Thought, a piece). */
  targetId?: string;
  /** The noun for the target in "liked your …": "Thought", "article", "squad". */
  targetLabel?: string;
  /** The line under the sentence: the piece title, the Thought, the reply. */
  subject?: string;
  /** A piece's cover, drawn 44px on the right. */
  coverUrl?: string;
  /** Addresses for a competition crest, tried in order (results and picks). */
  crestSources?: readonly string[];
  /** When a task closes. Tasks sort by it and picks say it in the line. */
  deadline?: Date;
  /** Set by the server on a bundle: `follows:{day}`, `likes:thought:{id}`, `pieces:{publisher}:{day}`. */
  bundleKey?: string;
  /** Events folded into a bundle (followers, likes or pieces). */
  bundleCount?: number;
  /** The people in a bundle, newest first (up to five). */
  actors?: InboxActor[];
  /** Distinct people in a bundle, which can be more than `actors` carries. */
  actorCount?: number;
}

/** One row: one notice, which may be a server bundle. */
export interface InboxEntry {
  key: string;
  kind: InboxKind;
  /** Newest first. */
  notices: InboxNotice[];
  lead: InboxNotice;
  /** Distinct actors, newest first. */
  actors: InboxActor[];
  /** Everyone in the bundle, at least `actors.length`. */
  actorCount: number;
  /** True only when every notice in the row is read. */
  read: boolean;
}

export type InboxGroupLabel = 'Today' | 'Yesterday' | 'This week' | 'Earlier';

export interface InboxGroup {
  label: InboxGroupLabel;
  entries: InboxEntry[];
}

const GROUP_ORDER: InboxGroupLabel[] = ['Today', 'Yesterday', 'This week', 'Earlier'];
const DAY_MS = 86_400_000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Today, Yesterday, This week (2 to 6 days back) or Earlier, in local time. */
export function inboxGroupOf(date: Date, now: Date = new Date()): InboxGroupLabel {
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return 'This week';
  return 'Earlier';
}

function toEntry(notice: InboxNotice): InboxEntry {
  const actors =
    notice.actors && notice.actors.length > 0 ? notice.actors : notice.actor ? [notice.actor] : [];
  return {
    key: notice.bundleKey ? `bundle:${notice.bundleKey}:${notice.id}` : `item:${notice.id}`,
    kind: notice.kind,
    notices: [notice],
    lead: notice,
    actors,
    actorCount: Math.max(notice.actorCount ?? 0, actors.length),
    read: notice.read,
  };
}

export interface GroupInboxOptions {
  now?: Date;
}

/**
 * Activity: newest first in time groups, one row per notice. notification-
 * service does the bundling, so a bundle arrives as one notice carrying
 * `actors`, `actorCount` and `bundleCount`.
 */
export function groupInbox(
  notices: readonly InboxNotice[],
  { now = new Date() }: GroupInboxOptions = {}
): InboxGroup[] {
  const sorted = [...notices].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const byGroup = new Map<InboxGroupLabel, InboxEntry[]>();
  for (const notice of sorted) {
    const label = inboxGroupOf(notice.createdAt, now);
    byGroup.set(label, [...(byGroup.get(label) ?? []), toEntry(notice)]);
  }
  return GROUP_ORDER.filter((label) => byGroup.has(label)).map((label) => ({
    label,
    entries: byGroup.get(label)!,
  }));
}

/**
 * Tasks: what closes first comes first. Tasks with no deadline follow, newest
 * first. Never bundled and never time grouped.
 */
export function sortInboxTasks(notices: readonly InboxNotice[]): InboxEntry[] {
  return [...notices]
    .sort((a, b) => {
      const da = a.deadline?.getTime() ?? Number.POSITIVE_INFINITY;
      const db = b.deadline?.getTime() ?? Number.POSITIVE_INFINITY;
      if (da !== db) return da - db;
      return b.createdAt.getTime() - a.createdAt.getTime();
    })
    .map(toEntry);
}

/** One notice per row, newest first, in time groups. */
export function inboxEntryOf(notice: InboxNotice): InboxEntry {
  return toEntry(notice);
}

export interface InboxSentence {
  /** What follows the actor's name. */
  predicate: string;
  /** A line under the sentence (the body), when the title was the sentence. */
  detail?: string;
  /** The predicate is the producer's activity body ("liked your article"). */
  activity: boolean;
}

/**
 * How a row reads after the actor's name.
 *
 * Activity producers write `body` as the rest of the sentence ("liked your
 * thought"), but many write the whole sentence in `title`, naming the actor,
 * and put an instruction, a task title or a comment in `body`: a squad
 * invitation is "Kofi Milla invited you to join X" with the body "Review the
 * squad invitation in Studio.". Name plus body then read "Kofi Milla Review
 * the squad invitation in Studio.". A captain-review body opens with the
 * actor's own name, which read "Zach Zach invited ...". Same rule as
 * platform#1359 and studio#583.
 */
export function inboxSentence(
  actorName: string,
  title: string | undefined,
  body: string | undefined
): InboxSentence {
  const name = actorName.trim();
  const t = title?.trim() ?? '';
  const b = body?.trim() ?? '';
  const prefix = `${name} `;
  if (name && t.startsWith(prefix)) {
    const rest = t.slice(prefix.length).trim();
    if (rest && rest !== b) return { predicate: rest, detail: b || undefined, activity: false };
  }
  if (name && b.startsWith(prefix)) {
    return { predicate: b.slice(prefix.length).trim(), activity: false };
  }
  return { predicate: b, activity: true };
}

/** How long until `deadline`, as the end of "picks close …". */
export function formatInboxDeadline(deadline: Date, now: Date = new Date()): string {
  const ms = deadline.getTime() - now.getTime();
  if (ms <= 0) return 'now';
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `in ${Math.max(1, minutes)} ${minutes === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.round(ms / 3_600_000);
  if (hours < 24 && startOfDay(deadline) === startOfDay(now)) {
    return `in ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  const days = Math.round((startOfDay(deadline) - startOfDay(now)) / DAY_MS);
  if (days === 1) return hours < 12 ? `in ${hours} hours` : 'tomorrow';
  if (days < 7) {
    return `on ${deadline.toLocaleDateString('en-GB', { weekday: 'long' })}`;
  }
  return `on ${deadline.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
}

/** "Just now", "5h ago", "3d ago", then "12 Dec". */
export function formatInboxTime(date: Date, now: Date = new Date()): string {
  const hours = Math.floor((now.getTime() - date.getTime()) / 3_600_000);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export interface InboxCopy {
  /** The bold part: a name, "12 people", a league. */
  who?: string;
  /** Where `who` links, when it is one actor with a profile. */
  whoHref?: string;
  /** The rest of the line, in grey. */
  rest: string;
  /** The line under it: a title, a Thought, a task. Clamped to two lines. */
  subject?: string;
  /** The subject is the thing itself (a piece title, a task), drawn brighter. */
  subjectStrong?: boolean;
  /** Faces under a bundle: the people the line does not name. */
  faces: InboxActor[];
  /** Picks and tasks with a deadline say it instead of "2h ago". */
  showTime: boolean;
}

function stripTrailingStop(text: string): string {
  return text.replace(/\.$/, '');
}

function others(count: number): string {
  return count === 1 ? '1 other' : `${count} others`;
}

/** The published title out of `Name published "Title"`, when the body does not carry it. */
function publishedTitle(notice: InboxNotice): string | undefined {
  if (notice.subject) return notice.subject;
  const fromTitle = notice.title?.match(/ published "(.+)"$/)?.[1];
  if (fromTitle) return fromTitle;
  const body = notice.body?.trim();
  if (body && !body.startsWith('published a new ')) return body;
  return undefined;
}

/** How a row reads. Pure: the same entry always reads the same at the same `now`. */
export function inboxCopy(entry: InboxEntry, now: Date = new Date()): InboxCopy {
  const { lead, actors, actorCount } = entry;
  const first = actors[0] ?? lead.actor;
  const name = first?.name.trim() || undefined;
  const single = { who: name, whoHref: first?.href };
  const noun = lead.targetLabel ?? (lead.kind === 'follow' ? undefined : 'Thought');
  const base = { faces: [] as InboxActor[], showTime: true };

  switch (entry.kind) {
    case 'published':
      return {
        ...base,
        ...single,
        rest: (lead.bundleCount ?? 1) > 1 ? `published ${lead.bundleCount} pieces` : 'published',
        subject: publishedTitle(lead),
        subjectStrong: true,
      };
    case 'follow': {
      const target = lead.targetLabel ? `followed your ${lead.targetLabel}` : 'followed you';
      if (actorCount <= 1) return { ...base, ...single, rest: target };
      if (actorCount === 2 && actors[1]) {
        return { ...base, who: `${name} and ${actors[1].name}`, rest: target };
      }
      return {
        ...base,
        ...single,
        rest: `and ${others(actorCount - 1)} ${target}`,
        faces: actors.slice(1, 5),
      };
    }
    case 'like':
    case 'repost': {
      const verb = entry.kind === 'like' ? 'liked' : 'reposted';
      const rest = `${verb} your ${noun}`;
      const subject = lead.subject;
      if (actorCount <= 1) return { ...base, ...single, rest, subject };
      if (actorCount === 2 && actors[1]) {
        return { ...base, who: `${name} and ${actors[1].name}`, rest, subject };
      }
      return { ...base, who: `${actorCount} people`, rest, subject, faces: actors.slice(1, 5) };
    }
    case 'reply':
      return { ...base, ...single, rest: `replied to your ${noun}`, subject: lead.subject };
    case 'mention':
      return { ...base, ...single, rest: 'mentioned you', subject: lead.subject };
    case 'picks': {
      const body = lead.body?.trim() ?? '';
      const closes = lead.deadline
        ? `picks close ${formatInboxDeadline(lead.deadline, now)}`
        : (body.match(/picks (?:close|lock) .+?(?=\.?$)/i)?.[0]?.toLowerCase() ??
          'picks close soon');
      const subject = stripTrailingStop(body.replace(/\s*picks (?:close|lock) .*$/i, '').trim());
      return {
        ...base,
        who: lead.title?.trim() || 'Predictions',
        rest: closes,
        subject: subject || undefined,
        subjectStrong: true,
        showTime: false,
      };
    }
    case 'result': {
      const body = lead.body?.trim() ?? '';
      const [line, ...more] = body.split('. ');
      return {
        ...base,
        who: lead.title?.trim() || undefined,
        rest: stripTrailingStop(line ?? ''),
        subject: stripTrailingStop(more.join('. ')) || undefined,
      };
    }
    default: {
      const title = lead.title?.trim() ?? '';
      const body = lead.body?.trim() ?? '';
      const due =
        entry.kind === 'task' && lead.deadline
          ? { showTime: false, deadline: formatInboxDeadline(lead.deadline, now) }
          : null;
      const withDue = (rest: string) => (due ? `${rest}, due ${due.deadline}` : rest);
      if (name) {
        const sentence = inboxSentence(name, title, body);
        return {
          ...base,
          ...single,
          rest: withDue(sentence.predicate || title),
          subject: sentence.detail ?? lead.subject,
          showTime: !due,
        };
      }
      // BTL's own notices: the title is the line, the body sits under it.
      if (title) {
        return {
          ...base,
          who: title,
          rest: due ? `due ${due.deadline}` : '',
          subject: body && body !== title ? body : lead.subject,
          showTime: !due,
        };
      }
      return { ...base, rest: withDue(body), subject: lead.subject, showTime: !due };
    }
  }
}

/** The whole row as one sentence, for the row link's accessible name. */
export function inboxCopyLabel(copy: InboxCopy): string {
  const line = [copy.who, copy.rest].filter(Boolean).join(' ');
  return copy.subject ? `${line}. ${copy.subject}` : line;
}

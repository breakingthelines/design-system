'use client';

import * as React from 'react';
import {
  Article,
  At,
  ChatCircle,
  CheckCircle,
  Clock,
  EyeSlash,
  Heart,
  Repeat,
  Trophy,
  User,
  UserPlus,
  UsersThree,
} from '@phosphor-icons/react';

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
  ChainedAvatarImage,
} from '#/components/ui/avatar';
import { useLinkComponent } from '#/components/ui/link-context';
import { cn } from '#/lib/utils';
import {
  formatInboxTime,
  inboxCopy,
  inboxCopyLabel,
  type InboxActor,
  type InboxEntry,
  type InboxGroup,
  type InboxKind,
} from '#/components/ui/inbox-model';

/**
 * The surface the Inbox sits on. The avatar badge's ring and the face stack's
 * ring use it so they read as cut-outs. Hosts on another surface set
 * `--inbox-surface` on any ancestor.
 */
const SURFACE = 'var(--inbox-surface,var(--color-grey-200))';

const BADGE: Record<InboxKind, { icon: React.ReactNode; accent?: boolean }> = {
  published: { icon: <Article weight="fill" /> },
  follow: { icon: <UserPlus weight="bold" /> },
  like: { icon: <Heart weight="fill" /> },
  repost: { icon: <Repeat weight="bold" /> },
  reply: { icon: <ChatCircle weight="fill" /> },
  mention: { icon: <At weight="bold" /> },
  result: { icon: <Trophy weight="fill" /> },
  // The only red badge: a deadline that is about to pass.
  picks: { icon: <Clock weight="bold" />, accent: true },
  task: { icon: <CheckCircle weight="bold" /> },
  moderated: { icon: <EyeSlash weight="bold" /> },
  other: { icon: <Article weight="fill" /> },
};

/** A person or squad with no photo gets a plain silhouette, so the BTL mark only ever means BTL. */
function Silhouette({ actor, className }: { actor?: InboxActor; className?: string }) {
  return actor?.kind === 'squad' ? (
    <UsersThree aria-hidden="true" className={className} />
  ) : (
    <User aria-hidden="true" className={className} />
  );
}

export interface InboxAvatarProps {
  entry: InboxEntry;
  className?: string;
}

/** The row's avatar: the lead actor, a competition crest or the BTL mark, with the type badge. */
function InboxAvatar({ entry, className }: InboxAvatarProps) {
  const { lead } = entry;
  const actor = entry.actors[0] ?? lead.actor;
  const badge = BADGE[entry.kind];
  const crest = lead.crestSources && lead.crestSources.length > 0 ? lead.crestSources : null;
  return (
    <Avatar
      size="lg"
      data-slot="inbox-avatar"
      data-avatar={actor ? 'actor' : crest ? 'crest' : 'btl'}
      className={cn('size-9 ring-0', className)}
    >
      {actor ? (
        <>
          {actor.avatarUrl ? <AvatarImage src={actor.avatarUrl} alt="" /> : null}
          <AvatarFallback className="bg-grey-300 text-grey-500">
            <Silhouette actor={actor} className="size-4" />
          </AvatarFallback>
        </>
      ) : crest ? (
        <>
          <ChainedAvatarImage
            sources={crest}
            alt=""
            className="bg-white/[0.04] rounded-full object-contain p-[6px]"
          />
          <AvatarFallback branded />
        </>
      ) : (
        <AvatarFallback branded />
      )}
      <AvatarBadge
        data-slot="inbox-badge"
        data-accent={badge.accent ? '' : undefined}
        className={cn(
          'size-4! ring-2 [&>svg]:block! [&>svg]:size-2.5!',
          badge.accent ? 'bg-red-100 text-white' : 'bg-grey-300 text-white'
        )}
        style={{ '--tw-ring-color': SURFACE } as React.CSSProperties}
      >
        {badge.icon}
      </AvatarBadge>
    </Avatar>
  );
}

/** The faces under a bundle ("and 4 others"), each a photo or a silhouette. */
function InboxFaces({ actors }: { actors: InboxActor[] }) {
  if (actors.length === 0) return null;
  return (
    <AvatarGroup data-slot="inbox-faces" className="mt-1 -space-x-1.5">
      {actors.map((actor) => (
        <Avatar
          key={actor.id || actor.name}
          size="sm"
          className="size-5 ring-2"
          style={{ '--tw-ring-color': SURFACE } as React.CSSProperties}
        >
          {actor.avatarUrl ? <AvatarImage src={actor.avatarUrl} alt="" /> : null}
          <AvatarFallback className="bg-grey-300 text-grey-500">
            <Silhouette actor={actor} className="size-2.5" />
          </AvatarFallback>
        </Avatar>
      ))}
    </AvatarGroup>
  );
}

export interface InboxFollowBackProps {
  onClick: () => void;
  pending?: boolean;
}

export interface InboxRowProps extends Omit<React.ComponentProps<'li'>, 'children'> {
  entry: InboxEntry;
  /** Where the row goes. Without it the row is plain text. */
  href?: string;
  /**
   * Called when the row link is followed, before navigation. Call
   * `preventDefault()` to navigate yourself (a client router), and mark the
   * row read here.
   */
  onOpen?: (event: React.MouseEvent<HTMLAnchorElement>, entry: InboxEntry) => void;
  /** Overrides the time line ("2h ago"). Picks never show one. */
  time?: string;
  /** "Now" for the sentence and the time. Tests and stories pin it. */
  now?: Date;
  /** A "Follow back" button on a follower row. Leave it out once you follow them. */
  followBack?: InboxFollowBackProps;
  /** Extra controls on the right, above the row link (Studio's row menu). */
  actions?: React.ReactNode;
  /** A quiet line under the time (Studio's "Snoozed", "Archived"). */
  meta?: React.ReactNode;
}

/**
 * One Inbox row, single or bundled. The action line reads "**Name** published"
 * with the subject under it (two lines at most), the type badge sits on the
 * avatar, and a piece's cover sits on the right. Unread is the blue dot and a
 * brighter name; read rows dim.
 *
 * The whole row is one link (an anchor stretched over it), so the avatar and
 * text are inert beneath it. The actor's name is its own link to their
 * profile, and `followBack` and `actions` are their own controls, all layered
 * above the row link so no interactive element nests inside another.
 */
function InboxRow({
  entry,
  href,
  onOpen,
  time,
  now,
  followBack,
  actions,
  meta,
  className,
  ...props
}: InboxRowProps) {
  const Link = useLinkComponent();
  const copy = inboxCopy(entry, now);
  const unread = !entry.read;
  const cover = entry.lead.coverUrl;
  const timeText = time ?? formatInboxTime(entry.lead.createdAt, now);

  return (
    <li
      data-slot="inbox-row"
      data-kind={entry.kind}
      data-unread={unread || undefined}
      className={cn('border-b border-white/5 last:border-b-0', className)}
      {...props}
    >
      <div className="group/inbox-row relative -mx-2 flex items-start gap-3 rounded-[4px] px-2 py-3 transition-colors hover:bg-white/[0.03]">
        {href ? (
          <Link
            href={href}
            onClick={(event: React.MouseEvent<HTMLAnchorElement>) => onOpen?.(event, entry)}
            aria-label={`${inboxCopyLabel(copy)}${unread ? ', unread' : ''}`}
            data-slot="inbox-row-link"
            className="absolute inset-0 rounded-[4px] no-underline outline-none focus-visible:ring-1 focus-visible:ring-white/40"
          />
        ) : null}
        <span
          aria-hidden="true"
          data-slot="inbox-unread-dot"
          className={cn(
            'mt-4 block size-1 shrink-0 rounded-full',
            unread ? 'bg-[#00a1eb]' : 'bg-transparent'
          )}
        />
        <InboxAvatar entry={entry} className="-ml-1" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p
            data-slot="inbox-line"
            className="text-sm leading-5 tracking-[-0.42px] [overflow-wrap:anywhere]"
          >
            {copy.who ? (
              copy.whoHref ? (
                <Link
                  href={copy.whoHref}
                  className={cn(
                    'relative z-10 font-medium no-underline transition-colors hover:text-red-100 focus-visible:ring-1 focus-visible:ring-white/60 focus-visible:outline-none motion-reduce:transition-none',
                    'group-hover/inbox-row:text-red-100',
                    unread ? 'text-white' : 'text-white/70'
                  )}
                >
                  {copy.who}
                </Link>
              ) : (
                <span
                  className={cn(
                    'font-medium transition-colors group-hover/inbox-row:text-red-100 motion-reduce:transition-none',
                    unread ? 'text-white' : 'text-white/70'
                  )}
                >
                  {copy.who}
                </span>
              )
            ) : null}
            {copy.who && copy.rest ? ' ' : null}
            {copy.rest ? <span className="text-grey-500">{copy.rest}</span> : null}
          </p>
          {copy.subject ? (
            <p
              data-slot="inbox-subject"
              className={cn(
                'line-clamp-2 text-sm leading-5 tracking-[-0.42px] [overflow-wrap:anywhere]',
                copy.subjectStrong &&
                  'transition-colors group-hover/inbox-row:text-red-100 motion-reduce:transition-none',
                copy.subjectStrong ? (unread ? 'text-white' : 'text-white/70') : 'text-white/60'
              )}
            >
              {copy.subject}
            </p>
          ) : null}
          <InboxFaces actors={copy.faces} />
          {copy.showTime && timeText ? (
            <span
              data-slot="inbox-time"
              className="text-grey-500 text-xs [overflow-wrap:anywhere] tracking-[-0.36px]"
            >
              {timeText}
            </span>
          ) : null}
          {meta ? (
            <span
              data-slot="inbox-meta"
              className="text-grey-500 text-xs [overflow-wrap:anywhere] tracking-[-0.36px]"
            >
              {meta}
            </span>
          ) : null}
        </div>
        {cover ? (
          <img
            data-slot="inbox-cover"
            src={cover}
            alt=""
            loading="lazy"
            className="mt-0.5 size-11 shrink-0 rounded-[4px] object-cover"
          />
        ) : null}
        {followBack ? (
          <button
            type="button"
            data-slot="inbox-follow-back"
            onClick={followBack.onClick}
            disabled={followBack.pending}
            aria-busy={followBack.pending || undefined}
            className="relative z-10 mt-0.5 h-7 shrink-0 cursor-pointer rounded-[4px] bg-red-100 px-2.5 text-xs font-medium tracking-[-0.36px] text-white transition-colors outline-none hover:bg-red-300 focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            Follow back
          </button>
        ) : null}
        {actions ? (
          <div data-slot="inbox-row-actions" className="relative z-10 shrink-0">
            {actions}
          </div>
        ) : null}
      </div>
    </li>
  );
}

export interface InboxGroupsProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  groups: InboxGroup[];
  renderEntry: (entry: InboxEntry) => React.ReactNode;
}

/** Today, Yesterday, This week, Earlier: a quiet heading over hairline-divided rows. */
function InboxGroups({ groups, renderEntry, className, ...props }: InboxGroupsProps) {
  return (
    <div data-slot="inbox-groups" className={cn('flex flex-col', className)} {...props}>
      {groups.map((group) => (
        <section key={group.label} aria-label={group.label} data-slot="inbox-group">
          <h3 className="text-grey-500 pt-4 pb-1 text-xs font-medium tracking-[-0.36px]">
            {group.label}
          </h3>
          <ul>{group.entries.map((entry) => renderEntry(entry))}</ul>
        </section>
      ))}
    </div>
  );
}

/** A flat list (Tasks): no group headings. */
function InboxList({
  entries,
  renderEntry,
  className,
  ...props
}: Omit<React.ComponentProps<'ul'>, 'children'> & {
  entries: InboxEntry[];
  renderEntry: (entry: InboxEntry) => React.ReactNode;
}) {
  return (
    <ul data-slot="inbox-list" className={cn('pt-2', className)} {...props}>
      {entries.map((entry) => renderEntry(entry))}
    </ul>
  );
}

/** The line a list shows when it has nothing in it. */
function InboxEmpty({ children, className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p
      data-slot="inbox-empty"
      className={cn('text-grey-500 py-8 text-center text-xs tracking-[-0.36px]', className)}
      {...props}
    >
      {children}
    </p>
  );
}

export { InboxAvatar, InboxEmpty, InboxFaces, InboxGroups, InboxList, InboxRow };

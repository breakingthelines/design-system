'use client';

import type * as React from 'react';
import { motion } from 'framer-motion';

import { cn } from '#/lib/utils';
import { motion as motionTokens } from '#/tokens/motion';
import { formatCount } from '#/lib/format';
import { entityMonogram } from '#/lib/entity-image';
import { useLinkComponent } from '#/components/ui/link-context';
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar';
import { VerifiedBadge } from '#/components/ui/verified-badge';

/* ─────────────────────────────────────────────────────────────────────────────
 * CreatorCard
 *
 * A presentational card for a creator (a BTL person) — powers the homepage
 * "Creators to Watch" rail and any creator list. Unlike SearchEntityCard
 * (football entities), this represents a user: a rounded-square avatar, name +
 * handle + verified tick, a short bio, and a Followers / Thoughts stat line.
 *
 * Presentational only: the whole card links to `item.href` via the host's
 * router (useLinkComponent), matching the other cards so SSR + client routing
 * both work. Counts use the shared `formatCount` (1.2k / 1M); a missing avatar
 * falls back to a branded monogram. The stat line is pinned to the card bottom
 * (`mt-auto`) so footers align across an equal-height grid.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface CreatorCardItem {
  id: string;
  /** Display name, e.g. "Zach Lowy". */
  name: string;
  /** Handle without the leading "@". */
  handle: string;
  /** Avatar URL; absent → branded monogram fallback. */
  avatarUrl?: string;
  /** Short bio; clamped to two lines. */
  bio?: string;
  verified?: boolean;
  /** Follower count; rendered via formatCount when present. */
  followerCount?: number;
  /** Thought count; shown as the second stat when present. */
  thoughtCount?: number;
  /** Destination, e.g. /@zachlowy. */
  href: string;
  /**
   * 1-based rank. Accepted for source compatibility but no longer drawn — see
   * the identity row. Callers may keep passing it for ordering.
   */
  rank?: number;
  /**
   * One muted line under the name in place of the bare handle, e.g.
   * "@btl · Squad · 587 followers". Absent → "@handle".
   */
  meta?: string;
}

export interface CreatorCardProps {
  item: CreatorCardItem;
  /**
   * Optional action at the right (a Follow / Following `Button size="sm"`). With
   * an action the card is a single compact row: avatar, name and meta, action.
   * The link covers the avatar and text only; the action sits outside it, so the
   * button is the control, not the card. With no action the card is unchanged.
   */
  action?: React.ReactNode;
  className?: string;
}

/* ─────────────────────────────────────────────────
 * Stat — bold count + muted label, e.g. "8.5k Followers".
 * ───────────────────────────────────────────────── */
function Stat({ value, label }: { value: number; label: string }) {
  return (
    <span data-slot="creator-stat" className="inline-flex items-baseline gap-1">
      <span className="font-semibold text-white">{formatCount(value)}</span>
      <span className="text-white/40">{label}</span>
    </span>
  );
}

function CreatorCard({ item, action, className }: CreatorCardProps) {
  const LinkComponent = useLinkComponent();
  const hasStats = item.followerCount != null || item.thoughtCount != null;

  if (action != null && action !== false) {
    return (
      <motion.article
        data-slot="creator-card"
        data-layout="row"
        transition={motionTokens.spring.gentle}
        className={cn(
          'group/creator-card relative flex min-h-[72px] items-center gap-3 overflow-hidden px-3 text-white',
          'rounded-[var(--radius-btl-sm,8px)] border border-[var(--color-grey-300)] bg-[var(--color-grey-200)]',
          'transition-colors hover:border-white/20',
          className
        )}
      >
        <LinkComponent
          href={item.href}
          data-slot="creator-link"
          className="flex min-w-0 flex-1 items-center gap-3 py-3"
        >
          <span data-slot="creator-avatar" className="relative shrink-0">
            <Avatar size="lg">
              <AvatarImage src={item.avatarUrl} />
              <AvatarFallback branded>{entityMonogram(item.name)}</AvatarFallback>
            </Avatar>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3
                data-slot="creator-name"
                className="truncate font-[family-name:var(--font-content)] text-sm font-semibold text-white"
              >
                {item.name}
              </h3>
              {item.verified ? <VerifiedBadge size="sm" className="size-3.5 shrink-0" /> : null}
            </div>
            <p data-slot="creator-handle" className="mt-0.5 truncate text-xs text-white/40">
              {item.meta ?? `@${item.handle}`}
            </p>
          </div>
        </LinkComponent>
        <div data-slot="creator-action" className="shrink-0">
          {action}
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      data-slot="creator-card"
      whileHover={{ y: -4 }}
      transition={motionTokens.spring.gentle}
      className={cn(
        'group/creator-card relative h-full overflow-hidden rounded-[8px] text-white',
        'border border-white/8 bg-white/[0.025] transition-colors',
        'hover:border-white/14 hover:bg-white/[0.04]',
        className
      )}
    >
      <LinkComponent
        href={item.href}
        data-slot="creator-link"
        className="flex h-full flex-col gap-4 p-5"
      >
        {/* ── identity row: avatar | name + handle ──
            The avatar is a rounded square, not a circle: these cards sit in a
            grid of square-cornered surfaces, and a circle was the only round
            element in it.
            No rank badge. The rail is "Creators to Watch", not a leaderboard —
            a number on the avatar implied an ordering that isn't meaningful and
            read as a notification count. `item.rank` is still accepted so
            callers don't break; it just isn't drawn. */}
        <div className="flex items-start gap-4">
          <span data-slot="creator-avatar" className="relative shrink-0">
            <Avatar size="lg" className="size-12 rounded-[8px]">
              <AvatarImage src={item.avatarUrl} className="rounded-[8px]" />
              <AvatarFallback branded className="rounded-[8px]">
                {entityMonogram(item.name)}
              </AvatarFallback>
            </Avatar>
          </span>

          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-center gap-1.5">
              <h3
                data-slot="creator-name"
                className="truncate font-[family-name:var(--font-content)] text-sm font-semibold leading-none tracking-[-0.42px] text-white transition-colors group-hover/creator-card:text-red-100"
              >
                {item.name}
              </h3>
              {item.verified ? <VerifiedBadge size="sm" className="size-3.5" /> : null}
            </div>
            <p data-slot="creator-handle" className="mt-1.5 truncate text-xs text-white/40">
              {item.meta ?? `@${item.handle}`}
            </p>
          </div>
        </div>

        {/* ── bio ── */}
        {item.bio ? (
          <p
            data-slot="creator-bio"
            className="line-clamp-2 text-xs leading-5 tracking-[-0.12px] text-white/45"
          >
            {item.bio}
          </p>
        ) : null}

        {/* ── stats (pinned to bottom for grid alignment) ── */}
        {hasStats ? (
          <div data-slot="creator-stats" className="mt-auto flex items-center gap-4 text-xs">
            {item.followerCount != null ? (
              <Stat value={item.followerCount} label="Followers" />
            ) : null}
            {item.thoughtCount != null ? <Stat value={item.thoughtCount} label="Thoughts" /> : null}
          </div>
        ) : null}
      </LinkComponent>
    </motion.article>
  );
}

export { CreatorCard };

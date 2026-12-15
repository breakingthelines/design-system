'use client';

import * as React from 'react';

import {
  ArrowsOutIcon,
  DotsThreeIcon,
  FlagIcon,
  PencilSimpleIcon,
  PushPinIcon,
  PushPinSlashIcon,
  TrashIcon,
} from '@phosphor-icons/react';

import { cn } from '#/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu';
import type { ThoughtItem } from '#/types/content';

/**
 * ThoughtOverflowMenu — the canonical `…` affordance pinned to the
 * top-right of every thought surface (the long-form {@link ThoughtCard}
 * timeline tile and the threaded {@link ThoughtComment} primitive). Lifted
 * into its own file in Wave 6.19 for the same reason
 * {@link FromGradePill} was lifted in 6.16: keep both call-sites
 * structurally identical so the menu inherits any future change once.
 *
 * Three intent affordances:
 *  - **Expand to article** — open the Studio compose route pre-seeded
 *    with the thought as a draft source (see Wave 6.11
 *    `compose.new-from-source`). The host owns the route resolution and
 *    URL construction; this component only fires the `onExpandToArticle`
 *    callback so the menu stays router-agnostic.
 *  - **Report** — flag the thought for moderation. Backend support is
 *    pending (no `ReportThought` RPC at time of writing), so hosts wire
 *    this to a "Reports coming soon" toast and document the gap.
 *  - **Delete** — author-only. The host gates rendering by passing
 *    `canDelete`; when false, the item is omitted entirely. The host owns
 *    the `DeleteThought` RPC call.
 *
 * The menu never *closes itself optimistically* on these actions — that
 * stays on the host so the parent feed can drive the optimistic UI (e.g.
 * fading out a deleted thought) consistently with the rest of the page.
 */
export interface ThoughtOverflowMenuProps {
  /**
   * The thought this menu is anchored to. The menu only reads `id` and
   * forwards the full object to `onExpandToArticle` so hosts can compose
   * the deep-link URL with the full set of fields (subject_refs, body,
   * etc).
   */
  thought: ThoughtItem;
  /**
   * When true, the destructive "Delete" affordance renders. Hosts compute
   * this from `viewerId === thought.publisherId` (or any equivalent
   * authorisation check) — the menu stays viewer-id-agnostic.
   */
  canDelete?: boolean;
  /** Fired when the user picks "Expand to article". */
  onExpandToArticle?: (thought: ThoughtItem) => void;
  /** Fired when the user picks "Report". */
  onReport?: (thought: ThoughtItem) => void;
  /** Fired when the user picks "Delete". */
  onDelete?: (thought: ThoughtItem) => void;
  /**
   * When true (the viewer is the author), "Edit" renders for as long as
   * `thought.editableUntil` is in the future. The window is checked each time
   * the menu opens, so the item is gone the moment it has passed without the
   * card re-rendering.
   */
  canEdit?: boolean;
  /** Fired when the author picks "Edit". */
  onEdit?: (thought: ThoughtItem) => void;
  /**
   * When true, the "Pin" / "Unpin" item renders. Hosts pass it for a ROOT
   * thought the viewer may pin (the piece's creator); never for a reply.
   */
  canPin?: boolean;
  /** True when this thought is the pinned one: the item reads "Unpin". */
  pinned?: boolean;
  /** Fired when the user picks "Pin". */
  onPin?: (thought: ThoughtItem) => void;
  /** Fired when the user picks "Unpin". */
  onUnpin?: (thought: ThoughtItem) => void;
  /**
   * Surface tone hint — light surfaces (ThoughtCard) use foreground tints;
   * dark surfaces (ThoughtComment on match panel) use white tints. Mirrors
   * the {@link FromGradePill} tone hint.
   */
  tone?: 'light' | 'dark';
  /** Optional className applied to the trigger button (for positioning). */
  className?: string;
}

/** True while the author's edit window is open. Read at render, which for the menu content is each open. */
function isEditable(thought: ThoughtItem): boolean {
  if (!thought.editableUntil) return false;
  const until = Date.parse(thought.editableUntil);
  return Number.isFinite(until) && Date.now() < until;
}

function ThoughtOverflowMenu({
  thought,
  canDelete = false,
  onExpandToArticle,
  onReport,
  onDelete,
  canEdit = false,
  onEdit,
  canPin = false,
  pinned = false,
  onPin,
  onUnpin,
  tone = 'light',
  className,
}: ThoughtOverflowMenuProps) {
  const pinAction = canPin ? (pinned ? onUnpin : onPin) : undefined;
  // Without any actionable handlers the menu is dead weight; skip render so
  // surfaces that don't wire actions (e.g. unauthenticated public reads)
  // don't show a confusing `…` that does nothing.
  if (
    !onExpandToArticle &&
    !onReport &&
    !(canDelete && onDelete) &&
    !pinAction &&
    !(canEdit && onEdit)
  ) {
    return null;
  }

  const triggerClasses =
    tone === 'dark'
      ? 'text-white/60 hover:text-white hover:bg-white/[0.06]'
      : 'text-foreground/50 hover:text-foreground hover:bg-foreground/[0.06]';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        // Stop propagation so clicking the menu trigger never accidentally
        // navigates the surrounding card (ThoughtCard supports an `onClick`
        // open-thread affordance; the menu must not trip it).
        onClick={(event: React.MouseEvent) => event.stopPropagation()}
        aria-label="More actions"
        data-slot="thought-overflow-menu-trigger"
        className={cn(
          'relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-red-100/40',
          // Touch: 44px hit area, 8px beyond the 28px circle on every side.
          'pointer-coarse:after:absolute pointer-coarse:after:-inset-2 pointer-coarse:after:content-[""]',
          triggerClasses,
          className
        )}
      >
        <DotsThreeIcon weight="bold" className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        side="bottom"
        sideOffset={4}
        // Keep the popup narrow — three text rows + icons read better at
        // the same width regardless of which surface invoked us.
        className="min-w-[180px]"
        onClick={(event: React.MouseEvent) => event.stopPropagation()}
      >
        {canEdit && onEdit && isEditable(thought) && (
          <DropdownMenuItem
            onClick={(event) => {
              event.stopPropagation();
              onEdit(thought);
            }}
          >
            <PencilSimpleIcon />
            <span>Edit</span>
          </DropdownMenuItem>
        )}
        {pinAction && (
          <DropdownMenuItem
            onClick={(event) => {
              event.stopPropagation();
              pinAction(thought);
            }}
          >
            {pinned ? <PushPinSlashIcon /> : <PushPinIcon />}
            <span>{pinned ? 'Unpin' : 'Pin'}</span>
          </DropdownMenuItem>
        )}
        {onExpandToArticle && (
          <DropdownMenuItem
            onClick={(event) => {
              event.stopPropagation();
              onExpandToArticle(thought);
            }}
          >
            <ArrowsOutIcon />
            <span>Expand to article</span>
          </DropdownMenuItem>
        )}
        {onReport && (
          <DropdownMenuItem
            onClick={(event) => {
              event.stopPropagation();
              onReport(thought);
            }}
          >
            <FlagIcon />
            <span>Report</span>
          </DropdownMenuItem>
        )}
        {canDelete && onDelete && (
          <>
            {(onExpandToArticle || onReport || pinAction) && <DropdownMenuSeparator />}
            <DropdownMenuItem
              variant="destructive"
              onClick={(event) => {
                event.stopPropagation();
                onDelete(thought);
              }}
            >
              <TrashIcon />
              <span>Delete</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { ThoughtOverflowMenu, isEditable as isThoughtEditable };

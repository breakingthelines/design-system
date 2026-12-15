'use client';

import * as React from 'react';

import { imageChain, useSourceChain } from '#/components/ui/entity-asset-image';
import { cn } from '#/lib/utils';
import { useLinkComponent } from '#/components/ui/link-context';

/* ─────────────────────────────────────────────────────────────────────────────
 * Match shell + house rail (Match Centre layout helpers)
 *
 * Layout primitives that frame the Match Centre body (Figma 2177-9474). They
 * own the column geometry only: every cell is `children`, so the page composes
 * the real modules into them.
 *
 *   - `MatchShell`        - one main column plus at most one rail. From `lg`
 *                           (1024px) the rail docks to the right at 227px; below
 *                           `lg` the rail is hidden and never stacks under the
 *                           content (the page uses `MatchInlineSlot` instead).
 *                           With no aside the main column takes the full width.
 *   - `MatchAdRail`       - vertical stack for the rail's slots. Its last child is
 *                           sticky so the rail never runs out while the main
 *                           column scrolls.
 *   - `MatchAdSlot`       - Gab's gradient frame. With `children` it holds a house
 *                           promo (no "AD" label); without, the old placeholder.
 *   - `MatchInlineSlot`   - a promo position inside the main column, shown only
 *                           below `lg` where the rail is hidden.
 *   - `MatchHousePromo`   - the render-only promo content for a slot.
 *   - `MatchRecapStrip`   - the slim full-time recap bar.
 *
 * Render-only. No fetching, no router awareness. Tailwind handles the
 * responsive switch so there is no JS breakpoint logic to drift.
 * ──────────────────────────────────────────────────────────────────────────── */

/** @deprecated Both presets render the same layout. */
export type MatchShellColumns = 'two' | 'three';

export interface MatchShellProps {
  /** Primary content column (modules stacked by the page). */
  children: React.ReactNode;
  /** Optional rail content (typically a `MatchAdRail`). Omit or pass null for no rail. */
  aside?: React.ReactNode;
  /** @deprecated Both values produce the same layout. */
  columns?: MatchShellColumns;
  className?: string;
}

export function MatchShell({ children, aside, columns = 'three', className }: MatchShellProps) {
  const hasAside = aside !== null && aside !== undefined && aside !== false && aside !== '';
  return (
    <div
      data-slot="match-shell"
      data-columns={columns}
      data-has-aside={hasAside ? 'true' : 'false'}
      className={cn('flex w-full flex-col gap-4', hasAside && 'lg:flex-row', className)}
    >
      <div data-slot="match-shell-main" className="flex min-w-0 flex-1 flex-col gap-4">
        {children}
      </div>
      {hasAside ? (
        <aside
          data-slot="match-shell-aside"
          aria-label="From Breaking the Lines"
          className="hidden flex-col gap-4 lg:flex lg:w-[227px] lg:shrink-0 lg:self-stretch"
        >
          {aside}
        </aside>
      ) : null}
    </div>
  );
}

export interface MatchAdRailProps {
  children: React.ReactNode;
  className?: string;
}

export function MatchAdRail({ children, className }: MatchAdRailProps) {
  return (
    <div
      data-slot="match-ad-rail"
      className={cn(
        'flex flex-1 flex-col gap-4',
        // The last slot follows the page so the rail is never blank.
        'lg:[&>*:last-child]:sticky lg:[&>*:last-child]:top-6',
        className
      )}
    >
      {children}
    </div>
  );
}

export interface MatchAdSlotProps {
  /** Slot height in px for the rail variant (Gab: 400, 339, 355). Default: 339. */
  height?: number;
  /** Label shown in the childless placeholder. Default: "AD". */
  label?: string;
  /** Promo content. With children the slot has no label; the rail's aside carries the landmark. */
  children?: React.ReactNode;
  /** `rail` is fixed height; `inline` grows with its content. Default: `rail`. */
  variant?: 'rail' | 'inline';
  className?: string;
}

export function MatchAdSlot({
  height = 339,
  label = 'AD',
  children,
  variant = 'rail',
  className,
}: MatchAdSlotProps) {
  const hasChildren = children !== undefined && children !== null && children !== false;
  const frame = cn(
    'w-full overflow-hidden rounded-[4px] border border-white/[0.05]',
    'bg-gradient-to-b from-[#191919] to-[#262525]',
    variant === 'inline' && 'min-h-[120px]',
    className
  );
  const style = variant === 'inline' ? { height: 'auto' } : { height };
  if (hasChildren) {
    return (
      <div data-slot="match-ad-slot" data-variant={variant} style={style} className={frame}>
        {children}
      </div>
    );
  }
  return (
    <div
      data-slot="match-ad-slot"
      data-variant={variant}
      aria-hidden="true"
      style={style}
      className={cn(frame, 'flex items-center justify-center')}
    >
      <span className="text-[14px] font-semibold tracking-tight text-[var(--color-grey-500)]">
        {label}
      </span>
    </div>
  );
}

export interface MatchInlineSlotProps {
  children: React.ReactNode;
  className?: string;
}

/** A promo position in the main column, visible only where the rail is hidden. */
export function MatchInlineSlot({ children, className }: MatchInlineSlotProps) {
  return (
    <div data-slot="match-inline-slot" className={cn('lg:hidden', className)}>
      {children}
    </div>
  );
}

export interface MatchHousePromoAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface MatchHousePromoProps {
  /** Logo, crest or wordmark shown first. */
  visual?: React.ReactNode;
  title?: string;
  body?: string;
  action: MatchHousePromoAction;
  layout?: 'rail' | 'inline';
  className?: string;
}

const PROMO_ACTION_CLASS = cn(
  'inline-flex min-h-11 touch-manipulation items-center justify-center rounded-[4px]',
  'border border-white/10 px-4 text-[14px] font-semibold tracking-tight text-white',
  'transition-colors hover:bg-white/5 focus-visible:outline focus-visible:outline-2',
  'focus-visible:outline-offset-2 focus-visible:outline-white/40'
);

export function MatchHousePromo({
  visual,
  title,
  body,
  action,
  layout = 'rail',
  className,
}: MatchHousePromoProps) {
  const Link = useLinkComponent();
  const inline = layout === 'inline';
  const control = action.href ? (
    <Link
      href={action.href}
      onClick={action.onClick}
      className={cn(PROMO_ACTION_CLASS, inline ? 'w-full sm:w-auto sm:shrink-0' : 'w-full')}
    >
      {action.label}
    </Link>
  ) : (
    <button
      type="button"
      onClick={action.onClick}
      className={cn(PROMO_ACTION_CLASS, inline ? 'w-full sm:w-auto sm:shrink-0' : 'w-full')}
    >
      {action.label}
    </button>
  );
  const text =
    title || body ? (
      <div className="flex min-w-0 flex-col gap-1">
        {title ? (
          <p
            className={cn(
              'font-semibold tracking-tight text-white',
              inline ? 'text-[14px]' : 'text-[16px]'
            )}
          >
            {title}
          </p>
        ) : null}
        {body ? (
          <p
            className={cn(
              'tracking-tight',
              inline
                ? 'text-[12px] leading-[18px] text-[var(--color-grey-500)]'
                : 'text-[14px] leading-[20px] text-[var(--color-entity-soft)]'
            )}
          >
            {body}
          </p>
        ) : null}
      </div>
    ) : null;
  return (
    <div
      data-slot="match-house-promo"
      data-layout={layout}
      className={cn(
        'flex h-full flex-col gap-4 p-5',
        // A rail slot is taller than its content: the group sits centred, so
        // the slot has no dead band between the text and the action.
        !inline && 'justify-center',
        inline && 'sm:flex-row sm:items-center sm:gap-5',
        className
      )}
    >
      {visual ? (
        <div className={cn('flex shrink-0 items-center', !inline && 'justify-start')}>{visual}</div>
      ) : null}
      {text ? <div className={cn(inline && 'sm:flex-1')}>{text}</div> : null}
      {!text && inline ? <div className="hidden sm:block sm:flex-1" /> : null}
      {control}
    </div>
  );
}

export interface MatchRecapStripProps {
  /** Status label shown at the strip's left edge ("FT", "HT"). Default: "FT". */
  statusLabel?: string;
  home: MatchRecapSide;
  away: MatchRecapSide;
  scoreHome: number;
  scoreAway: number;
  className?: string;
}

export interface MatchRecapSide {
  label: string;
  shortLabel?: string;
  imageUrl?: string;
  /**
   * Ordered crest addresses to try, from `entityAssetCandidates` — BTL's own
   * art, then the mirrored provider layer. Each 404 advances to the next; the
   * initials show only once every address has missed. Preferred over
   * `imageUrl`, which is kept as the chain's tail.
   */
  imageSources?: readonly string[];
}

export function MatchRecapStrip({
  statusLabel = 'FT',
  home,
  away,
  scoreHome,
  scoreAway,
  className,
}: MatchRecapStripProps) {
  return (
    <div
      data-slot="match-recap-strip"
      className={cn(
        'flex w-full items-center gap-2 rounded-[4px] border border-white/[0.05] bg-[var(--color-grey-300)]',
        'px-4 py-3 text-white backdrop-blur-md',
        className
      )}
    >
      <span
        data-slot="match-recap-strip-status"
        className="shrink-0 text-[12px] tracking-tight text-[var(--color-red-100)]"
      >
        {statusLabel}
      </span>
      <div className="flex flex-1 items-center justify-center gap-4">
        <RecapSide side={home} align="end" />
        <span
          data-slot="match-recap-strip-score"
          className="flex shrink-0 items-center gap-2 text-[16px] font-semibold tabular-nums text-white"
        >
          <span>{scoreHome}</span>
          <span className="text-[var(--color-grey-500)]">-</span>
          <span>{scoreAway}</span>
        </span>
        <RecapSide side={away} align="start" />
      </div>
    </div>
  );
}

function RecapSide({ side, align }: { side: MatchRecapSide; align: 'start' | 'end' }) {
  const initials = initialsFromLabel(side.shortLabel ?? side.label);
  const { src, onError, imgRef } = useSourceChain(imageChain(side.imageSources, side.imageUrl));
  const crest = (
    <span
      aria-hidden="true"
      className="relative inline-flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-[var(--color-grey-300)] text-[8px] font-bold tracking-tight text-white"
    >
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          ref={imgRef}
          onError={onError}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
  const name = (
    <span className="min-w-0 truncate text-[12px] tracking-tight text-white">{side.label}</span>
  );
  return (
    <div
      data-slot="match-recap-strip-side"
      data-align={align}
      className={cn('flex min-w-0 items-center gap-2', align === 'end' && 'flex-row-reverse')}
    >
      {crest}
      {name}
    </div>
  );
}

function initialsFromLabel(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '··';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

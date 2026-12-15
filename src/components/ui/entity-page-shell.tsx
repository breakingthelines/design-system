'use client';

import * as React from 'react';

import { BtlPlaceholder } from '#/components/ui/btl-placeholder';
import { imageChain, useSourceChain } from '#/components/ui/entity-asset-image';
import { cn } from '#/lib/utils';

/* ─────────────────────────────────────────────────────────────────────────────
 * EntityPageShell
 *
 * The universal skeleton for an entity-page: Player, Team, Manager,
 * Competition, Prediction League, Grading Club. All entity pages share the
 * same hero-then-tabs anatomy. EntityPageShell crystallises that anatomy as
 * a layout primitive so the surfaces stay visually identical even when the
 * data sources diverge.
 *
 * Anatomy (top → bottom):
 *
 *   1. header panel — a contained card holding the hero (crest + display name +
 *      secondary + actions) and the identity meta strip
 *   2. tabs         — render slot for a TabbedPage / ProfileTabs rail
 *   3. content      — children
 *
 * The meta strip is either the plain-text `meta` row or, preferred, a
 * pre-composed `metaChips` node (an icon strip the consumer builds — the
 * football field→icon mapping stays in the consumer, not this primitive).
 *
 * The shell is *render-only*. Tabs, breadcrumbs and actions are passed in as
 * nodes so the host can wire its own routing.
 *
 * `variant="band"` is the player-page header from Gab's Player Page frame
 * (Figma 3808:9130, header 3808:9151), used for player, club and manager:
 *
 *   - a grey-300 top band, 16 px padding: an 80 px square portrait (or crest),
 *     the name at 20 px semibold, the secondary line at 12 px grey, actions on
 *     the right;
 *   - a facts strip under it: equal cells, a grey label over a white value,
 *     hairline dividers between cells. A fact with no value shows a grey
 *     placeholder (`ENTITY_FACT_PLACEHOLDER`) so a known data gap reads as a
 *     gap, not as a missing cell. Facts with nothing to say are left out by
 *     the consumer;
 *   - tabs 16 px under the card.
 *
 * `variant="card"` (default) is the earlier contained card, kept for
 * competition, prediction league and rating club pages.
 * ──────────────────────────────────────────────────────────────────────────── */

export type EntityKind =
  | 'player'
  | 'team'
  | 'manager'
  | 'competition'
  | 'prediction_league'
  | 'rating_club';

export interface EntityPageShellMeta {
  /** Stable key for React lists. */
  id: string;
  label: string;
  value?: React.ReactNode;
}

/** The grey value a known data gap shows in the facts strip. */
export const ENTITY_FACT_PLACEHOLDER = 'No data yet';

export interface EntityPageShellFact {
  /** Stable key for React lists. */
  id: string;
  /** Sentence-case label ("Date of birth"). Never uppercased. */
  label: string;
  /**
   * The value. Omit (or pass `undefined`) for a known gap: the cell shows
   * `placeholder` in grey instead.
   */
  value?: React.ReactNode;
  /** Small leading mark before the value: a flag or a crest. */
  icon?: React.ReactNode;
  /** Grey text for a gap. Defaults to `ENTITY_FACT_PLACEHOLDER`. */
  placeholder?: string;
}

export type EntityPageShellVariant = 'card' | 'band';

export interface EntityPageShellProps {
  /**
   * Header layout. `card` (default) is the contained card; `band` is the
   * player-page header (Gab 3808:9151) with a top band and a facts strip.
   */
  variant?: EntityPageShellVariant;
  /**
   * Facts strip under the band (`variant="band"` only). Equal cells, one row
   * on desktop, two columns on a phone. Empty or absent: no strip.
   */
  facts?: readonly EntityPageShellFact[];
  kind: EntityKind;
  /** Display name — "Mohamed Salah", "Arsenal", "European Pundits". */
  name: string;
  /** Optional secondary line — handle, season, country, etc. */
  secondary?: React.ReactNode;
  /** Crest / portrait / poster. */
  imageUrl?: string;
  /**
   * Ordered addresses to try, from `entityAssetCandidates` — BTL's own art,
   * then the mirrored provider layer. Each 404 advances to the next and the
   * brand placeholder shows only once every address has missed. Preferred over
   * `imageUrl`, which is kept as the chain's tail.
   */
  imageSources?: readonly string[];
  /**
   * @deprecated No longer rendered. A missing or broken entity image now falls
   * back to the BTL brand placeholder (matching the hero portrait) rather than
   * initials. Retained so existing call sites keep type-checking.
   */
  initials?: string;
  /** Brand tint behind the crest. */
  accentColor?: string;
  /** Chip row of identity fields (plain text). Fallback when `metaChips` is absent. */
  meta?: readonly EntityPageShellMeta[];
  /**
   * Pre-composed identity meta strip — typically an `<EntityMetaChips>` icon
   * strip built by the consumer. Rendered inside the header panel in place of
   * the plain-text `meta` row when provided, so the football-specific
   * field→icon mapping stays in the consumer rather than this layout primitive.
   */
  metaChips?: React.ReactNode;
  /** Action row (Follow, Subscribe, Manage). */
  actions?: React.ReactNode;
  /** Tabs rail. Typically a `<TabbedPage>` or its sub-rail. */
  tabs?: React.ReactNode;
  /** Optional masthead callout (e.g. a FallbackNotice for stale providers). */
  notice?: React.ReactNode;
  /** Body content. */
  children?: React.ReactNode;
  className?: string;
  /**
   * Extra classes for the content wrapper. Use to make the body a flex-1,
   * scrolling region inside a fixed-height shell — e.g. the player entity page
   * caps the left column height and scrolls the bio: pass the height via
   * `className` and `lg:min-h-0 lg:flex-1 lg:overflow-y-auto` here.
   */
  bodyClassName?: string;
}

export function EntityPageShell(props: EntityPageShellProps) {
  if (props.variant === 'band') return <EntityPageShellBand {...props} />;
  return <EntityPageShellCard {...props} />;
}

function EntityPageShellCard({
  kind,
  name,
  secondary,
  imageUrl,
  imageSources,
  accentColor,
  meta,
  metaChips,
  actions,
  tabs,
  notice,
  children,
  className,
  bodyClassName,
}: EntityPageShellProps) {
  // Team crests + competition logos are badges, not portraits: render them
  // whole (object-contain) on a clean square tile rather than cropping them
  // into a circle. Player/manager portraits stay a cover-cropped circle.
  const isLogo = kind === 'team' || kind === 'competition';

  // Entity image URLs are built by convention from the entity id, so an address
  // is almost always non-empty even when the asset was never mirrored and 404s.
  // A bare truthiness gate therefore renders a broken <img> that never degrades.
  // Walk every address the entity could be at — BTL's own art, then the mirrored
  // provider layer — and fall back to the BTL brand placeholder (matching the
  // hero portrait's fallback) only once all of them have missed.
  const {
    src: activeImageUrl,
    onError,
    imgRef,
  } = useSourceChain(imageChain(imageSources, imageUrl));
  return (
    <section
      data-slot="entity-page-shell"
      data-kind={kind}
      className={cn('flex w-full flex-col gap-6 text-white', className)}
    >
      <header
        data-slot="entity-page-shell-hero"
        className="flex flex-col gap-4 rounded-lg border border-white/10 bg-[var(--color-grey-100)] p-5 sm:p-6"
      >
        <div className="flex items-center gap-4">
          <span
            data-slot="entity-page-shell-crest"
            data-variant={isLogo ? 'logo' : 'avatar'}
            aria-hidden="true"
            style={isLogo ? undefined : { backgroundColor: accentColor ?? 'var(--color-grey-300)' }}
            className={cn(
              'relative inline-flex size-16 shrink-0 items-center justify-center overflow-hidden',
              'text-sm font-bold tracking-tight text-white',
              isLogo ? 'rounded-[6px]' : 'rounded-full border border-white/10'
            )}
          >
            {activeImageUrl ? (
              <img
                key={activeImageUrl}
                src={activeImageUrl}
                alt=""
                loading="eager"
                ref={imgRef}
                onError={onError}
                className={cn(
                  'size-full',
                  isLogo ? 'object-contain' : 'absolute inset-0 object-cover'
                )}
              />
            ) : (
              <BtlPlaceholder
                variant={isLogo ? 'media' : 'avatar'}
                brand="logo"
                className="absolute inset-0 size-full"
              />
            )}
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1
              data-slot="entity-page-shell-title"
              className="font-sans text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl"
            >
              {name}
            </h1>
            {secondary ? (
              <p
                data-slot="entity-page-shell-secondary"
                className="text-xs text-[var(--color-grey-500)]"
              >
                {secondary}
              </p>
            ) : null}
          </div>

          {actions ? (
            <div data-slot="entity-page-shell-actions" className="flex shrink-0 items-center gap-2">
              {actions}
            </div>
          ) : null}
        </div>

        {metaChips ? (
          <div data-slot="entity-page-shell-meta">{metaChips}</div>
        ) : meta && meta.length > 0 ? (
          <ul
            data-slot="entity-page-shell-meta"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--color-grey-500)]"
          >
            {meta.map((entry) => (
              <li
                key={entry.id}
                data-slot="entity-page-shell-meta-entry"
                className="inline-flex items-center gap-1.5"
              >
                <span className="tracking-[0.04em] uppercase">{entry.label}</span>
                {entry.value !== undefined ? (
                  <span className="text-white">{entry.value}</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        {notice ? <div data-slot="entity-page-shell-notice">{notice}</div> : null}
      </header>

      {tabs ? <div data-slot="entity-page-shell-tabs">{tabs}</div> : null}

      <div data-slot="entity-page-shell-content" className={bodyClassName}>
        {children}
      </div>
    </section>
  );
}

// ─── band variant (Gab 3808:9151) ──────────────────────────────────────────────

function EntityPageShellBand({
  kind,
  name,
  secondary,
  imageUrl,
  imageSources,
  accentColor,
  facts,
  metaChips,
  actions,
  tabs,
  notice,
  children,
  className,
  bodyClassName,
}: EntityPageShellProps) {
  const isLogo = kind === 'team' || kind === 'competition';
  const {
    src: activeImageUrl,
    onError,
    imgRef,
  } = useSourceChain(imageChain(imageSources, imageUrl));
  const hasFacts = Boolean(facts && facts.length > 0);

  return (
    <section
      data-slot="entity-page-shell"
      data-kind={kind}
      data-variant="band"
      className={cn('flex w-full flex-col gap-4 text-white', className)}
    >
      <header
        data-slot="entity-page-shell-hero"
        className="flex flex-col overflow-hidden rounded-[4px] bg-[var(--color-grey-100)]"
      >
        <div
          data-slot="entity-page-shell-band"
          className="flex items-center gap-2 bg-[var(--color-grey-300)] p-4"
        >
          <span
            data-slot="entity-page-shell-crest"
            data-variant={isLogo ? 'logo' : 'avatar'}
            aria-hidden="true"
            style={isLogo ? undefined : { backgroundColor: accentColor ?? 'var(--color-grey-200)' }}
            className={cn(
              'relative inline-flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[4px] sm:size-20',
              isLogo && 'bg-[var(--color-grey-200)] p-2'
            )}
          >
            {activeImageUrl ? (
              <img
                key={activeImageUrl}
                src={activeImageUrl}
                alt=""
                loading="eager"
                ref={imgRef}
                onError={onError}
                className={cn(
                  'size-full',
                  isLogo ? 'object-contain' : 'absolute inset-0 object-cover object-top'
                )}
              />
            ) : (
              <BtlPlaceholder
                variant={isLogo ? 'media' : 'avatar'}
                brand="logo"
                className="absolute inset-0 size-full"
              />
            )}
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <h1
              data-slot="entity-page-shell-title"
              className="font-sans text-[20px] font-semibold leading-tight tracking-[-0.6px] text-white"
            >
              {name}
            </h1>
            {secondary ? (
              <div
                data-slot="entity-page-shell-secondary"
                className="text-[12px] leading-[16px] text-[var(--color-grey-500)]"
              >
                {secondary}
              </div>
            ) : null}
            {metaChips ? <div data-slot="entity-page-shell-meta">{metaChips}</div> : null}
          </div>

          {actions ? (
            <div data-slot="entity-page-shell-actions" className="flex shrink-0 items-center gap-2">
              {actions}
            </div>
          ) : null}
        </div>

        {hasFacts ? (
          <dl
            data-slot="entity-page-shell-facts"
            className="grid grid-cols-2 sm:grid-cols-3 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none"
          >
            {(facts ?? []).map((fact) => {
              const missing = fact.value === undefined || fact.value === null || fact.value === '';
              return (
                <div
                  key={fact.id}
                  data-slot="entity-page-shell-fact"
                  data-missing={missing || undefined}
                  // Each cell draws its own left and top hairline; the strip
                  // clips the first column's and the first row's, so dividers
                  // sit only between cells at any column count.
                  className="flex min-w-0 flex-col gap-3 px-4 py-4 shadow-[-1px_0_0_rgba(255,255,255,0.05),0_-1px_0_rgba(255,255,255,0.05)]"
                >
                  <dt className="truncate text-[12px] leading-[12px] text-[var(--color-grey-500)]">
                    {fact.label}
                  </dt>
                  <dd
                    className={cn(
                      'flex min-w-0 items-center gap-1.5 text-[12px] leading-[14px]',
                      missing ? 'text-[var(--color-grey-500)]' : 'text-white'
                    )}
                  >
                    {!missing && fact.icon ? (
                      <span className="inline-flex shrink-0 items-center">{fact.icon}</span>
                    ) : null}
                    {missing ? (
                      <span className="truncate">
                        {fact.placeholder ?? ENTITY_FACT_PLACEHOLDER}
                      </span>
                    ) : typeof fact.value === 'string' || typeof fact.value === 'number' ? (
                      <span className="truncate">{fact.value}</span>
                    ) : (
                      // A composed value (a linked name with a date, a form
                      // strip) lays itself out; it may wrap inside its cell.
                      fact.value
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : null}

        {notice ? (
          <div data-slot="entity-page-shell-notice" className="px-4 pb-4">
            {notice}
          </div>
        ) : null}
      </header>

      {tabs ? <div data-slot="entity-page-shell-tabs">{tabs}</div> : null}

      <div data-slot="entity-page-shell-content" className={bodyClassName}>
        {children}
      </div>
    </section>
  );
}

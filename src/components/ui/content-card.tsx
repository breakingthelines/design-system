'use client';

import * as React from 'react';
import { cva } from 'class-variance-authority';
import { motion } from 'framer-motion';

import { cn } from '#/lib/utils';
import { motion as motionTokens } from '#/tokens/motion';
import { useTilt } from '#/hooks/use-tilt';
import { EngagementBar, type EngagementAction } from '#/components/ui/engagement-bar';
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar';
import { Image } from '#/components/ui/image';
import { useLinkComponent } from '#/components/ui/link-context';
import type { ContentItem } from '#/types/content';
import type { VariantFn } from '#/lib/cva';

/* ─────────────────────────────────────────────────
 * Variants
 * Grid  → tall card, image on top (Figma 80:1052, 366×526)
 * List  → horizontal card (Figma 720:9926, 559.5×110)
 * ───────────────────────────────────────────────── */
const contentCardVariants: VariantFn<{ variant?: ContentCardVariant | null }> = cva(
  'group/content-card overflow-hidden text-white transition-colors',
  {
    variants: {
      variant: {
        grid: 'flex flex-col backdrop-blur-[20px]',
        list: 'flex flex-col backdrop-blur-[20px]',
        portrait: 'flex flex-col backdrop-blur-[20px]',
        mini: 'flex flex-col backdrop-blur-[20px]',
      } satisfies Record<ContentCardVariant, string>,
    },
    defaultVariants: {
      variant: 'grid',
    },
  }
);

type ContentCardVariant = 'grid' | 'list' | 'portrait' | 'mini';
type MotionSafeArticleProps = Omit<
  React.ComponentProps<'article'>,
  'children' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
>;

interface ContentCardProps extends MotionSafeArticleProps {
  /** Card layout variant */
  variant?: ContentCardVariant;
  item: ContentItem;
  /** Engagement action handlers */
  actions?: EngagementAction[];
  /** Card click handler */
  onClick?: () => void;
  /** Link href for the content (title + image) */
  href?: string;
  /** Link href for the author profile */
  authorHref?: string;
  /** CSS view-transition-name for the image container (shared element transitions) */
  viewTransitionName?: string;
  /**
   * Portrait only. Draws the poster card of Arena's Top 5 (Figma 3395:25482):
   * the image fills the card, a gradient runs to #0d0d0d, and a 16px author
   * row, a 20px two-line title and a 14px two-line standfirst sit at the
   * bottom. No engagement bar. The card fills its parent's height.
   */
  overlay?: boolean;
  /**
   * List only. Drops the engagement bar so the row is thumbnail, title and
   * author (Figma 146:5923 Featured, Opinion and Analysis rows).
   */
  hideEngagement?: boolean;
}

/* ─────────────────────────────────────────────────
 * Author accent bar — red 5px bar + name
 * Optionally wraps in a link when authorHref is provided
 * ───────────────────────────────────────────────── */
function AuthorAccent({
  name,
  muted = false,
  href,
}: {
  name: string;
  muted?: boolean;
  href?: string;
}) {
  const LinkComponent = useLinkComponent();
  const Tag = href ? LinkComponent : 'div';
  const tagProps = href ? { href } : {};

  return (
    <Tag
      data-slot="author-accent"
      className={cn('inline-flex items-center gap-1 group/author', href && 'relative z-10')}
      {...tagProps}
    >
      <span className="flex gap-[2px]">
        <span className="h-4 w-[3px] shrink-0 rounded-[1px] bg-red-100" />
        <span className="h-4 w-[3px] shrink-0 rounded-[1px] bg-red-100" />
      </span>
      <span
        className={cn(
          'text-xs font-semibold leading-4 tracking-[-0.36px] transition-colors',
          muted ? 'text-[#ccc4c4]' : 'text-white',
          href && 'group-hover/author:text-red-100'
        )}
      >
        {name}
      </span>
    </Tag>
  );
}

function ContentCard({
  className,
  variant,
  item,
  actions,
  onClick,
  href,
  authorHref,
  viewTransitionName,
  overlay,
  hideEngagement = false,
  ...props
}: ContentCardProps) {
  const isList = variant === 'list';
  const isPortrait = variant === 'portrait';
  const isMini = variant === 'mini';
  const LinkComponent = useLinkComponent();
  const vtStyle = viewTransitionName ? { viewTransitionName } : undefined;

  // Mouse-tracking 3D tilt — gentler for list cards
  const tilt = useTilt(isList ? 3 : 8);

  const engagementActions: EngagementAction[] = actions ?? [
    { type: 'like', count: item.stats.likes },
    { type: 'comment', count: item.stats.comments ?? 0 },
  ];

  /* ── LIST variant ─────────────────────────────── */
  if (isList) {
    return (
      <motion.article
        data-slot="content-card"
        // List rows carry the tilt and nothing else: they sit in dense stacks
        // where a hover sweep across every neighbouring row reads as noise, and
        // the lift fights the tilt for the same few pixels. `data-variant` is
        // what globals.css keys the shimmer opt-out off.
        data-variant="list"
        style={{ transformPerspective: 1000, rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
        transition={motionTokens.spring.gentle}
        className={cn(contentCardVariants({ variant, className }), 'relative')}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onMouseMove={tilt.onMouseMove}
        onMouseLeave={tilt.onMouseLeave}
        {...props}
      >
        <div className={cn('flex items-start gap-4', onClick && 'cursor-pointer')}>
          {/* Thumbnail — 108×86 */}
          {href ? (
            <LinkComponent
              href={href}
              className="h-[86px] w-[108px] shrink-0 overflow-hidden"
              style={vtStyle}
              tabIndex={-1}
            >
              <Image
                src={item.imageUrl}
                alt={item.title}
                presentation={item.imagePresentation}
                className="size-full"
                imgClassName="transition-transform duration-300"
              />
            </LinkComponent>
          ) : (
            <div className="h-[86px] w-[108px] shrink-0 overflow-hidden" style={vtStyle}>
              <Image
                src={item.imageUrl}
                alt={item.title}
                presentation={item.imagePresentation}
                className="size-full"
                imgClassName="transition-transform duration-300"
              />
            </div>
          )}

          {/* Content */}
          <div className="flex min-h-[86px] min-w-0 flex-1 flex-col gap-4">
            {/* Title + Author */}
            <div className="flex flex-col gap-1.5">
              {href ? (
                <LinkComponent href={href} className="group/title">
                  <h3 className="line-clamp-2 font-[family-name:var(--font-content)] text-sm font-semibold leading-[1.3] tracking-[-0.42px] text-white transition-colors group-hover/title:text-red-100">
                    {item.title}
                  </h3>
                </LinkComponent>
              ) : (
                <h3 className="line-clamp-2 font-[family-name:var(--font-content)] text-sm font-semibold leading-[1.3] tracking-[-0.42px] text-white">
                  {item.title}
                </h3>
              )}
              <AuthorAccent name={item.author.name} href={authorHref} muted />
            </div>

            {/* Engagement */}
            {hideEngagement ? null : (
              <div className="mt-auto">
                <EngagementBar variant="compact" actions={engagementActions} />
              </div>
            )}
          </div>
        </div>
      </motion.article>
    );
  }

  /* ── MINI card (Figma Arena 3395:25575) ───────────
   * A 108px thumbnail, a two-line 14px title and a 12px avatar byline in a
   * card with 8px padding, with the read time at the right of the byline when
   * the item has one. No engagement bar. The whole card is the link and
   * it fills its parent's height, so a column of them can share a column. */
  if (isMini) {
    return (
      <article
        data-slot="content-card"
        data-variant="mini"
        className={cn(
          'group/content-card relative flex h-full min-h-[88px] gap-2 overflow-hidden rounded-lg border border-white/5 bg-grey-200 p-2 text-white',
          className
        )}
        onClick={onClick}
        {...props}
      >
        <div
          className="relative w-[108px] shrink-0 self-stretch overflow-hidden rounded-[4px] border border-white/5"
          style={vtStyle}
        >
          <Image
            src={item.imageUrl}
            alt=""
            presentation={item.imagePresentation}
            className="size-full"
            imgClassName="transition-transform duration-300 group-hover/content-card:scale-[1.03]"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5 px-2">
          <h3 className="line-clamp-2 text-sm leading-[1.25] tracking-[-0.42px] text-white">
            {item.title}
          </h3>
          <div className="flex items-center gap-1">
            <Avatar size="sm" className="size-3">
              {item.author.avatarUrl ? <AvatarImage src={item.author.avatarUrl} alt="" /> : null}
              <AvatarFallback className="text-[6px]">
                {item.author.initials ?? item.author.name.slice(0, 1)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 truncate text-xs leading-[18px] tracking-[-0.36px] text-[#ccc4c4]">
              {item.author.name}
            </span>
            {item.readTime ? (
              <span className="ml-auto shrink-0 pl-2 text-xs leading-[18px] tracking-[-0.36px] text-[#ccc4c4]">
                {item.readTime}
              </span>
            ) : null}
          </div>
        </div>
        {href ? (
          <LinkComponent
            href={href}
            aria-label={item.title}
            className="absolute inset-0 z-10 rounded-lg focus-visible:outline-2 focus-visible:outline-white/40"
          />
        ) : null}
      </article>
    );
  }

  /* ── PORTRAIT poster (Figma 3395:25482) ───────── */
  if (isPortrait && overlay) {
    return (
      <article
        data-slot="content-card"
        data-variant="portrait"
        data-overlay="true"
        className={cn(
          'group/content-card relative isolate h-full min-h-0 overflow-hidden rounded-lg border border-white/5 bg-grey-200 text-white',
          className
        )}
        onClick={onClick}
        {...props}
      >
        <div className="absolute inset-0" style={vtStyle}>
          <Image
            src={item.imageUrl}
            alt=""
            presentation={item.imagePresentation}
            className="size-full"
            imgClassName="transition-transform duration-300 group-hover/content-card:scale-[1.02]"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-transparent from-35% to-[#0d0d0d]"
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4">
          <div className="flex items-center gap-2">
            <Avatar size="sm" className="size-4">
              {item.author.avatarUrl ? <AvatarImage src={item.author.avatarUrl} alt="" /> : null}
              <AvatarFallback className="text-[8px]">
                {item.author.initials ?? item.author.name.slice(0, 1)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 truncate text-xs leading-[18px] tracking-[-0.36px] text-white">
              {item.author.name}
            </span>
          </div>
          <h3 className="line-clamp-2 text-xl leading-tight font-semibold tracking-[-0.6px] text-white">
            {item.title}
          </h3>
          {item.excerpt ? (
            <p className="line-clamp-2 text-sm leading-[18px] tracking-[-0.126px] text-[var(--color-entity-muted)]">
              {item.excerpt}
            </p>
          ) : null}
        </div>
        {href ? (
          <LinkComponent
            href={href}
            aria-label={item.title}
            className="absolute inset-0 z-10 rounded-lg"
          />
        ) : null}
      </article>
    );
  }

  /* ── PORTRAIT variant ────────────────────────── */
  if (isPortrait) {
    return (
      <motion.article
        data-slot="content-card"
        style={{ transformPerspective: 1000, rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
        whileHover={{ y: -6 }}
        transition={motionTokens.spring.gentle}
        className={cn(contentCardVariants({ variant, className }), 'relative')}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onMouseMove={tilt.onMouseMove}
        onMouseLeave={tilt.onMouseLeave}
        {...props}
      >
        <div className={cn('flex flex-col', onClick && 'cursor-pointer')}>
          {/* Portrait image — tall crop */}
          {href ? (
            <LinkComponent
              href={href}
              className="aspect-[2/3] w-full overflow-hidden"
              style={vtStyle}
              tabIndex={-1}
            >
              <Image
                src={item.imageUrl}
                alt={item.title}
                presentation={item.imagePresentation}
                className="size-full"
                imgClassName="transition-transform duration-300"
              />
            </LinkComponent>
          ) : (
            <div className="aspect-[2/3] w-full overflow-hidden" style={vtStyle}>
              <Image
                src={item.imageUrl}
                alt={item.title}
                presentation={item.imagePresentation}
                className="size-full"
                imgClassName="transition-transform duration-300"
              />
            </div>
          )}

          {/* Content below image */}
          <div className="flex flex-col gap-2 pt-6">
            {authorHref ? (
              <LinkComponent href={authorHref} className="group/author">
                <h3 className="font-[family-name:var(--font-content)] text-xl font-semibold leading-tight tracking-[-0.6px] text-white transition-colors group-hover/author:text-red-100">
                  {item.author.name}
                </h3>
              </LinkComponent>
            ) : (
              <h3 className="font-[family-name:var(--font-content)] text-xl font-semibold leading-tight tracking-[-0.6px] text-white">
                {item.author.name}
              </h3>
            )}
            {item.excerpt && (
              <p className="line-clamp-2 font-[family-name:var(--font-content)] text-sm font-normal leading-[18px] tracking-[-0.126px] text-[#ccc4c4]">
                {item.excerpt}
              </p>
            )}
            <div className="mt-1">
              <EngagementBar variant="compact" actions={engagementActions} />
            </div>
          </div>
        </div>
      </motion.article>
    );
  }

  /* ── GRID variant (default) ───────────────────── */
  return (
    <motion.article
      data-slot="content-card"
      style={{ transformPerspective: 1000, rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
      whileHover={{ y: -6 }}
      transition={motionTokens.spring.gentle}
      className={cn(contentCardVariants({ variant, className }), 'relative')}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onMouseMove={tilt.onMouseMove}
      onMouseLeave={tilt.onMouseLeave}
      {...props}
    >
      <div className={cn('flex flex-col', onClick && 'cursor-pointer')}>
        {/* Image — fills width, tall crop (~364px at 366 wide) */}
        {href ? (
          <LinkComponent
            href={href}
            className="aspect-[328/364] w-full shrink-0 overflow-hidden"
            style={vtStyle}
            tabIndex={-1}
          >
            <Image
              src={item.imageUrl}
              alt={item.title}
              presentation={item.imagePresentation}
              className="size-full"
              imgClassName="transition-transform duration-300"
            />
          </LinkComponent>
        ) : (
          <div className="aspect-[328/364] w-full shrink-0 overflow-hidden" style={vtStyle}>
            <Image
              src={item.imageUrl}
              alt={item.title}
              presentation={item.imagePresentation}
              className="size-full"
              imgClassName="transition-transform duration-300"
            />
          </div>
        )}

        {/* Content area — 24px gap from image */}
        <div className="flex flex-col gap-3 pt-6">
          {/* Author + Title + Excerpt block — pr-4 */}
          <div className="flex flex-col gap-4 pr-4">
            {/* Author accent + Title */}
            <div className="flex flex-col gap-3">
              <AuthorAccent name={item.author.name} href={authorHref} />
              {href ? (
                <LinkComponent href={href} className="group/title">
                  <h3 className="line-clamp-2 font-[family-name:var(--font-content)] text-base font-semibold leading-[1.3] tracking-[-0.48px] text-white transition-colors group-hover/title:text-red-100">
                    {item.title}
                  </h3>
                </LinkComponent>
              ) : (
                <h3 className="line-clamp-2 font-[family-name:var(--font-content)] text-base font-semibold leading-[1.3] tracking-[-0.48px] text-white">
                  {item.title}
                </h3>
              )}
            </div>

            {/* Excerpt */}
            {item.excerpt && (
              <p className="line-clamp-2 font-serif text-sm font-normal leading-[18px] tracking-[-0.126px] text-[#ccc4c4]">
                {item.excerpt}
              </p>
            )}
          </div>

          {/* Engagement bar */}
          <EngagementBar variant="compact" actions={engagementActions} />
        </div>
      </div>
    </motion.article>
  );
}

export { ContentCard, contentCardVariants, type ContentCardProps, type ContentCardVariant };

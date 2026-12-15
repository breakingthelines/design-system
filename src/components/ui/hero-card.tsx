'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Heart, Chats } from '@phosphor-icons/react';

import { cn } from '#/lib/utils';
import { motion as motionTokens } from '#/tokens/motion';
import { useTilt } from '#/hooks/use-tilt';
import { formatCount } from '#/lib/format';
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar';
import { Image } from '#/components/ui/image';
import { useLinkComponent } from '#/components/ui/link-context';
import type { ContentItem } from '#/types/content';

/* ─────────────────────────────────────────────────
 * HeroCard — full-width featured banner
 * Figma node 146:6156 — 1144×480px
 *
 * Key specs from Figma:
 *  - Full-bleed image with angled gradient overlay
 *  - Content overlay positioned bottom-left
 *  - H2 title: Bold 28px, tracking -0.84px
 *  - Author accent bar: red 5px + name semibold 12px
 *  - Excerpt: serif font, 14px, leading 18, grey-400
 *  - Engagement: 24px icons, semibold 14px counts
 *  - Progress bar: 6 segments, 4px height
 *  - Shadow: 0 4px 48px rgba(0,0,0,0.25)
 *  - Mouse-tracking 3D tilt on hover
 * ───────────────────────────────────────────────── */

type MotionSafeArticleProps = Omit<
  React.ComponentProps<'article'>,
  'children' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
>;

interface HeroCardProps extends MotionSafeArticleProps {
  item: ContentItem;
  /** Total slides for progress indicator */
  totalSlides?: number;
  /** Current active slide (0-indexed) */
  activeSlide?: number;
  /** Card click handler */
  onClick?: () => void;
  /** Link href for the content */
  href?: string;
  /** Link href for the author profile */
  authorHref?: string;
  /** Slide change handler */
  onSlideChange?: (index: number) => void;
  /** CSS view-transition-name for the image container (shared element transitions) */
  viewTransitionName?: string;
  /**
   * Show the like and comment numbers. Defaults to true. False keeps the
   * icons and drops the numbers, for surfaces that show no counts.
   */
  showCounts?: boolean;
  /**
   * Where the author sits. `below-title` (default) keeps the red double-bar
   * byline under the title. `above-title` draws a 16px avatar and the name
   * above the title (Figma 146:5923 hero).
   */
  bylinePlacement?: 'below-title' | 'above-title';
}

function HeroCard({
  className,
  item,
  totalSlides = 6,
  activeSlide = 0,
  onClick,
  href,
  authorHref,
  onSlideChange,
  viewTransitionName,
  showCounts = true,
  bylinePlacement = 'below-title',
  ...props
}: HeroCardProps) {
  const LinkComponent = useLinkComponent();

  // Mouse-tracking 3D tilt — gentle for the large hero card
  const tilt = useTilt(4);
  const bylineAbove = bylinePlacement === 'above-title';
  const avatarByline = (
    <>
      <Avatar size="sm" className="size-4">
        {item.author.avatarUrl ? <AvatarImage src={item.author.avatarUrl} alt="" /> : null}
        <AvatarFallback className="text-[8px]">{item.author.initials}</AvatarFallback>
      </Avatar>
      <span className="text-xs font-semibold leading-4 tracking-[-0.36px] text-white">
        {item.author.name}
      </span>
    </>
  );

  return (
    <motion.article
      data-slot="hero-card"
      style={{ transformPerspective: 1200, rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
      whileHover={{}}
      transition={motionTokens.spring.gentle}
      className={cn(
        // 8px corners + a 1px hairline at 5% white — the shared card edge every
        // surface on the landing grid wears, so the hero sits in the same
        // family as the cards beneath it rather than reading as a bare bleed.
        'group/hero-card relative w-full overflow-hidden rounded-[8px] border border-white/[0.05] shadow-[0_4px_48px_rgba(0,0,0,0.25)]',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onMouseMove={tilt.onMouseMove}
      onMouseLeave={tilt.onMouseLeave}
      {...props}
    >
      <div className="relative block">
        {/* ── Background image + gradient overlay ─── */}
        {href ? (
          <LinkComponent
            href={href}
            className="relative block aspect-[328/364] w-full overflow-hidden bg-grey-300 sm:aspect-[16/7] lg:aspect-[1144/480]"
            style={viewTransitionName ? { viewTransitionName } : undefined}
            tabIndex={-1}
          >
            <Image
              src={item.imageUrl}
              alt={item.title}
              loading="eager"
              presentation={item.imagePresentation}
              className="size-full"
            />
            {/* Angled gradient: transparent top-right → black 0.75 bottom-left.
                Only rendered when there's an image to darken — when the
                BtlPlaceholder fallback is showing, its own dark background
                already provides text contrast and the overlay dims the
                wordmark unnecessarily. */}
            {item.imageUrl ? (
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    'linear-gradient(235deg, rgba(0,0,0,0) 33.4%, rgba(0,0,0,0.75) 79.17%, rgba(0,0,0,0.75) 100%)',
                }}
              />
            ) : null}
          </LinkComponent>
        ) : (
          <div
            className="relative aspect-[328/364] w-full overflow-hidden bg-grey-300 sm:aspect-[16/7] lg:aspect-[1144/480]"
            style={viewTransitionName ? { viewTransitionName } : undefined}
          >
            <Image
              src={item.imageUrl}
              alt={item.title}
              loading="eager"
              presentation={item.imagePresentation}
              className="size-full"
            />
            {item.imageUrl ? (
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    'linear-gradient(235deg, rgba(0,0,0,0) 33.4%, rgba(0,0,0,0.75) 79.17%, rgba(0,0,0,0.75) 100%)',
                }}
              />
            ) : null}
          </div>
        )}

        {/* ── Content overlay ────────────────────── */}
        <div className="absolute inset-y-0 left-4 flex w-[65%] max-w-[340px] flex-col items-start justify-end pb-4 sm:left-8 sm:w-[340px] sm:pb-6 lg:pb-[44px]">
          <div className="flex flex-col gap-3 sm:gap-4 lg:gap-8">
            {/* Text content block */}
            <div className="flex flex-col gap-2 sm:gap-3 lg:gap-4">
              {bylineAbove ? (
                authorHref ? (
                  <LinkComponent
                    href={authorHref}
                    data-slot="hero-card-byline"
                    className="relative z-10 inline-flex min-h-6 items-center gap-1.5 self-start hover:opacity-80 [@media(pointer:coarse)]:min-h-11"
                  >
                    {avatarByline}
                  </LinkComponent>
                ) : (
                  <div
                    data-slot="hero-card-byline"
                    className="inline-flex items-center gap-1.5 self-start"
                  >
                    {avatarByline}
                  </div>
                )
              ) : null}

              {/* Title */}
              {href ? (
                <LinkComponent href={href} className="group/title">
                  <h2 className="font-[family-name:var(--font-content)] text-lg font-bold leading-tight tracking-[-0.54px] text-white transition-colors line-clamp-3 lg:line-clamp-none group-hover/title:text-red-100 sm:max-w-[331px] sm:text-[28px] sm:leading-none sm:tracking-[-0.84px]">
                    {item.title}
                  </h2>
                </LinkComponent>
              ) : (
                <h2 className="font-[family-name:var(--font-content)] text-lg font-bold leading-tight tracking-[-0.54px] text-white line-clamp-3 lg:line-clamp-none sm:max-w-[331px] sm:text-[28px] sm:leading-none sm:tracking-[-0.84px]">
                  {item.title}
                </h2>
              )}

              {/* Author accent bar — double red bars */}
              {bylineAbove ? null : authorHref ? (
                <LinkComponent
                  href={authorHref}
                  className="inline-flex items-center gap-1 group/author relative z-10"
                >
                  <span className="flex gap-[2px]">
                    <span className="h-4 w-[3px] shrink-0 rounded-[1px] bg-red-100" />
                    <span className="h-4 w-[3px] shrink-0 rounded-[1px] bg-red-100" />
                  </span>
                  <span className="text-xs font-semibold leading-4 tracking-[-0.36px] text-white transition-colors group-hover/author:text-red-100">
                    {item.author.name}
                  </span>
                </LinkComponent>
              ) : (
                <div className="inline-flex items-center gap-1">
                  <span className="flex gap-[2px]">
                    <span className="h-4 w-[3px] shrink-0 rounded-[1px] bg-red-100" />
                    <span className="h-4 w-[3px] shrink-0 rounded-[1px] bg-red-100" />
                  </span>
                  <span className="text-xs font-semibold leading-4 tracking-[-0.36px] text-white">
                    {item.author.name}
                  </span>
                </div>
              )}

              {/* Excerpt — hidden on mobile to save space */}
              {item.excerpt && (
                <p className="hidden font-serif text-sm font-normal leading-[18px] text-[#ccc4c4] sm:line-clamp-1 lg:line-clamp-2">
                  {item.excerpt}
                </p>
              )}

              {/* Engagement bar — like + comment */}
              <div className="flex items-center gap-3.5">
                <div className="inline-flex items-center gap-[5px]">
                  <Heart weight="fill" className="size-3 text-white sm:size-3.5" />
                  {showCounts && item.stats.likes > 0 ? (
                    <span className="text-xs font-semibold tracking-[-0.42px] text-white sm:text-sm">
                      {formatCount(item.stats.likes)}
                    </span>
                  ) : null}
                </div>
                <div className="inline-flex items-center gap-2 overflow-hidden p-[5px] sm:gap-2.5">
                  <Chats weight="regular" className="size-3.5 text-white sm:size-4" />
                  {showCounts && (item.stats.comments ?? 0) > 0 ? (
                    <span className="text-xs font-semibold tracking-[-0.42px] text-white sm:text-sm">
                      {formatCount(item.stats.comments ?? 0)}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Progress bar — 6 segments, 4px visual height, generous hit area */}
            <div className="flex w-[120px] gap-2 sm:w-[172px] sm:gap-2.5">
              {Array.from({ length: totalSlides }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className={cn(
                    'group/pill relative z-10 flex-1 cursor-pointer py-3',
                    // Touch: a 44px-tall hit area, as wide as the pill plus half of
                    // each 8px (10px from sm) gap, so neighbours share the gap and
                    // never overlap. The drawn pill is untouched.
                    'pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-2 pointer-coarse:after:content-[""] sm:pointer-coarse:after:-inset-x-[5px]',
                    'before:block before:h-1 before:w-full before:rounded-full before:transition-colors',
                    i === activeSlide
                      ? 'before:bg-red-100'
                      : 'before:bg-white/20 hover:before:bg-white/40'
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onSlideChange?.(i);
                  }}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export { HeroCard, type HeroCardProps };

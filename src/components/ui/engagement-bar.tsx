'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion } from 'framer-motion';
import { Heart, Chats, ArrowsClockwise, Bookmark, UploadSimple } from '@phosphor-icons/react';

import { cn } from '#/lib/utils';
import { formatCount } from '#/lib/format';
import { motion as motionTokens } from '#/tokens/motion';
import type { VariantFn } from '#/lib/cva';

export type EngagementBarVariant = 'compact' | 'full';

const engagementBarVariants: VariantFn<{ variant?: EngagementBarVariant | null }> = cva(
  'flex items-center',
  {
    variants: {
      variant: {
        compact: 'gap-2',
        full: 'gap-4',
      } satisfies Record<EngagementBarVariant, string>,
    },
    defaultVariants: {
      variant: 'compact',
    },
  }
);

export interface EngagementAction {
  type: 'like' | 'comment' | 'repost' | 'bookmark' | 'share';
  /**
   * Shown beside the icon. 0 and a missing count print nothing, so a default
   * action list never leaks "0"; a host applying a public count rule passes
   * `undefined` for a number it hides.
   */
  count?: number;
  active?: boolean;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

interface EngagementBarProps
  extends
    Omit<React.ComponentProps<'div'>, 'children'>,
    VariantProps<typeof engagementBarVariants> {
  actions: EngagementAction[];
}

const iconMap = {
  like: Heart,
  comment: Chats,
  repost: ArrowsClockwise,
  bookmark: Bookmark,
  share: UploadSimple,
} as const;

const labelMap: Record<EngagementAction['type'], string> = {
  like: 'Like',
  comment: 'Comment',
  repost: 'Repost',
  bookmark: 'Bookmark',
  share: 'Share',
};

function EngagementBar({ className, variant, actions, ...props }: EngagementBarProps) {
  const isFull = variant === 'full';

  return (
    <div
      data-slot="engagement-bar"
      className={cn(engagementBarVariants({ variant, className }))}
      {...props}
    >
      {actions.map((action) => {
        const Icon = iconMap[action.type];
        const isActive = action.active;
        const isLike = action.type === 'like';

        return (
          <motion.button
            key={action.type}
            type="button"
            whileHover={motionTokens.presets.engagementAction.hover}
            whileTap={motionTokens.presets.engagementAction.tap}
            transition={motionTokens.spring.snappy}
            className={cn(
              'relative inline-flex cursor-pointer items-center gap-1 transition-colors select-none pointer-coarse:after:absolute pointer-coarse:after:-inset-y-3.5 pointer-coarse:after:content-[""]',
              // Touch: the hit area spreads sideways by half the gap to the next
              // action, so two actions never share a tap.
              // A host that spaces the actions wider sets `--engagement-hit-x`.
              isFull
                ? 'pointer-coarse:after:-inset-x-[var(--engagement-hit-x,8px)]'
                : 'pointer-coarse:after:-inset-x-[var(--engagement-hit-x,4px)]',
              isActive && isLike
                ? 'text-red-100'
                : isActive
                  ? 'text-cyan-500'
                  : // White at rest, not muted. These counts sit on dark card
                    // art where `text-muted-foreground` fell close enough to the
                    // background to read as disabled. Hover still lifts to full
                    // white from a slight step down.
                    'text-white/90 hover:text-white active:text-white'
            )}
            onClick={(event) => action.onClick?.(event)}
            aria-label={labelMap[action.type]}
            aria-pressed={isActive}
          >
            <Icon weight={isActive ? 'fill' : 'regular'} className={isFull ? 'size-5' : 'size-4'} />
            {action.count !== undefined && action.count > 0 && (
              <span className={cn('text-xs', isFull && 'text-sm')}>
                {formatCount(action.count)}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

export { EngagementBar, engagementBarVariants, type EngagementBarProps };

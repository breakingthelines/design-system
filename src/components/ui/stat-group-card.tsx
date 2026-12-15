import * as React from 'react';

import { cn } from '#/lib/utils';

/* ─────────────────────────────────────────────────────────────────────────────
 * StatGroupCard: a titled group of headline numbers.
 *
 * Figma 3808:9337 ("This season") holds four of these (3808:9343): a grey-100
 * card, 5% white border, 4px radius, 8px padding; a 14px icon with a 12px
 * label in #ccc4c4; then the numbers, 20px semibold white over a 12px muted
 * caption, in 80px cells with 12px between. A `tone` colours the number
 * (Gab's yellow-card box is the one case: tone "warning").
 * ──────────────────────────────────────────────────────────────────────────── */

export type StatGroupTone = 'default' | 'positive' | 'warning';

export interface StatGroupItem {
  value: React.ReactNode;
  label: string;
  tone?: StatGroupTone;
}

export interface StatGroupCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: string;
  icon?: React.ReactNode;
  items: readonly StatGroupItem[];
}

const TONE: Record<StatGroupTone, string> = {
  default: 'text-white',
  positive: 'text-[var(--color-rating-good)]',
  warning: 'text-[var(--color-rating-mid)]',
};

function StatGroupCard({ title, icon, items, className, ...props }: StatGroupCardProps) {
  return (
    <div
      data-slot="stat-group-card"
      className={cn(
        'flex min-w-0 flex-col gap-4 rounded-[4px] border border-white/5 bg-[var(--color-grey-100)] p-2',
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-1">
        {icon ? (
          <span aria-hidden className="flex size-[14px] shrink-0 items-center justify-center">
            {icon}
          </span>
        ) : null}
        <span
          data-slot="stat-group-card-title"
          className="text-xs leading-[18px] tracking-[-0.03em] text-[#ccc4c4]"
        >
          {title}
        </span>
      </div>
      <dl className="m-0 flex flex-wrap gap-x-3 gap-y-2">
        {items.map((item) => (
          <div
            key={item.label}
            data-slot="stat-group-card-item"
            className="flex min-w-[80px] flex-col justify-center gap-2 p-2"
          >
            <dd
              data-tone={item.tone ?? 'default'}
              className={cn(
                'm-0 text-xl leading-none font-semibold tracking-[-0.03em]',
                TONE[item.tone ?? 'default']
              )}
            >
              {item.value}
            </dd>
            <dt className="text-xs leading-[18px] tracking-[-0.03em] text-[var(--color-grey-500)]">
              {item.label}
            </dt>
          </div>
        ))}
      </dl>
    </div>
  );
}

export { StatGroupCard };

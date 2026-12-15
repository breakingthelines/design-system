import * as React from 'react';

import { cn } from '#/lib/utils';

/* ─────────────────────────────────────────────────────────────────────────────
 * HonourCard: one competition and the seasons it was won.
 *
 * Figma 3819:719 (default, 245px of season boxes) and its compact sibling. A
 * grey-100 card, 4px radius, 16px padding; the competition logo and name
 * (14px semibold), then season boxes: grey-300, 5% white border, 4px radius,
 * 12px text in entity-soft (#ccc4c4), five to a line.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface HonourCardProps extends React.HTMLAttributes<HTMLDivElement> {
  competition: string;
  logoUrl?: string;
  /** "04-05" or "2016". Rendered in the order given. */
  seasons: readonly string[];
  size?: 'default' | 'compact';
}

function HonourCard({
  competition,
  logoUrl,
  seasons,
  size = 'default',
  className,
  ...props
}: HonourCardProps) {
  const compact = size === 'compact';
  return (
    <div
      data-slot="honour-card"
      data-size={size}
      className={cn(
        'flex min-w-0 flex-col justify-center rounded-[4px] border border-white/5 bg-[var(--color-grey-100)]',
        compact ? 'gap-2 p-2' : 'gap-4 p-4',
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-2">
        {logoUrl ? (
          <img
            data-slot="honour-card-logo"
            src={logoUrl}
            alt=""
            className="size-4 shrink-0 object-contain"
          />
        ) : null}
        <h3
          data-slot="honour-card-title"
          className="m-0 text-sm font-semibold tracking-[-0.03em] text-white"
        >
          {competition}
        </h3>
      </div>
      <ul
        data-slot="honour-card-seasons"
        className="m-0 grid list-none grid-cols-5 gap-1 p-0"
        aria-label={`${competition}, ${seasons.length} ${seasons.length === 1 ? 'title' : 'titles'}`}
      >
        {seasons.map((season, i) => (
          <li
            key={`${i}-${season}`}
            data-slot="honour-card-season"
            className="rounded-[4px] border border-white/5 bg-[var(--color-grey-300)] p-1 text-center text-xs tracking-[-0.03em] text-[var(--color-entity-soft)]"
          >
            {season}
          </li>
        ))}
      </ul>
    </div>
  );
}

export { HonourCard };

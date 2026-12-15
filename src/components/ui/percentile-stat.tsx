import * as React from 'react';

import { cn } from '#/lib/utils';

/* ─────────────────────────────────────────────────────────────────────────────
 * PercentileStat: one row of a percentile list.
 *
 * Figma 3808:10458 (Archetypes rows) and the Stats family cards (3808:9658):
 * a grey-100 bar, 4px radius, 8px padding. Icon and label on the left; on the
 * right a 100px track (grey-300) with a red fill, a tick, and the value. Where
 * Gab shows a rank ("88th") the value is the ordinal; a stat row passes its
 * own value and puts the ordinal in `rankLabel`.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface PercentileStatProps extends React.HTMLAttributes<HTMLDivElement> {
  label: React.ReactNode;
  /** The stat itself ("0.51"). Optional: an archetype row shows only the rank. */
  value?: React.ReactNode;
  /** 0 to 100. Clamped. */
  percentile: number;
  /** "69th" or "3rd of 20". */
  rankLabel: string;
  icon?: React.ReactNode;
}

function clampPercent(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

function PercentileStat({
  label,
  value,
  percentile,
  rankLabel,
  icon,
  className,
  ...props
}: PercentileStatProps) {
  const pct = clampPercent(percentile);
  return (
    <div
      data-slot="percentile-stat"
      className={cn(
        'flex items-center justify-between gap-2 rounded-[4px] border border-white/5 bg-[var(--color-grey-100)] p-2',
        className
      )}
      {...props}
    >
      <div className="flex min-w-0 items-center gap-2">
        {icon ? (
          <span data-slot="percentile-stat-icon" className="flex shrink-0 items-center">
            {icon}
          </span>
        ) : null}
        <span
          data-slot="percentile-stat-label"
          className="truncate text-xs tracking-[-0.03em] text-white"
        >
          {label}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {value !== undefined ? (
          <span
            data-slot="percentile-stat-value"
            className="text-xs tracking-[-0.03em] text-[var(--color-entity-muted)]"
          >
            {value}
          </span>
        ) : null}
        <div
          data-slot="percentile-stat-track"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
          aria-label={`${typeof label === 'string' ? label : 'Percentile'}: ${rankLabel}`}
          className="h-[3px] w-[100px] rounded-[4px] bg-[var(--color-grey-300)]"
        >
          <div
            data-slot="percentile-stat-fill"
            className="h-[3px] rounded-[4px] bg-[var(--color-red-300)] shadow-[0_0_8px_var(--color-red-100)]"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span
          data-slot="percentile-stat-tick"
          aria-hidden
          className="h-[5px] w-px shrink-0 bg-white/40"
        />
        <span
          data-slot="percentile-stat-rank"
          className="min-w-[3.25ch] text-right text-base font-semibold tracking-[-0.03em] text-white"
        >
          {rankLabel}
        </span>
      </div>
    </div>
  );
}

export { PercentileStat };

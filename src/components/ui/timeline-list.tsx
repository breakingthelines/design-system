import * as React from 'react';

import { cn } from '#/lib/utils';

/* ─────────────────────────────────────────────────────────────────────────────
 * TimelineList / TimelineRow: a dated list on a vertical rail.
 *
 * Figma 3809:12501 (Transfers). A rail line down the left edge; each row has a
 * dot (red for the current one, light grey for the rest), a crest, the name in
 * 14px semibold with the year and type under it, and a value right-aligned
 * with a caption under it ("€ 120.4M" over "Fee"). `children` render under a
 * row (a manager's honours at that club).
 * ──────────────────────────────────────────────────────────────────────────── */

export interface TimelineRowData {
  key: string;
  crestUrl?: string;
  title: string;
  titleHref?: string;
  /** The league's badge, drawn small after the name (3809:12501). */
  leagueLogoUrl?: string;
  year?: string;
  detail?: string;
  value?: string;
  valueLabel?: string;
  current?: boolean;
  children?: React.ReactNode;
}

export interface TimelineRowProps extends Omit<TimelineRowData, 'key'> {
  className?: string;
}

function TimelineRow({
  crestUrl,
  title,
  titleHref,
  leagueLogoUrl,
  year,
  detail,
  value,
  valueLabel,
  current,
  children,
  className,
}: TimelineRowProps) {
  return (
    <li
      data-slot="timeline-row"
      data-current={current || undefined}
      className={cn('relative flex flex-col gap-2', className)}
    >
      <div
        className={cn(
          'flex items-center gap-2 rounded-[4px] border border-white/5 p-2',
          current ? 'bg-[var(--color-entity-row-current)]' : 'bg-[var(--color-entity-row)]'
        )}
      >
        <span
          data-slot="timeline-dot"
          aria-hidden
          className={cn(
            'z-10 size-3 shrink-0 rounded-full',
            current
              ? 'bg-[var(--color-red-100)] shadow-[0_0_8px_var(--color-red-100)]'
              : 'bg-[var(--color-entity-soft)]'
          )}
        />
        <div className="flex min-w-0 flex-1 items-center gap-2 p-2">
          {crestUrl ? (
            <img
              data-slot="timeline-crest"
              src={crestUrl}
              alt=""
              className="size-6 shrink-0 rounded-full object-contain"
            />
          ) : null}
          <div className="flex min-w-0 flex-col gap-2">
            <span className="flex min-w-0 items-center gap-1">
              {titleHref ? (
                <a
                  href={titleHref}
                  className="truncate text-sm font-semibold tracking-[-0.03em] text-white hover:underline"
                >
                  {title}
                </a>
              ) : (
                <span className="truncate text-sm font-semibold tracking-[-0.03em] text-white">
                  {title}
                </span>
              )}
              {leagueLogoUrl ? (
                <img
                  data-slot="timeline-league"
                  src={leagueLogoUrl}
                  alt=""
                  className="size-[14px] shrink-0 object-contain"
                />
              ) : null}
              {current ? <span className="sr-only">Current club</span> : null}
            </span>
            {year || detail ? (
              <span className="flex gap-1 text-xs tracking-[-0.03em]">
                {year ? <span className="text-white">{year}</span> : null}
                {detail ? <span className="text-[var(--color-entity-muted)]">{detail}</span> : null}
              </span>
            ) : null}
          </div>
        </div>
        {value ? (
          <div
            data-slot="timeline-value"
            className="flex shrink-0 flex-col items-end gap-2 text-xs tracking-[-0.03em]"
          >
            <span className="text-white">{value}</span>
            {valueLabel ? (
              <span className="text-[var(--color-entity-muted)]">{valueLabel}</span>
            ) : null}
          </div>
        ) : null}
      </div>
      {children ? <div data-slot="timeline-children">{children}</div> : null}
    </li>
  );
}

export interface TimelineListProps extends Omit<
  React.HTMLAttributes<HTMLOListElement>,
  'children'
> {
  rows: readonly TimelineRowData[];
}

function TimelineList({ rows, className, ...props }: TimelineListProps) {
  return (
    <ol
      data-slot="timeline-list"
      className={cn(
        'relative m-0 flex list-none flex-col gap-2 p-0',
        // The rail runs through the dots at 14.5px, as Gab draws it.
        "before:absolute before:top-4 before:bottom-4 before:left-[14.5px] before:w-px before:bg-white/10 before:content-['']",
        className
      )}
      {...props}
    >
      {rows.map(({ key, ...row }) => (
        <TimelineRow key={key} {...row} />
      ))}
    </ol>
  );
}

export { TimelineList, TimelineRow };

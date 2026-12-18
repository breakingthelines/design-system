'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '#/lib/utils';
import type { VariantFn } from '#/lib/cva';

/* ─────────────────────────────────────────────────────────────────────────────
 * DataTable — the generic, domain-free table surface.
 *
 * The design-system's other tables (PredictionLeaderboardTable,
 * RatingsClubTable) each know what a row means. This one does not: the caller
 * supplies a `grid-template-columns` template, an array of header cells, and
 * rows of arbitrary children.
 *
 * A grid, not a `<table>`. Every surface this backs has to collapse to a
 * stacked card on a phone, and a real table cannot reflow that way without
 * `display: block` on its rows — which drops the implicit table semantics in
 * every engine anyway. So the roles are declared rather than inherited:
 * `table` / `rowgroup` / `row` / `columnheader` / `cell` survive the reflow
 * that a real table's semantics would not.
 *
 * Below `md` the grid becomes one column and the header row is hidden. Nothing
 * is lost with it, because each cell can name itself with `data-label` (or by
 * being a `DataCell` with a `label`), which renders as a caption line above the
 * value exactly where the column heading would have been.
 *
 * Overflow is owned here and only here. The row grid carries a `minmax()`
 * floor per column, so on a narrow viewport it refuses to shrink; without a
 * scroll container of its own that width would bleed out to the page body.
 * `[data-slot='data-table-scroll']` is the one element with `overflow-x`, and
 * the root sets `min-w-0` so a flex or grid parent cannot be widened by it.
 * ──────────────────────────────────────────────────────────────────────────── */

export type DataTableDensity = 'comfortable' | 'compact';

/**
 * What a row does below `md`. `stack` (the default) is one column with each
 * cell captioned by its label. `inline` keeps the grid, on the table's
 * `mobileColumns`, under a header row of its own (`mobileHeader`).
 */
export type DataTableReflow = 'stack' | 'inline';

/**
 * `filled` is Gab's season table (Figma 3808:9210 on the Player Overview, and
 * 3809:12430 on Career): a plain 12px header row, then one filled grey-100 bar
 * per row with a 5% white border, 4px radius, 8px padding and an 8px gap. A row
 * flagged `total` takes grey-300.
 */
export type DataTableVariant = 'default' | 'filled';

const dataTableVariants: VariantFn<{ density?: DataTableDensity | null }> = cva(
  'flex w-full min-w-0 flex-col text-foreground',
  {
    variants: {
      density: {
        comfortable: '',
        compact: '',
      } satisfies Record<DataTableDensity, string>,
    },
    defaultVariants: {
      density: 'comfortable',
    },
  }
);

const dataTableHeaderVariants: VariantFn<{ density?: DataTableDensity | null }> = cva(
  cn(
    'grid grid-cols-1 items-center gap-4 text-xs tracking-[-0.03em] text-foreground',
    'min-w-full md:min-w-fit md:[grid-template-columns:var(--dt-columns)]',
    // One column has no headings to head. The cells caption themselves instead.
    'max-md:hidden'
  ),
  {
    variants: {
      density: {
        comfortable: 'px-4 py-2',
        compact: 'px-3 py-1.5',
      } satisfies Record<DataTableDensity, string>,
    },
    defaultVariants: {
      density: 'comfortable',
    },
  }
);

const dataTableRowVariants: VariantFn<{
  density?: DataTableDensity | null;
  interactive?: boolean | null;
  reflow?: DataTableReflow | null;
}> = cva(
  cn(
    'grid grid-cols-1 items-center gap-4',
    'min-w-full md:min-w-fit md:[grid-template-columns:var(--dt-columns)]',
    'border border-border bg-card text-card-foreground',
    'transition-[background-color,border-color] duration-standard ease-standard',
    'hover:border-muted-foreground/40 hover:bg-muted',
    'motion-reduce:transition-none',
    // A cell may not spill into the column beside it. `min-w-0` lets it shrink
    // to its track (a grid item's default `min-width: auto` will not), and
    // wrapping anywhere keeps a long id, email or slug inside that track rather
    // than overflowing it. Both apply at every width; a call site that wants
    // one line and an ellipsis still gets it from its own `truncate`.
    '[&>*]:min-w-0 [&>*]:[overflow-wrap:anywhere]'
  ),
  {
    variants: {
      reflow: {
        // Stacked-card mode: one column, each cell captioned by its label.
        stack: cn(
          'max-md:items-stretch max-md:gap-2.5',
          'max-md:[&>[data-label]]:block',
          'max-md:[&>[data-label]]:before:mb-1 max-md:[&>[data-label]]:before:block',
          'max-md:[&>[data-label]]:before:content-[attr(data-label)]',
          'max-md:[&>[data-label]]:before:text-[11px]',
          'max-md:[&>[data-label]]:before:tracking-[-0.03em]',
          'max-md:[&>[data-label]]:before:text-muted-foreground'
        ),
        // Inline mode: the row keeps a grid on a phone, on `mobileColumns`.
        // No captions; the header row stays above the rows instead.
        inline: cn(
          'max-md:grid-cols-[var(--dt-columns-sm)] max-md:items-center',
          'max-md:gap-x-2 max-md:gap-y-1.5',
          // One surface: the table draws the border and the fill, so a row is a
          // line in it, set off from the one above by a hairline.
          'max-md:rounded-none max-md:border-0 max-md:border-t max-md:bg-transparent',
          'max-md:hover:bg-transparent'
        ),
      } satisfies Record<DataTableReflow, string>,
      density: {
        comfortable: 'p-4',
        compact: 'px-3 py-2',
      } satisfies Record<DataTableDensity, string>,
      interactive: {
        true: cn(
          'cursor-pointer outline-none',
          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'focus-visible:ring-offset-background'
        ),
        false: '',
      } satisfies Record<'true' | 'false', string>,
    },
    defaultVariants: {
      density: 'comfortable',
      interactive: false,
      reflow: 'stack',
    },
  }
);

/**
 * Density reaches the rows through context rather than a prop, because a row is
 * frequently rendered by an intermediate component (`<AdvertiserRow row={...} />`)
 * that has no reason to know about it, let alone forward it.
 */
const DataTableDensityContext = React.createContext<DataTableDensity>('comfortable');
const DataTableVariantContext = React.createContext<DataTableVariant>('default');
const DataTableReflowContext = React.createContext<DataTableReflow>('stack');

const FILLED_HEADER = 'px-2 py-0 text-muted-foreground gap-2';
const FILLED_ROW = cn(
  'gap-2 rounded-[4px] border-white/5 bg-[var(--color-grey-100)] p-2 text-xs',
  'hover:border-white/5 hover:bg-[var(--color-grey-100)]'
);
const FILLED_TOTAL = 'bg-[var(--color-grey-300)] hover:bg-[var(--color-grey-300)]';

export interface DataTableProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>,
    VariantProps<typeof dataTableVariants> {
  /**
   * `grid-template-columns` for the header and every row, at `md` and above.
   * Give each column a `minmax()` floor so it stops shrinking and starts
   * scrolling: `minmax(180px, 1.2fr) minmax(110px, 0.8fr) ...`.
   *
   * Below `md` it is ignored and the grid is a single column.
   */
  columns: string;
  /**
   * Below `md`, keep one grid row per record instead of stacking each cell into
   * a captioned card: this is its `grid-template-columns`. A cell that should
   * take its own line spans it with `max-md:col-span-full`; one that has no
   * place on a phone takes `max-md:hidden`. Pair it with `mobileHeader`, since
   * the cells no longer caption themselves.
   */
  mobileColumns?: string;
  /**
   * The header cells shown below `md` when `mobileColumns` is set, one per
   * column of that template. Defaults to `header`.
   */
  mobileHeader?: readonly React.ReactNode[];
  /**
   * Which edge the `mobileHeader` labels sit on. `end` right-aligns them, for
   * columns of numbers whose cells are right-aligned too. `trailing` is the
   * usual one-line row: the first label (the name column) stays on the start
   * edge and the rest are right-aligned. Default `start`.
   */
  mobileHeaderAlign?: 'start' | 'end' | 'trailing';
  /** `filled` draws each row as a grey bar (Figma 3808:9210). Default is the bordered card row. */
  variant?: DataTableVariant;
  /** One node per column, in column order. Pass `''` for a column with no heading. */
  header: readonly React.ReactNode[];
  /** Accessible name for the table. Use this or `aria-labelledby`, not neither. */
  label?: string;
  /** Rows — `DataRow` elements, or components that render one. */
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
}

function DataTable({
  columns,
  header,
  label,
  variant = 'default',
  density = 'comfortable',
  mobileColumns,
  mobileHeader,
  mobileHeaderAlign = 'start',
  className,
  headerClassName,
  bodyClassName,
  children,
  style,
  ...props
}: DataTableProps) {
  const resolvedDensity: DataTableDensity = density ?? 'comfortable';
  const reflow: DataTableReflow = mobileColumns ? 'inline' : 'stack';

  return (
    <div
      data-slot="data-table"
      data-density={resolvedDensity}
      data-variant={variant}
      data-reflow={reflow}
      role="table"
      aria-label={label}
      aria-colcount={header.length}
      className={cn(dataTableVariants({ density: resolvedDensity }), className)}
      style={
        {
          ...style,
          ['--dt-columns' as string]: columns,
          ...(mobileColumns ? { ['--dt-columns-sm' as string]: mobileColumns } : null),
        } as React.CSSProperties
      }
      {...props}
    >
      {/*
       * The only element in the tree with a horizontal overflow. The header and
       * the rows keep their natural, minmax-floored width (`md:min-w-fit`) and
       * this box catches it, rather than letting it reach the page body.
       *
       * `role="none"` keeps it out of the way of the table's structure: without
       * it, a plain div sits between `role="table"` and its row groups.
       */}
      <div
        data-slot="data-table-scroll"
        role="none"
        className={cn(
          'flex w-full min-w-0 flex-col gap-3 overflow-x-auto',
          // Inline rows: the header and the rows share one bordered surface.
          reflow === 'inline' &&
            cn(
              'max-md:gap-0 max-md:rounded-[4px] max-md:border',
              variant === 'filled'
                ? 'max-md:border-white/5 max-md:bg-[var(--color-grey-100)]'
                : 'max-md:border-border max-md:bg-card'
            )
        )}
      >
        <div data-slot="data-table-head" role="rowgroup">
          <div
            data-slot="data-table-header"
            role="row"
            className={cn(
              dataTableHeaderVariants({ density: resolvedDensity }),
              variant === 'filled' && FILLED_HEADER,
              headerClassName
            )}
          >
            {header.map((cell, index) => (
              <span
                // Headings are a fixed, ordered list; position is the identity.
                key={index}
                data-slot="data-table-header-cell"
                role="columnheader"
                className="inline-flex items-center"
              >
                {cell}
              </span>
            ))}
          </div>
          {mobileColumns ? (
            <div
              data-slot="data-table-header-mobile"
              role="row"
              className={cn(
                dataTableHeaderVariants({ density: resolvedDensity }),
                'hidden max-md:grid max-md:grid-cols-[var(--dt-columns-sm)] max-md:gap-x-2',
                variant === 'filled' && cn(FILLED_HEADER, 'max-md:p-2'),
                headerClassName
              )}
            >
              {(mobileHeader ?? header).map((cell, index) => (
                <span
                  key={index}
                  data-slot="data-table-header-cell"
                  role="columnheader"
                  className={cn(
                    'inline-flex min-w-0 items-center',
                    (mobileHeaderAlign === 'end' ||
                      (mobileHeaderAlign === 'trailing' && index > 0)) &&
                      'justify-end text-right'
                  )}
                >
                  {cell}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <div
          data-slot="data-table-body"
          role="rowgroup"
          className={cn(
            'flex flex-col gap-2',
            reflow === 'inline' && 'max-md:gap-0',
            bodyClassName
          )}
        >
          <DataTableVariantContext.Provider value={variant}>
            <DataTableReflowContext.Provider value={reflow}>
              <DataTableDensityContext.Provider value={resolvedDensity}>
                {children}
              </DataTableDensityContext.Provider>
            </DataTableReflowContext.Provider>
          </DataTableVariantContext.Provider>
        </div>
      </div>
    </div>
  );
}

export interface DataRowProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onKeyDown'> {
  children: React.ReactNode;
  className?: string;
  /**
   * Makes the whole row the click target rather than an inner "View" control.
   * Mouse click, Enter and Space all activate it, and the row gains a focus
   * ring.
   *
   * The row keeps `role="row"` — it does not become a button, because that
   * would cost every screen-reader user the table's structure in order to
   * advertise a shortcut. Row activation is a pointer convenience; keep a real
   * link or button inside the row as the announced path to the same place.
   *
   * Nested interactive elements must stop propagation on their own click and
   * keydown handlers so they do not also fire this.
   */
  onActivate?: () => void;
  /** The summary row of a `filled` table (grey-300). No effect on the default variant. */
  total?: boolean;
}

function DataRow({ className, children, onActivate, onClick, total, ...props }: DataRowProps) {
  const density = React.useContext(DataTableDensityContext);
  const variant = React.useContext(DataTableVariantContext);
  const reflow = React.useContext(DataTableReflowContext);
  const interactive = Boolean(onActivate);

  return (
    <div
      data-slot="data-table-row"
      data-interactive={interactive || undefined}
      data-total={total || undefined}
      role="row"
      tabIndex={interactive ? 0 : undefined}
      onClick={
        interactive
          ? (event) => {
              onClick?.(event);
              if (!event.defaultPrevented) onActivate?.();
            }
          : onClick
      }
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              onActivate?.();
            }
          : undefined
      }
      className={cn(
        dataTableRowVariants({ density, interactive, reflow }),
        variant === 'filled' && FILLED_ROW,
        variant === 'filled' && total && FILLED_TOTAL,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface DataCellProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * The column's name, repeated on the cell. Below `md` the header row is
   * hidden and this renders as a caption line above the value.
   *
   * Set it on scalar cells. Leave it off composite ones — an avatar beside a
   * name, a row of action buttons — which carry their own layout and read
   * fine without a caption.
   */
  label?: string;
  children?: React.ReactNode;
}

/**
 * One cell.
 *
 * A row will render whatever children it is given, and a plain
 * `<span data-label="Role">` gets the same mobile caption, so this is optional.
 * It is the shape to prefer for new code: it carries `role="cell"`, which a
 * bare `<span>` does not, and it spells the label as a prop rather than a raw
 * attribute.
 */
function DataCell({ label, className, children, ...props }: DataCellProps) {
  return (
    <div
      data-slot="data-table-cell"
      data-label={label}
      role="cell"
      className={cn('min-w-0', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export {
  DataTable,
  DataRow,
  DataCell,
  dataTableVariants,
  dataTableRowVariants,
  dataTableHeaderVariants,
};

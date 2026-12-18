'use client';

import * as React from 'react';

import { cn } from '#/lib/utils';
import { useLinkComponent } from '#/components/ui/link-context';

import { useSourceChain } from '#/components/ui/entity-asset-image';

import { FallbackState, type FallbackReason } from './fallback-state';

/**
 * The crest cell: walks the team's candidate addresses and shows the empty
 * square only when every one of them has missed. See `crestSources`.
 */
function TeamCrest({ team, small }: { team: CompetitionStandingsTeam; small?: boolean }) {
  const sources = React.useMemo(() => {
    const list = [...(team.crestSources ?? [])];
    if (team.crestUrl && !list.includes(team.crestUrl)) list.push(team.crestUrl);
    return list;
  }, [team.crestSources, team.crestUrl]);
  const { src, onError, imgRef } = useSourceChain(sources);

  if (!src) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          small ? 'size-3' : 'size-5',
          'shrink-0 rounded-[3px] border border-white/10 bg-white/[0.04]'
        )}
      />
    );
  }
  return (
    <img
      key={src}
      src={src}
      alt=""
      loading="lazy"
      ref={imgRef}
      onError={onError}
      className={cn(small ? 'size-3' : 'size-5', 'shrink-0 object-contain')}
    />
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * CompetitionStandingsTable (Entity page — Competition "Standings" tab)
 *
 * A league table. One row per team with the standard
 * Played / Won / Drawn / Lost / Goals-For / Goals-Against / Goal-Difference /
 * Points columns, an optional recent-form string, an optional team crest, and
 * an optional highlighted row for the entity being viewed.
 *
 * Promoted from the platform-local `CompetitionStandingsTable`
 * (`platform/app/components/entity/entity-tabs.tsx`) into the design system so
 * any consumer renders the same canonical shape. The platform keeps its own
 * proto/REST → props mapping; this component is purely presentational.
 *
 * Accessible by default: a real `<table>` with a `<caption>`, scoped column
 * headers (`<th scope="col">`), and a row header per team
 * (`<th scope="row">`). Numeric columns expose a terse `<abbr>` so the
 * single-letter headers (P, W, D, …) are announced in full.
 *
 * Honest by default: with no rows (`state="empty"` or an empty `rows` array)
 * the component renders a tight `FallbackState` rather than an empty table —
 * the same pattern `RatingSummary` / `TeamStatsComparison` use.
 *
 * Router-agnostic: when a team carries an `href` the name links via the
 * `useLinkComponent` context (defaults to `<a>`). Render-only otherwise.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface CompetitionStandingsTeam {
  /** Stable identifier — matched against `highlightTeamId` to highlight a row. */
  id?: string;
  /** Team display name. */
  name: string;
  /** Optional crest image URL, rendered beside the name. */
  crestUrl?: string;
  /**
   * Ordered crest addresses to try, from `entityAssetCandidates` — BTL's own
   * art first, then the mirrored provider layer, then whatever last resort the
   * caller appends (a national team's country flag). Each miss advances to the
   * next; the empty square shows only once every address has 404ed.
   *
   * Preferred over `crestUrl`, which cannot express a fallback and so renders
   * the empty square whenever the one address it holds happens to be the layer
   * that does not exist. `crestUrl` is kept for callers that hold a single
   * known-good URL and is used as the tail of the chain when both are given.
   */
  crestSources?: readonly string[];
  /** Optional route to the team page. When set, the name becomes a link. */
  href?: string;
}

export interface CompetitionStandingsRow {
  /** League position. */
  rank: number;
  team: CompetitionStandingsTeam;
  /** Matches played. */
  played: number;
  /** Matches won. */
  won: number;
  /** Matches drawn. */
  drawn: number;
  /** Matches lost. */
  lost: number;
  /** Goals scored. */
  goalsFor: number;
  /** Goals conceded. */
  goalsAgainst: number;
  /** Goal difference (already computed by the caller). */
  goalDifference: number;
  /** Points. */
  points: number;
  /**
   * Optional recent form, most recent last, as a compact string of result
   * letters, e.g. "WWDLW". Rendered as coloured pips when present.
   */
  form?: string;
}

/**
 * A qualification / relegation band. Renders a small coloured dot before the rank
 * of every row in `[fromRank, toRank]` (inclusive, 1-based) plus a legend entry.
 * Opt-in: the consumer decides the zones for the competition (they differ per
 * league and season), so the table never invents them.
 */
export interface CompetitionStandingsZone {
  /** First rank in the band (1-based, inclusive). */
  fromRank: number;
  /** Last rank in the band (1-based, inclusive). */
  toRank: number;
  /** Visual tone of the dot + legend swatch. */
  tone: 'champions' | 'europa' | 'conference' | 'promotion' | 'relegation';
  /** Legend label, e.g. "Champions League". */
  label: string;
}

export interface CompetitionStandingsTableProps {
  /** Standings rows, in table order (rank ascending). Empty renders the fallback. */
  rows: readonly CompetitionStandingsRow[];
  /** When set, the row whose `team.id` matches is visually highlighted. */
  highlightTeamId?: string;
  /** Accessible table caption. Defaults to "League standings". */
  caption?: string;
  /**
   * Render mode. `ready` shows the table; `empty` shows the fallback only;
   * `loading` shows skeleton rows. When `rows` is empty the component renders
   * the fallback regardless of `state`.
   */
  state?: 'ready' | 'empty' | 'loading';
  /** Fallback override (used when empty). Defaults to `NO_DATA_FOR_SEASON`. */
  fallbackReason?: FallbackReason;
  /**
   * Compact mode for narrow panels (e.g. the Arena Office): drops the GF/GA
   * columns (keeping # · Team · P W D L · GD · Pts) and shrinks the type. Keeps
   * a smaller min-width (440px) so the table scrolls horizontally in a narrow
   * panel instead of squeezing/truncating the team names.
   */
  compact?: boolean;
  /**
   * `summary` is the Arena league panel's table (Figma 3395:25671): Club, Pld
   * and Pts only, no header fill or card chrome, 12px type, rows of rank, 12px
   * crest and name. Never scrolls sideways. Zones and form are not drawn.
   */
  variant?: 'table' | 'summary';
  /**
   * Optional qualification / relegation bands. When provided, each row in a
   * band's rank range gets a coloured dot before its rank and a legend renders below
   * the table. Omitted entirely when absent (the table never guesses zones).
   * Suppressed in `compact` mode where horizontal room is tight.
   */
  zones?: readonly CompetitionStandingsZone[];
  className?: string;
}

interface NumericColumn {
  key: 'played' | 'won' | 'drawn' | 'lost' | 'goalsFor' | 'goalsAgainst';
  short: string;
  full: string;
}

const NUMERIC_COLUMNS: readonly NumericColumn[] = [
  { key: 'played', short: 'P', full: 'Played' },
  { key: 'won', short: 'W', full: 'Won' },
  { key: 'drawn', short: 'D', full: 'Drawn' },
  { key: 'lost', short: 'L', full: 'Lost' },
  { key: 'goalsFor', short: 'GF', full: 'Goals for' },
  { key: 'goalsAgainst', short: 'GA', full: 'Goals against' },
];

const SKELETON_ROWS = 6;

export function CompetitionStandingsTable({
  rows,
  highlightTeamId,
  caption = 'League standings',
  state = 'ready',
  fallbackReason,
  compact = false,
  variant = 'table',
  zones,
  className,
}: CompetitionStandingsTableProps) {
  const Link = useLinkComponent();
  if (variant === 'summary' && state === 'ready' && rows.length > 0) {
    return (
      <SummaryStandings
        rows={rows}
        highlightTeamId={highlightTeamId}
        caption={caption}
        className={className}
        Link={Link}
      />
    );
  }
  const wrapper = cn(
    'overflow-hidden rounded-[4px] border border-white/10 bg-[var(--color-grey-200)]',
    className
  );
  const showForm = rows.some((row) => Boolean(row.form));
  // Zones are a wide-table affordance; the compact Office panel has no room for
  // the dot + legend, so they only apply outside compact mode.
  const activeZones = !compact && zones && zones.length > 0 ? zones : undefined;
  // Compact drops the goals-for / goals-against columns so the panel only has
  // to fit # · Team · P W D L · GD · Pts.
  const numericColumns = compact
    ? NUMERIC_COLUMNS.filter((col) => col.key !== 'goalsFor' && col.key !== 'goalsAgainst')
    : NUMERIC_COLUMNS;

  if (state === 'loading') {
    return (
      <div data-slot="competition-standings-table" data-state="loading" className={wrapper}>
        <div className="flex flex-col">
          {Array.from({ length: SKELETON_ROWS }).map((_, idx) => (
            <div
              key={`competition-standings-skeleton-${idx}`}
              className="flex items-center gap-3 border-b border-white/[0.06] px-3 py-3 last:border-b-0"
            >
              <div className="size-5 shrink-0 animate-pulse rounded-sm bg-white/[0.04]" />
              <div className="h-4 flex-1 animate-pulse rounded-sm bg-white/[0.04]" />
              <div className="h-4 w-24 shrink-0 animate-pulse rounded-sm bg-white/[0.04]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (state === 'empty' || rows.length === 0) {
    return (
      <div data-slot="competition-standings-table" data-state="empty" className={wrapper}>
        <div className="px-5 py-4">
          <FallbackState reason={fallbackReason ?? 'NO_DATA_FOR_SEASON'} />
        </div>
      </div>
    );
  }

  return (
    <div data-slot="competition-standings-table" data-state="ready" className={wrapper}>
      {/* Inner scroller — kept separate from the rounded `overflow-hidden`
          wrapper so the horizontal scroll isn't clipped (twMerge would drop a
          sibling `overflow-x-auto` against the wrapper's `overflow-hidden`). */}
      <div className="overflow-x-auto">
        <table
          className={cn(
            'w-full border-collapse text-white/85',
            compact ? 'min-w-[440px] text-xs' : 'min-w-[520px] text-sm'
          )}
        >
          <caption className="sr-only">{caption}</caption>
          <thead
            className={cn(
              'bg-white/[0.04] text-white/55',
              compact ? 'text-[11px]' : 'text-xs'
            )}
          >
            <tr>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                <abbr title="Position" className="no-underline">
                  #
                </abbr>
              </th>
              <th scope="col" className="px-2 py-2 text-left font-medium">
                Team
              </th>
              {numericColumns.map((col) => (
                <th key={col.key} scope="col" className="px-2 py-2 text-right font-medium">
                  <abbr title={col.full} className="no-underline">
                    {col.short}
                  </abbr>
                </th>
              ))}
              <th scope="col" className="px-2 py-2 text-right font-medium text-white/70">
                <abbr title="Goal difference" className="no-underline">
                  GD
                </abbr>
              </th>
              <th scope="col" className="px-2 py-2 text-right font-semibold text-white/80">
                <abbr title="Points" className="no-underline">
                  Pts
                </abbr>
              </th>
              {showForm ? (
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Form
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <StandingsRowItem
                key={row.team.id ?? `rank-${row.rank}`}
                row={row}
                zebra={idx % 2 === 1}
                highlighted={isHighlighted(row, highlightTeamId)}
                zone={zoneForRank(activeZones, row.rank)}
                showForm={showForm}
                numericColumns={numericColumns}
                Link={Link}
              />
            ))}
          </tbody>
        </table>
      </div>
      {activeZones ? <StandingsLegend zones={activeZones} /> : null}
    </div>
  );
}

const ZONE_DOT_CLASS: Record<CompetitionStandingsZone['tone'], string> = {
  champions: 'bg-[var(--color-status-done)]',
  europa: 'bg-[var(--color-blue-100,#4c8dff)]',
  conference: 'bg-[var(--color-teal-100,#2dd4bf)]',
  promotion: 'bg-[var(--color-status-done)]',
  relegation: 'bg-[var(--color-red-100)]',
};

function zoneForRank(
  zones: readonly CompetitionStandingsZone[] | undefined,
  rank: number
): CompetitionStandingsZone | undefined {
  if (!zones) return undefined;
  return zones.find((zone) => rank >= zone.fromRank && rank <= zone.toRank);
}

function StandingsLegend({ zones }: { zones: readonly CompetitionStandingsZone[] }) {
  // De-duplicate by tone+label so two ranges that share a meaning (rare) show
  // once. Order follows the supplied array (consumer orders by importance).
  const seen = new Set<string>();
  const items = zones.filter((zone) => {
    const key = `${zone.tone}:${zone.label}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return (
    <ul
      data-slot="competition-standings-legend"
      className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/[0.06] px-3 py-2.5 text-[11px] text-white/55"
    >
      {items.map((zone) => (
        <li key={`${zone.tone}:${zone.label}`} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            data-slot="competition-standings-legend-dot"
            className={cn('size-1.5 shrink-0 rounded-full', ZONE_DOT_CLASS[zone.tone])}
          />
          {zone.label}
        </li>
      ))}
    </ul>
  );
}

function isHighlighted(row: CompetitionStandingsRow, highlightTeamId?: string): boolean {
  return Boolean(highlightTeamId) && row.team.id === highlightTeamId;
}

interface StandingsRowItemProps {
  row: CompetitionStandingsRow;
  zebra: boolean;
  highlighted: boolean;
  zone?: CompetitionStandingsZone;
  showForm: boolean;
  numericColumns: readonly NumericColumn[];
  Link: ReturnType<typeof useLinkComponent>;
}

function StandingsRowItem({
  row,
  zebra,
  highlighted,
  zone,
  showForm,
  numericColumns,
  Link,
}: StandingsRowItemProps) {
  const numericCell = 'px-2 py-2 text-right tabular-nums';
  const gd = Math.round(row.goalDifference);
  return (
    <tr
      data-slot="competition-standings-row"
      data-highlighted={highlighted || undefined}
      data-zone={zone?.tone}
      aria-current={highlighted ? 'true' : undefined}
      className={cn(
        'border-t border-white/[0.06] transition-colors',
        // Zebra is the base; hover lifts it; the active team wins over both.
        zebra ? 'bg-white/[0.015]' : 'bg-transparent',
        'hover:bg-white/[0.045]',
        highlighted && 'bg-[var(--color-red-100)]/12 hover:bg-[var(--color-red-100)]/15'
      )}
    >
      <td className="py-2 pr-2 pl-3 text-right tabular-nums text-white/65">
        {/* Zone marker: a 6px dot before the rank, in the zone's colour, only
            when a zone matches. The legend below uses the same dots. The
            highlighted row is a tint only and draws no mark of its own. The
            zone name is read out for assistive tech, since colour alone is not
            enough. */}
        <span className="inline-flex items-center justify-end gap-1.5">
          {zone ? (
            <span
              aria-hidden="true"
              data-slot="competition-standings-zone-dot"
              className={cn('size-1.5 shrink-0 rounded-full', ZONE_DOT_CLASS[zone.tone])}
            />
          ) : null}
          {row.rank}
          {zone ? <span className="sr-only">, {zone.label}</span> : null}
        </span>
      </td>
      <th scope="row" className="px-2 py-2 text-left font-medium">
        <span className="flex min-w-0 items-center gap-2.5">
          <TeamCrest team={row.team} />
          {row.team.href ? (
            <Link
              href={row.team.href}
              className="min-w-0 truncate text-white transition-colors hover:text-[var(--color-red-100)]"
            >
              {row.team.name}
            </Link>
          ) : (
            <span className="min-w-0 truncate text-white">{row.team.name}</span>
          )}
        </span>
      </th>
      {numericColumns.map((col) => (
        <td key={col.key} className={cn(numericCell, 'text-white/70')}>
          {row[col.key]}
        </td>
      ))}
      <td
        className={cn(
          numericCell,
          gd > 0 ? 'text-[var(--color-status-done)]' : gd < 0 ? 'text-white/45' : 'text-white/70'
        )}
      >
        {formatGoalDifference(row.goalDifference)}
      </td>
      <td className={cn(numericCell, 'text-[15px] font-bold text-white')}>{row.points}</td>
      {showForm ? (
        <td className="px-2 py-2 text-left">{row.form ? <FormPips form={row.form} /> : null}</td>
      ) : null}
    </tr>
  );
}

function FormPips({ form }: { form: string }) {
  const results = form.trim().toUpperCase().split('').filter(Boolean);
  if (results.length === 0) return null;
  return (
    <span data-slot="competition-standings-form" className="inline-flex items-center gap-1">
      {results.map((result, idx) => (
        <span
          key={`form-${idx}`}
          aria-hidden="true"
          title={formResultLabel(result)}
          className={cn(
            'inline-flex size-4 items-center justify-center rounded-sm text-[9px] font-bold',
            formResultClass(result)
          )}
        >
          {result}
        </span>
      ))}
      <span className="sr-only">Recent form: {results.map(formResultLabel).join(', ')}</span>
    </span>
  );
}

function formResultClass(result: string): string {
  switch (result) {
    case 'W':
      return 'bg-[var(--color-status-done)]/20 text-[var(--color-status-done)]';
    case 'L':
      return 'bg-[var(--color-red-100)]/20 text-[var(--color-red-100)]';
    case 'D':
      return 'bg-white/10 text-white/70';
    default:
      return 'bg-white/[0.06] text-white/50';
  }
}

function formResultLabel(result: string): string {
  switch (result) {
    case 'W':
      return 'Win';
    case 'L':
      return 'Loss';
    case 'D':
      return 'Draw';
    default:
      return result;
  }
}

function formatGoalDifference(diff: number): string {
  if (!Number.isFinite(diff)) return '—';
  const rounded = Math.round(diff);
  return rounded > 0 ? `+${rounded}` : String(rounded);
}

function SummaryStandings({
  rows,
  highlightTeamId,
  caption,
  className,
  Link,
}: {
  rows: readonly CompetitionStandingsRow[];
  highlightTeamId?: string;
  caption: string;
  className?: string;
  Link: ReturnType<typeof useLinkComponent>;
}) {
  return (
    <div
      data-slot="competition-standings-table"
      data-state="ready"
      data-variant="summary"
      className={cn('flex flex-col gap-3', className)}
    >
      <table className="w-full border-collapse text-xs tracking-[-0.36px] text-white">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-[var(--color-entity-muted)]">
            <th scope="col" className="px-2 pb-3 text-left font-normal">
              Club
            </th>
            <th scope="col" className="w-9 px-1 pb-3 text-center font-normal">
              <abbr title="Played" className="no-underline">
                Pld
              </abbr>
            </th>
            <th scope="col" className="w-9 px-1 pb-3 text-center font-normal text-white">
              <abbr title="Points" className="no-underline">
                Pts
              </abbr>
            </th>
          </tr>
        </thead>
        <tbody className="border-y border-white/5">
          {rows.map((row) => {
            const highlighted = isHighlighted(row, highlightTeamId);
            return (
              <tr
                key={row.team.id ?? `rank-${row.rank}`}
                data-slot="competition-standings-row"
                data-highlighted={highlighted || undefined}
                aria-current={highlighted ? 'true' : undefined}
                className={cn(
                  'border-b border-white/5 last:border-b-0',
                  highlighted && 'bg-[var(--color-red-100)]/12'
                )}
              >
                <th scope="row" className="px-2 py-3 text-left font-normal">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="w-4 shrink-0 tabular-nums">{row.rank}</span>
                    <TeamCrest team={row.team} small />
                    {row.team.href ? (
                      <Link
                        href={row.team.href}
                        className="min-w-0 truncate hover:text-white/80 [touch-action:manipulation] [@media(pointer:coarse)]:-my-[14px] [@media(pointer:coarse)]:py-[14px]"
                      >
                        {row.team.name}
                      </Link>
                    ) : (
                      <span className="min-w-0 truncate">{row.team.name}</span>
                    )}
                  </span>
                </th>
                <td className="px-1 py-3 text-center tabular-nums text-[var(--color-entity-muted)]">
                  {row.played}
                </td>
                <td className="px-1 py-3 text-center tabular-nums">{row.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

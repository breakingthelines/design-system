'use client';

import * as React from 'react';
import { imageChain, useSourceChain } from '#/components/ui/entity-asset-image';
import { useLinkComponent } from '#/components/ui/link-context';
import { cn } from '#/lib/utils';

import { FixtureFilterBar, type FixtureFilter } from './fixture-row';
import type { G5FixtureSide } from './types';

/* ─────────────────────────────────────────────────────────────────────────────
 * MatchRow + MatchList: the one match listing (Gab's stacked card, Figma
 * Thoughts 3414:27111, with the Player Page "Next Matches" 3808:9194 for the
 * upcoming state).
 *
 * MatchRow is a small card per match:
 *
 *   ┌──────────────────────────────────────────────┐
 *   │ Premier League · Emirates Stadium        85' │  top line (grey) + status
 *   │ ◉ Arsenal                                  2 │  one line per team; the
 *   │ ◉ Chelsea                                  1 │  right column holds the
 *   └──────────────────────────────────────────────┘  scores, or date over time
 *
 * The top line is "Competition · Stadium". Each part links on its own (the
 * competition page, the home team's page) above a full-card link to the match,
 * so the card never nests one anchor in another.
 *
 * States (owner-approved 2026-12-14): upcoming (date over 24-hour time, no
 * status word), live (white minute, red in stoppage time), half time ("HT" in
 * white), finished ("FT" / "AET" in grey), penalties (score stays level, the
 * winner's name bold, "4-3 pens" under the scores), postponed / cancelled /
 * abandoned / suspended (muted card, old date and time struck through, the word
 * on the right), unresolved team ("TBC" with an empty dashed crest), loading
 * (`MatchRowSkeleton`, same height) and empty (`MatchList` `emptyLine`).
 *
 * Render-only. Date and time strings come in already formatted for the
 * viewer's time zone; `formatMatchDate` / `formatMatchTime` below are the one
 * formatter for them.
 * ──────────────────────────────────────────────────────────────────────────── */

export type MatchRowState =
  | 'upcoming'
  | 'live'
  | 'halftime'
  | 'finished'
  | 'postponed'
  | 'cancelled'
  | 'abandoned'
  | 'suspended';

export interface MatchRowLink {
  label: string;
  href?: string;
}

export interface MatchRowSide extends G5FixtureSide {
  /** The team is not decided yet (a draw or an earlier tie): "TBC", dashed crest. */
  tbc?: boolean;
}

export interface MatchRowData {
  /** Stable id (React key). */
  id: string;
  state: MatchRowState;
  home: MatchRowSide;
  away: MatchRowSide;
  /** Left of the top line. Links to the competition page. */
  competition?: MatchRowLink;
  /** Right of the competition. Links to the home team's page. */
  venue?: MatchRowLink;
  /**
   * The status on the right of the top line. Live: the minute ("85'", "90+2'").
   * Finished: "FT" or "AET". Other states have a fixed word and ignore it.
   */
  statusLabel?: string;
  /** Red minute (stoppage time). Derived from a "+" in the label when unset. */
  lateLive?: boolean;
  scoreHome?: number;
  scoreAway?: number;
  /** A shootout, home first. The winner's name goes bold. */
  penalties?: { home: number; away: number };
  /** Kickoff date as shown: "Today", "8 Nov". */
  dateLabel?: string;
  /** Kickoff time as shown, 24-hour: "15:00". */
  timeLabel?: string;
  /** The match page. */
  href?: string;
  /**
   * A team's own page (a club's Matches tab): the finished card's status slot
   * shows the result as a letter (W green, D grey, L red) and the kickoff date
   * moves to the front of the top line. Unset everywhere else.
   */
  resultTone?: MatchRowResultTone;
  /**
   * The team to set in bold, for a followed or in-context club. The name only,
   * no other styling. Independent of the winner, who is semibold.
   */
  emphasis?: 'home' | 'away';
}

export type MatchRowResultTone = 'win' | 'draw' | 'loss';

const RESULT_LETTER: Record<MatchRowResultTone, string> = { win: 'W', draw: 'D', loss: 'L' };
const RESULT_CLASS: Record<MatchRowResultTone, string> = {
  win: 'text-[var(--color-rating-good)]',
  draw: 'text-[var(--color-grey-500)]',
  loss: 'text-[var(--color-red-100)]',
};

export interface MatchRowProps {
  data: MatchRowData;
  /**
   * A history list (results, past meetings): a finished card shows its date
   * where "FT" goes, with "AET" after it when play went on ("8 Nov, AET").
   */
  datedResult?: boolean;
  /** Optional slot under the team lines (a pick control, a count). */
  trailing?: React.ReactNode;
  className?: string;
}

const STATE_WORD: Partial<Record<MatchRowState, string>> = {
  halftime: 'HT',
  postponed: 'Postponed',
  cancelled: 'Cancelled',
  abandoned: 'Abandoned',
  suspended: 'Suspended',
};

function isOffState(state: MatchRowState): boolean {
  return (
    state === 'postponed' || state === 'cancelled' || state === 'abandoned' || state === 'suspended'
  );
}

function hasScores(data: MatchRowData): boolean {
  return (
    (data.state === 'live' || data.state === 'halftime' || data.state === 'finished') &&
    Number.isFinite(data.scoreHome) &&
    Number.isFinite(data.scoreAway)
  );
}

/** The word or minute on the right of the top line; empty for upcoming. */
export function matchRowStatusText(
  data: Pick<MatchRowData, 'state' | 'statusLabel' | 'dateLabel' | 'resultTone'>,
  datedResult = false
): string {
  if (data.state === 'upcoming') return '';
  if (data.state === 'live') return data.statusLabel?.trim() || 'Live';
  if (data.state === 'finished' && data.resultTone) return RESULT_LETTER[data.resultTone];
  if (data.state === 'finished') {
    const label = data.statusLabel?.trim() || 'FT';
    if (!datedResult || !data.dateLabel) return label;
    return label === 'FT' ? data.dateLabel : `${data.dateLabel}, ${label}`;
  }
  return STATE_WORD[data.state] ?? '';
}

/** The shootout winner, or undefined without a decided shootout. */
export function matchRowShootoutWinner(
  data: Pick<MatchRowData, 'penalties'>
): 'home' | 'away' | undefined {
  const pens = data.penalties;
  if (!pens || pens.home === pens.away) return undefined;
  return pens.home > pens.away ? 'home' : 'away';
}

function sideName(side: MatchRowSide): string {
  return side.tbc ? 'TBC' : side.label;
}

/** One plain sentence for the card's link, read by screen readers. */
export function matchRowAccessibleLabel(data: MatchRowData, datedResult = false): string {
  const home = sideName(data.home);
  const away = sideName(data.away);
  const status = matchRowStatusText(data, datedResult);
  if (hasScores(data)) {
    const base = `${home} ${data.scoreHome}, ${away} ${data.scoreAway}`;
    const outcome = data.resultTone ? `, ${data.resultTone}` : '';
    const pens = data.penalties
      ? `, ${data.penalties.home}-${data.penalties.away} on penalties`
      : '';
    if (data.resultTone) {
      return [`${base}${pens}${outcome}`, data.dateLabel].filter(Boolean).join(', ');
    }
    return `${base}${pens}${status ? `, ${status}` : ''}`;
  }
  const when = [data.dateLabel, data.timeLabel].filter(Boolean).join(' ');
  const parts = [`${home} v ${away}`];
  if (when) parts.push(when);
  if (status) parts.push(status);
  return parts.join(', ');
}

export function MatchRow({ data, datedResult = false, trailing, className }: MatchRowProps) {
  const Link = useLinkComponent();
  const off = isOffState(data.state);
  const status = matchRowStatusText(data, datedResult);
  const late = data.state === 'live' && (data.lateLive ?? Boolean(data.statusLabel?.includes('+')));
  const showScores = hasScores(data);
  const winner = showScores ? matchRowShootoutWinner(data) : undefined;
  const tone = data.state === 'finished' ? data.resultTone : undefined;
  const topDate = tone ? data.dateLabel : undefined;
  const hasTop = Boolean(data.competition || data.venue || topDate);

  return (
    <div
      data-slot="match-row"
      data-state={data.state}
      className={cn(
        'group/match-row relative flex w-full flex-col gap-3 rounded-[4px] px-4 py-3',
        'border border-white/[0.05] bg-gradient-to-r from-[rgba(25,25,25,0.5)] to-[rgba(38,37,37,0.5)]',
        'text-[12px] leading-4 tracking-[-0.36px] text-white',
        data.href &&
          'transition-colors duration-150 hover:border-white/[0.12] focus-within:border-white/20',
        off && 'text-[var(--color-grey-500)]',
        className
      )}
    >
      {data.href ? (
        <Link
          href={data.href}
          data-slot="match-row-link"
          aria-label={matchRowAccessibleLabel(data, datedResult)}
          className="absolute inset-0 rounded-[4px] focus-visible:outline-none"
        />
      ) : null}

      {/* The top line keeps its height while the competition and stadium names
          load, so the card does not grow when they arrive. */}
      <div
        data-slot="match-row-top"
        className="flex min-h-4 min-w-0 items-center justify-between gap-3"
      >
        <p data-slot="match-row-context" className="min-w-0 truncate text-[var(--color-grey-500)]">
          {hasTop ? (
            <MatchRowContext date={topDate} competition={data.competition} venue={data.venue} />
          ) : null}
        </p>
        {status ? (
          <span
            data-slot="match-row-status"
            data-late={late || undefined}
            data-result={tone}
            className={cn(
              'shrink-0 whitespace-nowrap tabular-nums',
              tone
                ? cn('font-semibold', RESULT_CLASS[tone])
                : data.state === 'live' || data.state === 'halftime'
                  ? late
                    ? 'text-[var(--color-red-100)]'
                    : 'text-white'
                  : 'text-[var(--color-grey-500)]'
            )}
          >
            {status}
          </span>
        ) : null}
      </div>

      <div
        data-slot="match-row-teams"
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2"
      >
        <MatchRowTeam
          side={data.home}
          bold={winner === 'home'}
          emphasised={data.emphasis === 'home'}
          muted={off}
        />
        <MatchRowValue
          slot="home"
          value={showScores ? String(data.scoreHome) : data.dateLabel}
          tone={showScores ? 'score' : 'date'}
          struck={off}
        />
        <MatchRowTeam
          side={data.away}
          bold={winner === 'away'}
          emphasised={data.emphasis === 'away'}
          muted={off}
        />
        <MatchRowValue
          slot="away"
          value={showScores ? String(data.scoreAway) : data.timeLabel}
          tone={showScores ? 'score' : 'time'}
          struck={off}
        />
        {showScores && data.penalties ? (
          <span
            data-slot="match-row-penalties"
            className="col-span-2 -mt-1 text-right text-[var(--color-grey-500)] tabular-nums"
          >
            {data.penalties.home}-{data.penalties.away} pens
          </span>
        ) : null}
      </div>

      {trailing ? (
        <div data-slot="match-row-trailing" className="relative z-[1]">
          {trailing}
        </div>
      ) : null}
    </div>
  );
}

function MatchRowContext({
  date,
  competition,
  venue,
}: {
  date?: string;
  competition?: MatchRowLink;
  venue?: MatchRowLink;
}) {
  const parts = [competition, venue].filter((part): part is MatchRowLink => Boolean(part?.label));
  return (
    <>
      {date ? <span data-slot="match-row-date">{date}</span> : null}
      {parts.map((part, index) => (
        <React.Fragment key={`${index}-${part.label}`}>
          {index > 0 || date ? ' · ' : null}
          <MatchRowContextPart part={part} slot={part === competition ? 'competition' : 'venue'} />
        </React.Fragment>
      ))}
    </>
  );
}

function MatchRowContextPart({ part, slot }: { part: MatchRowLink; slot: string }) {
  const Link = useLinkComponent();
  if (!part.href) {
    return <span data-slot={`match-row-${slot}`}>{part.label}</span>;
  }
  return (
    <Link
      href={part.href}
      data-slot={`match-row-${slot}`}
      className="relative z-[1] transition-colors duration-150 hover:text-white focus-visible:text-white focus-visible:outline-none"
    >
      {part.label}
    </Link>
  );
}

function MatchRowTeam({
  side,
  bold,
  emphasised,
  muted,
}: {
  side: MatchRowSide;
  bold: boolean;
  emphasised: boolean;
  muted: boolean;
}) {
  return (
    <span
      data-slot="match-row-team"
      data-tbc={side.tbc || undefined}
      data-winner={bold || undefined}
      data-emphasis={emphasised || undefined}
      className={cn(
        'flex min-w-0 items-center gap-2',
        side.tbc || muted ? 'text-[var(--color-grey-500)]' : 'text-white',
        bold && 'font-semibold',
        emphasised && 'font-bold'
      )}
    >
      <MatchRowCrest side={side} muted={muted} />
      <span className="min-w-0 truncate">{sideName(side)}</span>
    </span>
  );
}

function MatchRowValue({
  slot,
  value,
  tone,
  struck,
}: {
  slot: 'home' | 'away';
  value?: string;
  tone: 'score' | 'date' | 'time';
  struck: boolean;
}) {
  return (
    <span
      data-slot={`match-row-${slot}-value`}
      data-tone={tone}
      className={cn(
        'text-right whitespace-nowrap tabular-nums',
        tone === 'time' || struck ? 'text-[var(--color-grey-500)]' : 'text-white',
        struck && 'line-through'
      )}
    >
      {value ?? ''}
    </span>
  );
}

function MatchRowCrest({ side, muted }: { side: MatchRowSide; muted: boolean }) {
  const { src, onError, imgRef } = useSourceChain(
    side.tbc ? [] : imageChain(side.imageSources, side.imageUrl)
  );
  if (side.tbc) {
    return (
      <span
        data-slot="match-row-crest"
        data-empty="true"
        aria-hidden="true"
        className="inline-block size-3 shrink-0 rounded-full border border-dashed border-[var(--color-grey-500)]"
      />
    );
  }
  return (
    <span
      data-slot="match-row-crest"
      aria-hidden="true"
      style={src ? undefined : { backgroundColor: side.accentColor ?? 'var(--color-grey-300)' }}
      className={cn(
        'relative inline-flex size-3 shrink-0 overflow-hidden rounded-full',
        muted && 'opacity-50'
      )}
    >
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          ref={imgRef}
          onError={onError}
          className="absolute inset-0 size-full object-contain"
        />
      ) : null}
    </span>
  );
}

/** A loading card with the same lines and height as a MatchRow. */
export function MatchRowSkeleton({ className }: { className?: string }) {
  return (
    <div
      data-slot="match-row-skeleton"
      aria-hidden="true"
      className={cn(
        'flex w-full flex-col gap-3 rounded-[4px] px-4 py-3',
        'border border-white/[0.05] bg-gradient-to-r from-[rgba(25,25,25,0.5)] to-[rgba(38,37,37,0.5)]',
        className
      )}
    >
      <span className="flex h-4 items-center">
        <span className="h-2.5 w-3/5 animate-pulse rounded-[2px] bg-white/[0.07] motion-reduce:animate-none" />
      </span>
      <span className="flex flex-col gap-2">
        <span className="flex h-4 items-center">
          <span className="h-2.5 w-2/5 animate-pulse rounded-[2px] bg-white/[0.07] motion-reduce:animate-none" />
        </span>
        <span className="flex h-4 items-center">
          <span className="h-2.5 w-1/2 animate-pulse rounded-[2px] bg-white/[0.07] motion-reduce:animate-none" />
        </span>
      </span>
    </div>
  );
}

// ─── MatchList ───────────────────────────────────────────────────────────────

export interface MatchListGroup {
  id: string;
  /** Group heading ("Today", "Round 15"). */
  label: string;
  matches: readonly MatchRowData[];
}

export interface MatchListProps {
  /** Flat list. Ignored when `groups` is set. */
  matches?: readonly MatchRowData[];
  /** Headed groups (a date, a round). */
  groups?: readonly MatchListGroup[];
  /** Header title ("What is Happening"). Omit for a bare list. */
  title?: string;
  /** "View All" target, shown in the header. */
  viewAllHref?: string;
  viewAllLabel?: string;
  /** Show the All / Live / Results / Upcoming tabs. */
  showFilters?: boolean;
  activeFilter?: FixtureFilter | null;
  onFilterChange?: (filter: FixtureFilter | null) => void;
  /** Cards per row on wide screens. One column on a phone either way. */
  columns?: 1 | 2 | 3;
  /** Render skeleton cards instead of matches. */
  loading?: boolean;
  loadingCount?: number;
  /** The one line shown with no matches ("No live matches. Next kickoff 19 Dec, 12:30."). */
  emptyLine?: string;
  /** `panel`: Gab's rail card around the list. `none`: the list alone. */
  chrome?: 'panel' | 'none';
  /** Caps the list height and scrolls inside it. */
  maxBodyHeight?: string;
  /** Finished cards show their date where "FT" goes (results, past meetings). */
  datedResults?: boolean;
  /** A slot per card (a pick control). */
  renderTrailing?: (match: MatchRowData) => React.ReactNode;
  /** Content after the list (a "More" button). */
  footer?: React.ReactNode;
  className?: string;
}

export const MATCH_LIST_EMPTY_LINE = 'No matches.';

const COLUMN_CLASS: Record<1 | 2 | 3, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
};

export function MatchList({
  matches = [],
  groups,
  title,
  viewAllHref,
  viewAllLabel = 'View All',
  showFilters = false,
  activeFilter = null,
  onFilterChange,
  columns = 1,
  loading = false,
  loadingCount = 3,
  emptyLine = MATCH_LIST_EMPTY_LINE,
  chrome = 'none',
  maxBodyHeight,
  datedResults = false,
  renderTrailing,
  footer,
  className,
}: MatchListProps) {
  const Link = useLinkComponent();
  const visibleGroups = groups?.filter((group) => group.matches.length > 0);
  const isEmpty = !loading && (visibleGroups ? visibleGroups.length === 0 : matches.length === 0);
  const gridClass = cn('grid gap-2', COLUMN_CLASS[columns]);

  const renderCards = (list: readonly MatchRowData[]) =>
    list.map((match) => (
      <MatchRow
        key={match.id}
        data={match}
        datedResult={datedResults}
        trailing={renderTrailing?.(match)}
      />
    ));

  let body: React.ReactNode;
  if (loading) {
    body = (
      <div data-slot="match-list-loading" className={gridClass} aria-busy="true">
        {Array.from({ length: loadingCount }, (_, index) => (
          <MatchRowSkeleton key={index} />
        ))}
      </div>
    );
  } else if (isEmpty) {
    body = (
      <p
        data-slot="match-list-empty"
        className="rounded-[4px] border border-white/[0.05] px-4 py-4 text-center text-[12px] leading-4 tracking-[-0.36px] text-[var(--color-grey-500)]"
      >
        {emptyLine}
      </p>
    );
  } else if (visibleGroups) {
    body = (
      <div data-slot="match-list-groups" className="flex flex-col gap-4">
        {visibleGroups.map((group) => (
          <section key={group.id} data-slot="match-list-group" className="flex flex-col gap-2">
            <h3
              data-slot="match-list-group-label"
              className="text-[12px] leading-4 tracking-[-0.36px] text-white"
            >
              {group.label}
            </h3>
            <div className={gridClass}>{renderCards(group.matches)}</div>
          </section>
        ))}
      </div>
    );
  } else {
    body = (
      <div data-slot="match-list-matches" className={gridClass}>
        {renderCards(matches)}
      </div>
    );
  }

  const hasHeader = Boolean(title || viewAllHref);

  return (
    <section
      data-slot="match-list"
      data-chrome={chrome}
      aria-label={title}
      className={cn(
        'flex w-full min-w-0 flex-col gap-2',
        chrome === 'panel' &&
          'rounded-[4px] border border-[var(--color-grey-300)] bg-[var(--color-grey-200)] p-4 backdrop-blur-[15px]',
        className
      )}
    >
      {hasHeader ? (
        <div
          data-slot="match-list-header"
          className={cn('flex items-center justify-between gap-3', chrome === 'panel' && 'p-2')}
        >
          {title ? (
            <h2
              data-slot="match-list-title"
              className="text-[14px] leading-5 font-semibold tracking-[-0.42px] text-white"
            >
              {title}
            </h2>
          ) : (
            <span />
          )}
          {viewAllHref ? (
            <Link
              href={viewAllHref}
              data-slot="match-list-view-all"
              className="inline-flex shrink-0 items-center gap-1 text-[12px] leading-4 tracking-[-0.36px] text-[var(--color-grey-500)] transition-colors duration-150 hover:text-white focus-visible:text-white focus-visible:outline-none"
            >
              {viewAllLabel}
            </Link>
          ) : null}
        </div>
      ) : null}
      {showFilters ? (
        <FixtureFilterBar
          className={hasHeader ? 'mt-2' : undefined}
          activeFilter={activeFilter}
          onFilterChange={onFilterChange}
        />
      ) : null}
      <div
        data-slot="match-list-body"
        className={cn(maxBodyHeight && 'overflow-y-auto pr-1')}
        style={maxBodyHeight ? { maxHeight: maxBodyHeight } : undefined}
      >
        {body}
      </div>
      {footer}
    </section>
  );
}

// ─── formatting (the one date and time format for match lists) ─────────────

function zonedParts(date: Date, timeZone: string | undefined, options: Intl.DateTimeFormatOptions) {
  const parts = new Intl.DateTimeFormat('en-GB', { ...options, timeZone }).formatToParts(date);
  return (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
}

function dayKey(date: Date, timeZone: string | undefined): string {
  const part = zonedParts(date, timeZone, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function toDate(value: string | number | Date | undefined): Date | undefined {
  if (value === undefined || value === '') return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Kickoff date for a match list: "Today" on the day, else "8 Nov" ("8 Nov
 * 2024" with `year`, for history lists). The parts
 * are read and joined by hand so no runtime's locale join (a stray comma, a
 * different order) can leak in.
 */
export function formatMatchDate(
  value: string | number | Date | undefined,
  options: { timeZone?: string; now?: Date; year?: boolean } = {}
): string | undefined {
  const date = toDate(value);
  if (!date) return undefined;
  const { timeZone, now = new Date(), year = false } = options;
  if (!year && dayKey(date, timeZone) === dayKey(now, timeZone)) return 'Today';
  const part = zonedParts(date, timeZone, { day: 'numeric', month: 'short', year: 'numeric' });
  const month = part('month').replace(/\.$/, '').slice(0, 3);
  return year ? `${part('day')} ${month} ${part('year')}` : `${part('day')} ${month}`;
}

/** Kickoff time, 24-hour: "15:00". */
export function formatMatchTime(
  value: string | number | Date | undefined,
  options: { timeZone?: string } = {}
): string | undefined {
  const date = toDate(value);
  if (!date) return undefined;
  const part = zonedParts(date, options.timeZone, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const hour = part('hour');
  const minute = part('minute');
  if (!hour || !minute) return undefined;
  return `${hour.padStart(2, '0')}:${minute}`;
}

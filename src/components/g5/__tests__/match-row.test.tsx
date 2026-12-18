import { describe, expect, it } from 'vitest';

import {
  matchFinishedLivEve,
  matchHalfTimeAtlSev,
  matchLateLiveManUtdCity,
  matchLiveArsSheff,
  matchPensBayRma,
  matchPostponedIntNap,
  matchTbcArs,
  matchUpcomingCheArs,
} from '../fixtures';
import {
  MatchList,
  MatchRow,
  formatMatchDate,
  formatMatchTime,
  matchRowAccessibleLabel,
  matchRowStatusText,
} from '../match-row';
import { countSlot, getSlotAttr, hasSlot, render, sliceSlot, slotText } from './test-utils';

describe('MatchRow emphasis', () => {
  it('sets only the emphasised team in bold', () => {
    const markup = render(<MatchRow data={{ ...matchFinishedLivEve, emphasis: 'away' }} />);
    expect(markup.match(/data-emphasis="true"/g)?.length).toBe(1);
    expect(markup.match(/font-bold/g)?.length).toBe(1);
  });

  it('has no emphasis by default', () => {
    expect(render(<MatchRow data={matchFinishedLivEve} />)).not.toContain('data-emphasis');
  });

  it('passes through MatchList', () => {
    const markup = render(<MatchList matches={[{ ...matchFinishedLivEve, emphasis: 'home' }]} />);
    expect(markup).toContain('data-emphasis="true"');
  });
});

describe('MatchRow result tone', () => {
  const won = { ...matchFinishedLivEve, dateLabel: '8 Nov', resultTone: 'win' as const };

  it('shows the result letter in the status slot and the date on the top line', () => {
    const markup = render(<MatchRow data={won} />);
    expect(slotText(markup, 'match-row-status')).toBe('W');
    expect(getSlotAttr(markup, 'match-row-status', 'data-result')).toBe('win');
    expect(slotText(markup, 'match-row-context')).toBe('8 Nov · Premier League · Anfield');
  });

  it('marks a draw and a loss', () => {
    expect(
      getSlotAttr(
        render(<MatchRow data={{ ...won, resultTone: 'draw' }} />),
        'match-row-status',
        'data-result'
      )
    ).toBe('draw');
    const lost = render(<MatchRow data={{ ...won, resultTone: 'loss' }} />);
    expect(slotText(lost, 'match-row-status')).toBe('L');
  });

  it('leaves the card as drawn when no tone is set', () => {
    const markup = render(<MatchRow data={{ ...matchFinishedLivEve, dateLabel: '8 Nov' }} />);
    expect(slotText(markup, 'match-row-status')).toBe('FT');
    expect(slotText(markup, 'match-row-context')).toBe('Premier League · Anfield');
  });
});

describe('MatchRow', () => {
  it('shows "Competition · Stadium" with each part linked on its own', () => {
    const markup = render(<MatchRow data={matchLiveArsSheff} />);
    expect(slotText(markup, 'match-row-context')).toBe('Premier League · Emirates Stadium');
    expect(sliceSlot(markup, 'match-row-competition')).toContain(
      'href="/game/football/competition/pl/premier-league"'
    );
    expect(sliceSlot(markup, 'match-row-venue')).toContain(
      'href="/game/football/team/ars/arsenal"'
    );
    // The match link is a sibling overlay, never a wrapper around the other links.
    expect(sliceSlot(markup, 'match-row-link')).not.toContain('match-row-competition');
  });

  it('renders the live minute in white and stoppage time in red', () => {
    const live = render(<MatchRow data={matchLiveArsSheff} />);
    expect(slotText(live, 'match-row-status')).toBe('85&#x27;');
    expect(getSlotAttr(live, 'match-row-status', 'data-late')).toBeUndefined();
    const late = render(<MatchRow data={matchLateLiveManUtdCity} />);
    expect(getSlotAttr(late, 'match-row-status', 'data-late')).toBe('true');
    expect(sliceSlot(late, 'match-row-status')).toContain('text-[var(--color-red-100)]');
  });

  it('shows the two scores in the right column', () => {
    const markup = render(<MatchRow data={matchFinishedLivEve} />);
    expect(slotText(markup, 'match-row-home-value')).toBe('3');
    expect(slotText(markup, 'match-row-away-value')).toBe('1');
    expect(slotText(markup, 'match-row-status')).toBe('FT');
  });

  it('shows date over 24-hour time for an upcoming match, with no status word', () => {
    const markup = render(<MatchRow data={matchUpcomingCheArs} />);
    expect(slotText(markup, 'match-row-home-value')).toBe('19 Dec');
    expect(slotText(markup, 'match-row-away-value')).toBe('15:00');
    expect(hasSlot(markup, 'match-row-status')).toBe(false);
  });

  it('never shows a score for an upcoming match even when one is passed', () => {
    const markup = render(
      <MatchRow data={{ ...matchUpcomingCheArs, scoreHome: 0, scoreAway: 0 }} />
    );
    expect(slotText(markup, 'match-row-home-value')).toBe('19 Dec');
  });

  it('shows HT in white at half time', () => {
    const markup = render(<MatchRow data={matchHalfTimeAtlSev} />);
    expect(slotText(markup, 'match-row-status')).toBe('HT');
    expect(sliceSlot(markup, 'match-row-status')).toContain('text-white');
  });

  it('bolds the shootout winner and puts the shootout score under the scores', () => {
    const markup = render(<MatchRow data={matchPensBayRma} />);
    expect(countSlot(markup, 'match-row-team')).toBe(2);
    expect(markup.match(/data-winner="true"/g)?.length).toBe(1);
    expect(sliceSlot(markup, 'match-row-team')).toContain('data-winner="true"');
    expect(slotText(markup, 'match-row-penalties')).toBe('4-3 pens');
  });

  it('greys a postponed card and strikes through the old date and time', () => {
    const markup = render(<MatchRow data={matchPostponedIntNap} />);
    expect(slotText(markup, 'match-row-status')).toBe('Postponed');
    expect(sliceSlot(markup, 'match-row-home-value')).toContain('line-through');
    expect(sliceSlot(markup, 'match-row-away-value')).toContain('line-through');
  });

  it('shows "TBC" with an empty dashed crest for an unresolved team', () => {
    const markup = render(<MatchRow data={matchTbcArs} />);
    expect(markup).toContain('data-tbc="true"');
    expect(markup).toContain('data-empty="true"');
    expect(markup).toContain('>TBC<');
  });

  it('labels the card link in one plain sentence', () => {
    expect(matchRowAccessibleLabel(matchPensBayRma)).toBe(
      'Bayern Munich 1, Real Madrid 1, 4-3 on penalties, FT'
    );
    expect(matchRowAccessibleLabel(matchUpcomingCheArs)).toBe('Chelsea v Arsenal, 19 Dec 15:00');
    expect(matchRowStatusText({ state: 'cancelled' })).toBe('Cancelled');
  });
});

describe('MatchRow while names load', () => {
  it('keeps the top line height with no competition or stadium yet', () => {
    const markup = render(
      <MatchRow data={{ ...matchUpcomingCheArs, competition: undefined, venue: undefined }} />
    );
    expect(sliceSlot(markup, 'match-row-top')).toContain('min-h-4');
  });
});

describe('MatchRow in a history list', () => {
  it('shows the date where "FT" goes, and keeps "AET" after it', () => {
    const ft = render(
      <MatchRow data={{ ...matchFinishedLivEve, dateLabel: '8 Nov' }} datedResult />
    );
    expect(slotText(ft, 'match-row-status')).toBe('8 Nov');
    const aet = render(
      <MatchRow
        data={{ ...matchFinishedLivEve, statusLabel: 'AET', dateLabel: '8 Nov' }}
        datedResult
      />
    );
    expect(slotText(aet, 'match-row-status')).toBe('8 Nov, AET');
    // Without the flag a finished card keeps Gab's "FT".
    expect(
      slotText(
        render(<MatchRow data={{ ...matchFinishedLivEve, dateLabel: '8 Nov' }} />),
        'match-row-status'
      )
    ).toBe('FT');
  });
});

describe('MatchList', () => {
  it('renders the panel header with View All and one card per match', () => {
    const markup = render(
      <MatchList
        chrome="panel"
        title="What is Happening"
        viewAllHref="/game/football"
        matches={[matchLiveArsSheff, matchFinishedLivEve]}
      />
    );
    expect(slotText(markup, 'match-list-title')).toBe('What is Happening');
    expect(slotText(markup, 'match-list-view-all')).toBe('View All');
    expect(countSlot(markup, 'match-row')).toBe(2);
  });

  it('shows the one empty line when there are no matches', () => {
    const markup = render(<MatchList matches={[]} emptyLine="No live matches." />);
    expect(slotText(markup, 'match-list-empty')).toBe('No live matches.');
    expect(hasSlot(markup, 'match-row')).toBe(false);
  });

  it('shows skeleton cards while loading', () => {
    const markup = render(<MatchList loading loadingCount={2} />);
    expect(countSlot(markup, 'match-row-skeleton')).toBe(2);
    expect(hasSlot(markup, 'match-list-empty')).toBe(false);
  });

  it('drops empty groups and heads the rest', () => {
    const markup = render(
      <MatchList
        groups={[
          { id: 'a', label: 'Today', matches: [matchLiveArsSheff] },
          { id: 'b', label: 'Tomorrow', matches: [] },
        ]}
      />
    );
    expect(countSlot(markup, 'match-list-group')).toBe(1);
    expect(slotText(markup, 'match-list-group-label')).toBe('Today');
  });
});

describe('match date and time', () => {
  const now = new Date('2026-12-15T12:00:00Z');

  it('reads "Today" on the day and "8 Nov" otherwise', () => {
    expect(formatMatchDate('2026-12-15T20:00:00Z', { timeZone: 'Europe/London', now })).toBe(
      'Today'
    );
    expect(formatMatchDate('2026-11-08T15:00:00Z', { timeZone: 'Europe/London', now })).toBe(
      '8 Nov'
    );
    expect(formatMatchDate('2026-09-08T15:00:00Z', { timeZone: 'Europe/London', now })).toBe(
      '8 Sep'
    );
  });

  it('uses the viewer time zone for the day', () => {
    // 23:30 UTC on the 15th is the 16th in Madrid.
    expect(formatMatchDate('2026-12-15T23:30:00Z', { timeZone: 'Europe/Madrid', now })).toBe(
      '16 Dec'
    );
  });

  it('adds the year for history lists, never "Today"', () => {
    expect(
      formatMatchDate('2026-12-15T20:00:00Z', { timeZone: 'Europe/London', now, year: true })
    ).toBe('15 Dec 2026');
  });

  it('formats 24-hour times', () => {
    expect(formatMatchTime('2026-12-15T20:00:00Z', { timeZone: 'Europe/London' })).toBe('20:00');
    expect(formatMatchTime('2026-12-15T09:05:00Z', { timeZone: 'UTC' })).toBe('09:05');
    expect(formatMatchTime('2026-12-15T23:00:00Z', { timeZone: 'UTC' })).toBe('23:00');
    expect(formatMatchTime('2026-12-15T00:30:00Z', { timeZone: 'UTC' })).toBe('00:30');
    expect(formatMatchTime(undefined)).toBeUndefined();
  });
});

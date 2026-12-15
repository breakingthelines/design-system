import * as React from 'react';

import preview from '#.storybook/preview';

import type { FixtureFilter } from './fixture-row';
import {
  matchAetVilNew,
  matchFinishedLivEve,
  matchHalfTimeAtlSev,
  matchLateLiveManUtdCity,
  matchLiveArsSheff,
  matchPensBayRma,
  matchPostponedIntNap,
  matchTbcArs,
  matchUpcomingCheArs,
  matchUpcomingTodayVilNew,
} from './fixtures';
import { MatchList, MatchRow, MatchRowSkeleton } from './match-row';

const meta = preview.meta({
  title: 'G5/MatchRow',
  component: MatchRow,
  tags: ['autodocs'],
});

const frame = (children: React.ReactNode) => (
  <div className="flex w-[361px] flex-col gap-2">{children}</div>
);

export const Gab3414 = meta.story({
  name: 'Live, stoppage time, full time (Gab 3414:27111)',
  render: () =>
    frame(
      <>
        <MatchRow data={matchLiveArsSheff} />
        <MatchRow data={matchLateLiveManUtdCity} />
        <MatchRow data={matchFinishedLivEve} />
      </>
    ),
});

export const Upcoming = meta.story({
  render: () =>
    frame(
      <>
        <MatchRow data={matchUpcomingCheArs} />
        <MatchRow data={matchUpcomingTodayVilNew} />
      </>
    ),
});

export const HalfTimeAndExtraTime = meta.story({
  name: 'Half time and after extra time',
  render: () =>
    frame(
      <>
        <MatchRow data={matchHalfTimeAtlSev} />
        <MatchRow data={matchAetVilNew} />
      </>
    ),
});

export const Penalties = meta.story({ render: () => frame(<MatchRow data={matchPensBayRma} />) });

export const Postponed = meta.story({
  render: () => frame(<MatchRow data={matchPostponedIntNap} />),
});

export const UnresolvedTeam = meta.story({
  name: 'Unresolved team',
  render: () => frame(<MatchRow data={matchTbcArs} />),
});

export const Loading = meta.story({
  render: () =>
    frame(
      <>
        <MatchRowSkeleton />
        <MatchRowSkeleton />
      </>
    ),
});

function RailDemo({ empty = false }: { empty?: boolean }) {
  const [filter, setFilter] = React.useState<FixtureFilter | null>(empty ? 'live' : null);
  return (
    <div className="w-[393px]">
      <MatchList
        chrome="panel"
        title="What is Happening"
        viewAllHref="/game/football"
        showFilters
        activeFilter={filter}
        onFilterChange={setFilter}
        matches={empty ? [] : [matchLiveArsSheff, matchLateLiveManUtdCity, matchFinishedLivEve]}
        emptyLine="No live matches. Next kickoff 19 Dec, 12:30."
      />
    </div>
  );
}

export const Rail = meta.story({ name: 'MatchList rail', render: () => <RailDemo /> });

export const RailEmpty = meta.story({ name: 'MatchList empty', render: () => <RailDemo empty /> });

export const RailLoading = meta.story({
  name: 'MatchList loading',
  render: () => (
    <div className="w-[393px]">
      <MatchList
        chrome="panel"
        title="What is Happening"
        viewAllHref="/game/football"
        showFilters
        loading
      />
    </div>
  ),
});

export const Grouped = meta.story({
  name: 'MatchList grouped, three columns',
  render: () => (
    <div className="w-[1100px]">
      <MatchList
        columns={3}
        groups={[
          {
            id: 'today',
            label: 'Today',
            matches: [matchLiveArsSheff, matchHalfTimeAtlSev, matchUpcomingTodayVilNew],
          },
          { id: 'sat', label: 'Saturday 19 December', matches: [matchUpcomingCheArs] },
        ]}
      />
    </div>
  ),
});

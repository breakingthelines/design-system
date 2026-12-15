import preview from '#.storybook/preview';

import { TeamStatsComparison, type TeamStatRow } from './team-stats-comparison';

const meta = preview.meta({
  title: 'GameCentre/TeamStatsComparison',
  component: TeamStatsComparison,
  tags: ['autodocs'],
  argTypes: {
    state: {
      control: 'select',
      options: ['ready', 'empty', 'loading'],
    },
  },
});

const rows: readonly TeamStatRow[] = [
  { label: 'Possession %', home: 54.2, away: 45.8, format: 'percent' },
  { label: 'Shots', home: 13, away: 9 },
  { label: 'Shots on target', home: 2, away: 8 },
  { label: 'Pass completion %', home: 83.9, away: 88.2, format: 'percent' },
  { label: 'Take-ons (won/att)', home: 6, away: 15, homeText: '6/16', awayText: '15/24' },
  { label: 'Tackles', home: 14, away: 11 },
  { label: 'Interceptions', home: 7, away: 9 },
  { label: 'Blocks', home: 5, away: 3 },
];

const moreRows: readonly TeamStatRow[] = [
  { label: 'xG', home: 1.2, away: 2.4, format: 'decimal' },
  { label: 'Corners', home: 4, away: 7 },
  { label: 'Fouls', home: 11, away: 9 },
  { label: 'Yellow cards', home: 2, away: 1 },
];

export const Default = meta.story({
  name: 'Ready (Arsenal vs Chelsea)',
  args: {
    homeName: 'Arsenal',
    awayName: 'Chelsea',
    rows,
    state: 'ready',
  },
  render: (args) => (
    <div className="w-[480px]">
      <TeamStatsComparison {...args} />
    </div>
  ),
});

export const BrandColors = meta.story({
  name: 'Ready (custom brand colours)',
  args: {
    homeName: 'Arsenal',
    awayName: 'Chelsea',
    homeColor: '#ef0107',
    awayColor: '#034694',
    rows,
    state: 'ready',
  },
  render: (args) => (
    <div className="w-[480px]">
      <TeamStatsComparison {...args} />
    </div>
  ),
});

export const Empty = meta.story({
  name: 'Empty (no stats contract yet)',
  args: {
    homeName: 'Arsenal',
    awayName: 'Chelsea',
    rows: [],
    state: 'empty',
  },
  render: (args) => (
    <div className="w-[480px]">
      <TeamStatsComparison {...args} />
    </div>
  ),
});

export const Fallback = meta.story({
  name: 'Empty (provider outage)',
  args: {
    homeName: 'Arsenal',
    awayName: 'Chelsea',
    rows: [],
    state: 'empty',
    fallbackReason: 'PROVIDER_OUTAGE',
  },
  render: (args) => (
    <div className="w-[480px]">
      <TeamStatsComparison {...args} />
    </div>
  ),
});

export const Loading = meta.story({
  args: {
    homeName: 'Arsenal',
    awayName: 'Chelsea',
    rows: [],
    state: 'loading',
  },
  render: (args) => (
    <div className="w-[480px]">
      <TeamStatsComparison {...args} />
    </div>
  ),
});

export const WithSections = meta.story({
  name: 'Sections inside a panel (bare)',
  args: {
    homeName: 'Arsenal',
    awayName: 'Chelsea',
    rows,
    sections: [{ title: 'More', rows: moreRows }],
    bare: true,
    state: 'ready',
  },
  render: (args) => (
    <div className="w-[901px] rounded-[4px] border border-white/5 bg-[var(--color-grey-200)] p-5">
      <TeamStatsComparison {...args} />
    </div>
  ),
});

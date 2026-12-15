import preview from '#.storybook/preview';

import { DataCell, DataRow, DataTable } from './data-table';
import { EntityPanel } from './entity-panel';
import { HonourCard } from './honour-card';
import { PercentileStat } from './percentile-stat';
import { StatGroupCard } from './stat-group-card';
import { TimelineList } from './timeline-list';

const meta = preview.meta({
  title: 'Entity/Parts',
  component: EntityPanel,
  parameters: { layout: 'padded' },
});

export const TransfersPanel = meta.story({
  name: 'EntityPanel with TimelineList (Gab 3809:12501)',
  render: () => (
    <div className="w-[360px]">
      <EntityPanel title="Transfers" action={{ label: 'Share', icon: 'share' }}>
        <TimelineList
          rows={[
            {
              key: 'che',
              title: 'Chelsea',
              year: '2026',
              detail: 'Permanent',
              value: '€ 120.4M',
              valueLabel: 'Fee',
              current: true,
            },
            {
              key: 'avl',
              title: 'Aston Villa',
              year: '2024',
              detail: 'Permanent',
              value: '€ 9.4M',
              valueLabel: 'Fee',
            },
            { key: 'mbro', title: 'Middlesbrough', year: '2023', detail: 'Loan' },
            { key: 'mcu21', title: 'Man City U21', year: '2023', detail: 'Return' },
            { key: 'bpl', title: 'Blackpool', year: '2023', detail: 'Loan' },
            { key: 'mci', title: 'Man City', year: '2021', detail: 'Permanent' },
          ]}
        />
      </EntityPanel>
    </div>
  ),
});

export const ThisSeason = meta.story({
  name: 'StatGroupCard (Gab 3808:9337)',
  render: () => (
    <EntityPanel title="This season" action={{ label: 'See more', href: '#' }}>
      <div className="grid grid-cols-4 gap-2">
        <StatGroupCard
          title="Appearances"
          items={[
            { value: '10', label: 'Starts' },
            { value: '+3', label: 'Plus-minus', tone: 'positive' },
          ]}
        />
        <StatGroupCard
          title="Shooting"
          items={[
            { value: '0.51', label: 'Non-penalty goals' },
            { value: '15', label: 'Shots' },
            { value: '8', label: 'On target' },
          ]}
        />
        <StatGroupCard
          title="Discipline"
          items={[
            { value: '15', label: 'Tackles' },
            { value: '3', label: 'Yellow cards', tone: 'warning' },
          ]}
        />
        <StatGroupCard
          title="Passing"
          items={[
            { value: '17', label: 'Key passes' },
            { value: '78%', label: 'Pass accuracy' },
            { value: '237', label: 'Passes completed' },
          ]}
        />
      </div>
    </EntityPanel>
  ),
});

export const Archetypes = meta.story({
  name: 'PercentileStat (Gab 3808:10458)',
  render: () => (
    <div className="w-[457px]">
      <EntityPanel title="Archetypes" action={{ label: 'Share', icon: 'share' }}>
        <div className="flex flex-col gap-2">
          <PercentileStat label="Dribbler" percentile={88} rankLabel="88th" />
          <PercentileStat label="Goal Threat" percentile={79} rankLabel="79th" />
          <PercentileStat label="Final Ball" percentile={69} rankLabel="69th" />
          <PercentileStat label="Playmaker" percentile={64} rankLabel="64th" />
        </div>
      </EntityPanel>
    </div>
  ),
});

export const LaLigaHonours = meta.story({
  name: 'HonourCard (Gab 3819:719)',
  render: () => (
    <div className="flex items-start gap-4">
      <div className="w-[277px]">
        <HonourCard
          competition="La Liga"
          seasons={[
            '04-05',
            '05-06',
            '08-09',
            '10-11',
            '12-13',
            '14-15',
            '15-16',
            '16-17',
            '17-18',
            '18-19',
          ]}
        />
      </div>
      <div className="w-[200px]">
        <HonourCard size="compact" competition="World Cup" seasons={['2010', '2014']} />
      </div>
    </div>
  ),
});

export const FilledTable = meta.story({
  name: 'DataTable filled (Gab 3808:9210)',
  render: () => (
    <div className="w-[777px]">
      <EntityPanel title="2026-27">
        <DataTable
          variant="filled"
          label="Season"
          columns="minmax(160px,2fr) minmax(120px,1.5fr) repeat(5,minmax(48px,1fr))"
          header={['Competition', 'Team', 'Games', 'Minutes', 'Goals', 'Assists', 'Rating']}
        >
          <DataRow>
            <DataCell label="Competition">Premier League</DataCell>
            <DataCell label="Team">Aston Villa</DataCell>
            <DataCell label="Games">12</DataCell>
            <DataCell label="Minutes">982</DataCell>
            <DataCell label="Goals">4</DataCell>
            <DataCell label="Assists">2</DataCell>
            <DataCell label="Rating">7.12</DataCell>
          </DataRow>
          <DataRow total>
            <DataCell label="Competition">Total</DataCell>
            <DataCell label="Team" />
            <DataCell label="Games">12</DataCell>
            <DataCell label="Minutes">982</DataCell>
            <DataCell label="Goals">4</DataCell>
            <DataCell label="Assists">2</DataCell>
            <DataCell label="Rating">7.12</DataCell>
          </DataRow>
        </DataTable>
      </EntityPanel>
    </div>
  ),
});

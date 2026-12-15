import preview from '#.storybook/preview';

import {
  MatchAdRail,
  MatchAdSlot,
  MatchHousePromo,
  MatchInlineSlot,
  MatchRecapStrip,
  MatchShell,
} from './match-shell';

const meta = preview.meta({
  title: 'GameCentre/MatchShell',
  component: MatchShell,
  tags: ['autodocs'],
});

function Block({ label, height = 200 }: { label: string; height?: number }) {
  return (
    <div
      style={{ height }}
      className="flex items-center justify-center rounded-[4px] border border-white/[0.05] bg-[var(--color-grey-200)] text-[13px] tracking-tight text-[var(--color-grey-500)]"
    >
      {label}
    </div>
  );
}

const recap = {
  statusLabel: 'FT',
  home: { label: 'Arsenal', shortLabel: 'ARS' },
  away: { label: 'Chelsea', shortLabel: 'CHE' },
  scoreHome: 1,
  scoreAway: 2,
};

function Promos() {
  return (
    <>
      <MatchAdSlot height={400}>
        <MatchHousePromo
          title="Gameday: Premier League"
          body="Predict the score of every Premier League match against other fans."
          action={{ label: 'Open league', href: '#' }}
        />
      </MatchAdSlot>
      <MatchAdSlot height={339}>
        <MatchHousePromo
          title="Thoughts"
          body="Post a Thought about this match."
          action={{ label: 'Open Thoughts', href: '#' }}
        />
      </MatchAdSlot>
      <MatchAdSlot height={355}>
        <MatchHousePromo
          title="Premier League"
          body="Table, fixtures and results."
          action={{ label: 'Open', href: '#' }}
        />
      </MatchAdSlot>
    </>
  );
}

const optionBBody = (
  <>
    <Block label="Header and tabs" height={220} />
    <MatchRecapStrip {...recap} />
    <Block label="Player of the Match" height={120} />
    <Block label="Timeline" height={900} />
    <MatchInlineSlot>
      <MatchAdSlot variant="inline">
        <MatchHousePromo
          layout="inline"
          title="Thoughts"
          body="Post a Thought about this match."
          action={{ label: 'Open Thoughts', href: '#' }}
        />
      </MatchAdSlot>
    </MatchInlineSlot>
    <Block label="Key stats" height={420} />
    <Block label="Lineups" height={520} />
  </>
);

export const OptionB = meta.story({
  name: 'Option B (main + rail, last slot sticky)',
  parameters: { viewport: { defaultViewport: 'desktop' } },
  render: (args) => (
    <div className="w-[1144px]">
      <MatchShell
        {...args}
        aside={
          <MatchAdRail>
            <Promos />
          </MatchAdRail>
        }
      >
        {optionBBody}
      </MatchShell>
    </div>
  ),
});

export const OptionBTablet = meta.story({
  name: 'Option B at 1024 (rail docked)',
  render: (args) => (
    <div className="w-[1024px]">
      <MatchShell
        {...args}
        aside={
          <MatchAdRail>
            <Promos />
          </MatchAdRail>
        }
      >
        {optionBBody}
      </MatchShell>
    </div>
  ),
});

export const OptionBPhone = meta.story({
  name: 'Option B at 390 (no rail, inline promos)',
  render: (args) => (
    <div className="w-[390px] px-4">
      <MatchShell
        {...args}
        aside={
          <MatchAdRail>
            <Promos />
          </MatchAdRail>
        }
      >
        {optionBBody}
      </MatchShell>
    </div>
  ),
});

export const NoRail = meta.story({
  name: 'No rail (empty aside)',
  render: (args) => (
    <div className="w-[1144px]">
      <MatchShell {...args} aside={null}>
        {optionBBody}
      </MatchShell>
    </div>
  ),
});

export const RecapStrip = meta.story({
  name: 'FT recap strip',
  render: () => (
    <div className="w-[640px]">
      <MatchRecapStrip {...recap} />
    </div>
  ),
});

export const AdSlot = meta.story({
  name: 'AD slot placeholder',
  render: () => (
    <div className="w-[227px]">
      <MatchAdSlot height={339} />
    </div>
  ),
});

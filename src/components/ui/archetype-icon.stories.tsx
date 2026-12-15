import preview from '#.storybook/preview';

import { ArchetypeIcon, ARCHETYPE_ICON_IDS } from './archetype-icon';
import { EntityPanel } from './entity-panel';
import { PercentileStat } from './percentile-stat';

const meta = preview.meta({
  title: 'Entity/ArchetypeIcon',
  component: ArchetypeIcon,
  parameters: { layout: 'padded' },
  args: { archetypeId: 'dribbler', size: 48 },
  argTypes: {
    archetypeId: { control: 'select', options: [...ARCHETYPE_ICON_IDS, 'unknown-id'] },
    size: { control: { type: 'number', min: 12, max: 96 } },
  },
});

export const Default = meta.story({
  render: (args) => (
    <span className="text-[var(--color-entity-muted)]">
      <ArchetypeIcon {...args} />
    </span>
  ),
});

function Sheet({ tone }: { tone: 'dark' | 'light' }) {
  const dark = tone === 'dark';
  return (
    <div
      className="grid grid-cols-6 gap-2 p-4"
      style={{ background: dark ? 'var(--color-grey-200)' : '#f4f4f4' }}
    >
      {ARCHETYPE_ICON_IDS.map((id) => (
        <div
          key={id}
          className="flex flex-col gap-2 rounded-[4px] p-2"
          style={{ background: dark ? 'var(--color-grey-100)' : '#fff' }}
        >
          <div
            className="flex items-center gap-2"
            style={{ color: dark ? 'var(--color-entity-muted)' : '#555' }}
          >
            <ArchetypeIcon archetypeId={id} size={16} />
            <ArchetypeIcon archetypeId={id} size={20} />
            <ArchetypeIcon archetypeId={id} size={24} />
            <ArchetypeIcon archetypeId={id} size={48} />
          </div>
          <span className="text-xs" style={{ color: dark ? '#fff' : '#111' }}>
            {id}
          </span>
        </div>
      ))}
    </div>
  );
}

export const AllDark = meta.story({
  name: 'All archetypes, dark',
  render: () => <Sheet tone="dark" />,
});

export const AllLight = meta.story({
  name: 'All archetypes, light',
  render: () => <Sheet tone="light" />,
});

export const InPercentileRows = meta.story({
  name: 'In PercentileStat rows (Gab 3808:9130)',
  render: () => (
    <div className="w-[457px]">
      <EntityPanel title="Archetypes" action={{ label: 'View all', href: '#' }}>
        <div className="flex flex-col gap-2">
          {(
            [
              ['dribbler', 'Dribbler', 98],
              ['goal-threat', 'Goal Threat', 83],
              ['final-ball', 'Final Ball', 74],
              ['playmaker', 'Playmaker', 50],
            ] as const
          ).map(([id, name, pct]) => (
            <PercentileStat
              key={id}
              label={name}
              percentile={pct}
              rankLabel={String(pct)}
              icon={<ArchetypeIcon archetypeId={id} className="text-[var(--color-entity-muted)]" />}
            />
          ))}
        </div>
      </EntityPanel>
    </div>
  ),
});

export const FallbackAndOverride = meta.story({
  name: 'Unknown id and image override',
  render: () => (
    <div className="flex items-center gap-4 text-[var(--color-entity-muted)]">
      <ArchetypeIcon archetypeId="not-an-archetype" size={48} />
      <ArchetypeIcon
        archetypeId="dribbler"
        size={48}
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='10' fill='%23eb0000'/%3E%3C/svg%3E"
      />
    </div>
  ),
});

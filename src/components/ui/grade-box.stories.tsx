import preview from '#.storybook/preview';

import { GradeBox } from './grade-box';

const meta = preview.meta({
  title: 'UI/GradeBox',
  component: GradeBox,
  tags: ['autodocs'],
});

export const Valued = meta.story({
  args: { value: 2, size: 'sm' },
});

export const Empty = meta.story({
  name: 'Empty (to rate)',
  args: { size: 'sm', emptyLabel: 'Rate Saka' },
});

export const EmptyBesideValued = meta.story({
  name: 'Empty beside valued, all sizes',
  render: () => (
    <div className="flex flex-col gap-4">
      {(['xs', 'sm', 'lg', 'xl'] as const).map((size) => (
        <div key={size} className="flex items-end gap-3">
          <GradeBox value={2} size={size} />
          <GradeBox size={size} emptyLabel="Rate this player" />
        </div>
      ))}
    </div>
  ),
});

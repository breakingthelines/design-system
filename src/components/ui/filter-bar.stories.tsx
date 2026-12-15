import preview from '#.storybook/preview';
import { FilterBar } from './filter-bar';

const meta = preview.meta({
  title: 'UI/FilterBar',
  component: FilterBar,
  tags: ['autodocs'],
});

export const SearchSubmit = meta.story({
  args: {
    filters: [
      { label: 'League', value: 'league' },
      { label: 'Club', value: 'club' },
      { label: 'Author', value: 'author' },
    ],
    searchPlaceholder: 'Search for your favourite subject',
    searchLabel: 'Search Breaking The Lines',
    onSearchSubmit: () => {},
  },
});

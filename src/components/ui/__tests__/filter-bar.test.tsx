import { describe, expect, it, vi } from 'vitest';

import { FilterBar, submitFilterSearch } from '../filter-bar';
import { render } from '../../g5/__tests__/test-utils';

const filters = [
  { label: 'League', value: 'league' },
  { label: 'Club', value: 'club' },
];

describe('FilterBar search form', () => {
  const markup = render(
    <FilterBar
      filters={filters}
      searchLabel="Search Breaking The Lines"
      onSearchSubmit={() => {}}
    />
  );

  it('wraps the input in a labelled search form', () => {
    expect(markup).toContain('<form role="search" aria-label="Search Breaking The Lines"');
  });

  it('uses a search input with the search enter key', () => {
    expect(markup).toContain('type="search"');
    expect(markup).toContain('enterKeyHint="search"');
    expect(markup).toContain('aria-label="Search Breaking The Lines"');
  });

  it('is 44px tall with 16px text on coarse pointers', () => {
    expect(markup).toContain('pointer-coarse:h-11');
    expect(markup).toContain('pointer-coarse:text-base');
    expect(markup).toMatch(/data-slot="filter-chip"[^>]*pointer-coarse:h-11/);
  });
});

describe('submitFilterSearch', () => {
  it('passes the trimmed value', () => {
    const onSubmit = vi.fn();
    expect(submitFilterSearch('  Palmer ', onSubmit)).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith('Palmer');
  });

  it('ignores empty and whitespace-only submits', () => {
    const onSubmit = vi.fn();
    expect(submitFilterSearch('   ', onSubmit)).toBe(false);
    expect(submitFilterSearch('', onSubmit)).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

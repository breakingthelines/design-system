import { describe, expect, it } from 'vitest';

import { render } from '../../ui/__tests__/test-utils';
import {
  CompetitionStandingsTable,
  type CompetitionStandingsRow,
} from '../competition-standings-table';

const row = (rank: number, id: string): CompetitionStandingsRow => ({
  rank,
  team: { id, name: id.toUpperCase() },
  played: 10,
  won: 5,
  drawn: 3,
  lost: 2,
  goalsFor: 15,
  goalsAgainst: 9,
  goalDifference: 6,
  points: 18,
});

const rows = [row(1, 'ars'), row(2, 'che'), row(3, 'liv')];

describe('CompetitionStandingsTable accents', () => {
  it('draws no left bar on a highlighted row, only a tint', () => {
    const markup = render(<CompetitionStandingsTable rows={rows} highlightTeamId="che" />);
    expect(markup).not.toContain('w-[3px]');
    expect(markup).not.toContain('inset-y-1');
    expect(markup).toContain('data-highlighted="true"');
    expect(markup).toContain('bg-[var(--color-red-100)]/12');
  });

  it('marks zones with a dot in the rank cell and the legend, with an accessible name', () => {
    const markup = render(
      <CompetitionStandingsTable
        rows={rows}
        zones={[{ fromRank: 1, toRank: 2, tone: 'champions', label: 'Champions League' }]}
      />
    );
    expect(markup).not.toContain('w-[3px]');
    expect(markup.match(/data-slot="competition-standings-zone-dot"/g)).toHaveLength(2);
    expect(markup).toContain('data-slot="competition-standings-legend-dot"');
    expect(markup).toContain('Champions League');
    expect(markup).toContain('sr-only">, Champions League');
  });
});

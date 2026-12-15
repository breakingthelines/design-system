import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CompetitionStandingsTable } from '#/components/game-centre/competition-standings-table';
import { ShortcutBar, ShortcutLink } from './shortcut-bar';

describe('ShortcutBar', () => {
  it('renders the label and every link with 44px touch height', () => {
    const html = renderToStaticMarkup(
      <ShortcutBar>
        <ShortcutLink href="/tv">BTL TV</ShortcutLink>
        <ShortcutLink href="https://studio.test/compose/new" external>
          Content
        </ShortcutLink>
      </ShortcutBar>
    );
    expect(html).toContain('Shortcuts');
    expect(html).toContain('href="/tv"');
    expect(html).toContain('href="https://studio.test/compose/new"');
    expect(html).toContain('[@media(pointer:coarse)]:min-h-11');
    expect(html).toContain('overflow-x-auto');
    expect(html).toMatch(/aria-labelledby="[^"]+"/);
    expect(html).not.toContain('aria-label="Shortcuts"');
  });
});

describe('CompetitionStandingsTable summary', () => {
  const rows = [1, 2].map((rank) => ({
    rank,
    team: { id: `t${rank}`, name: `Club ${rank}` },
    played: 10,
    won: 5,
    drawn: 3,
    lost: 2,
    goalsFor: 10,
    goalsAgainst: 8,
    goalDifference: 2,
    points: 18 - rank,
  }));

  it('shows only Club, Pld and Pts and marks the active club', () => {
    const html = renderToStaticMarkup(
      <CompetitionStandingsTable rows={rows} variant="summary" highlightTeamId="t2" />
    );
    expect(html).toContain('data-variant="summary"');
    expect(html).toContain('Pld');
    expect(html).toContain('Pts');
    expect(html).not.toContain('>GD<');
    expect(html).not.toContain('>W<');
    expect(html).toContain('aria-current="true"');
  });

  it('gives a linked club a 44px hit area on touch without growing the row', () => {
    const html = renderToStaticMarkup(
      <CompetitionStandingsTable
        rows={[{ ...rows[0], team: { id: 't1', name: 'Club 1', href: '/c/1' } }]}
        variant="summary"
      />
    );
    expect(html).toContain('[@media(pointer:coarse)]:py-[14px]');
    expect(html).toContain('[@media(pointer:coarse)]:-my-[14px]');
  });
});

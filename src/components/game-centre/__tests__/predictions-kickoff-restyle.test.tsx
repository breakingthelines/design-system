import { describe, expect, it } from 'vitest';

import { PredictionLeaderboardPanel } from '../prediction-leaderboard-panel';
import { PredictionsHero } from '../predictions-hero';
import { hasSlot, render, slotText } from './test-utils';

const entry = (rank: number, points: number) => ({
  rank,
  userHandle: `user${rank}`,
  userName: `Name ${rank}`,
  points,
});

describe('PredictionLeaderboardPanel', () => {
  it('uses sentence-case Rank and Pts headers with no tracking or capitals', () => {
    const tree = render(
      <PredictionLeaderboardPanel leagueLabel="League" entries={[entry(1, 5)]} hideHeader />
    );
    const header = tree.slice(tree.indexOf('prediction-leaderboard-column-header'));
    expect(header).toContain('>Rank<');
    expect(header).toContain('>Pts<');
    expect(header.slice(0, header.indexOf('</div>'))).not.toMatch(/uppercase|tracking-\[/);
  });

  it('writes 1 pt, not 1 pts', () => {
    const tree = render(
      <PredictionLeaderboardPanel
        leagueLabel="League"
        entries={[entry(1, 1), entry(2, 0), entry(3, 26)]}
        hideHeader
      />
    );
    expect(tree).toContain('1 pt<');
    expect(tree).toContain('0 pts<');
    expect(tree).toContain('26 pts<');
    expect(tree).not.toContain('1 pts');
  });
});

describe('PredictionsHero kickoff variant', () => {
  it('puts the heading and the stakes line inside the card', () => {
    const tree = render(
      <PredictionsHero
        state="scheduled"
        variant="kickoff"
        heading="Kick off in"
        hideHeader
        countdownLabel="03:51:23"
        stakesTotal={20}
      />
    );
    expect(hasSlot(tree, 'predictions-hero-heading')).toBe(true);
    expect(slotText(tree, 'predictions-hero-heading')).toBe('Kick off in');
    expect(slotText(tree, 'predictions-hero-stakes')).toContain('+20 pts');
    expect(slotText(tree, 'predictions-hero-stakes')).toContain('on offer per match');
    expect(tree).toContain('03:51:23');
  });

  it('writes +1 pt for a single point', () => {
    const tree = render(
      <PredictionsHero state="scheduled" variant="kickoff" hideHeader stakesTotal={1} />
    );
    expect(slotText(tree, 'predictions-hero-stakes')).toContain('+1 pt');
    expect(slotText(tree, 'predictions-hero-stakes')).not.toContain('+1 pts');
  });
});

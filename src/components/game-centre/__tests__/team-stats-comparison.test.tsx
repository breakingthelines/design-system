import { describe, expect, it } from 'vitest';

import { TeamStatsComparison, barSplit } from '../team-stats-comparison';
import { countSlot, getSlotAttr, hasSlot, render, slotText } from './test-utils';

const rows = [
  { label: 'Shots', home: 13, away: 9 },
  { label: 'Take-ons (won/att)', home: 6, away: 15, homeText: '6/16', awayText: '15/24' },
];

describe('TeamStatsComparison', () => {
  it('renders both names in one legend and a row per stat', () => {
    const html = render(<TeamStatsComparison homeName="Arsenal" awayName="Chelsea" rows={rows} />);
    expect(countSlot(html, 'team-stats-comparison-legend-item')).toBe(2);
    expect(slotText(html, 'team-stats-comparison-legend')).toBe('Arsenal Chelsea');
    expect(countSlot(html, 'team-stats-comparison-row')).toBe(2);
  });

  it('hides the bar from assistive tech and omits it when bar is false', () => {
    const html = render(
      <TeamStatsComparison
        homeName="A"
        awayName="B"
        rows={[...rows, { label: 'Goals minus xG', home: -0.4, away: 0.7, bar: false }]}
      />
    );
    expect(countSlot(html, 'team-stats-comparison-row')).toBe(3);
    expect(countSlot(html, 'team-stats-comparison-bar')).toBe(2);
    expect(html).not.toContain('role="img"');
  });

  it('uses Gab chrome by default and drops it when bare', () => {
    const full = render(<TeamStatsComparison homeName="A" awayName="B" rows={rows} />);
    expect(getSlotAttr(full, 'team-stats-comparison', 'class')).toContain('rounded-[4px]');
    expect(getSlotAttr(full, 'team-stats-comparison', 'class')).toContain('p-4');
    const bare = render(<TeamStatsComparison homeName="A" awayName="B" rows={rows} bare />);
    const cls = getSlotAttr(bare, 'team-stats-comparison', 'class') ?? '';
    expect(cls).not.toContain('border');
    expect(cls).not.toContain('p-4');
  });

  it('shows explicit text and sizes the bar on the numeric values', () => {
    const html = render(<TeamStatsComparison homeName="A" awayName="B" rows={rows} />);
    expect(html).toContain('6/16');
    expect(html).toContain(`width:${Math.round((6 / 21) * 100)}%`);
  });

  it('renders sections after the rows with titles', () => {
    const html = render(
      <TeamStatsComparison
        homeName="A"
        awayName="B"
        rows={rows}
        sections={[{ title: 'More', rows: [{ label: 'Corners', home: 4, away: 7 }] }]}
      />
    );
    expect(countSlot(html, 'team-stats-comparison-section')).toBe(2);
    expect(slotText(html, 'team-stats-comparison-section-title')).toBe('More');
    expect(countSlot(html, 'team-stats-comparison-row')).toBe(3);
  });

  it('renders sections without rows and falls back when all are empty', () => {
    const a = render(
      <TeamStatsComparison
        homeName="A"
        awayName="B"
        sections={[{ rows: [{ label: 'Fouls', home: 1, away: 2 }] }]}
      />
    );
    expect(getSlotAttr(a, 'team-stats-comparison', 'data-state')).toBe('ready');
    const b = render(<TeamStatsComparison homeName="A" awayName="B" sections={[{ rows: [] }]} />);
    expect(getSlotAttr(b, 'team-stats-comparison', 'data-state')).toBe('empty');
    expect(hasSlot(b, 'team-stats-comparison-row')).toBe(false);
  });

  it('defaults the away colour to Gab blue and has no uppercase classes', () => {
    const html = render(<TeamStatsComparison homeName="A" awayName="B" rows={rows} />);
    expect(html).toContain('background-color:#0091eb');
    expect(html).not.toContain('uppercase');
  });

  it('splits evenly when both values are zero', () => {
    expect(barSplit(0, 0)).toBe(0.5);
    expect(barSplit(3, 1)).toBe(0.75);
  });
});

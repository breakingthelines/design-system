import { describe, expect, it } from 'vitest';

import { DataCell, DataRow, DataTable } from '../data-table';
import { EntityPanel } from '../entity-panel';
import { HonourCard } from '../honour-card';
import { PercentileStat } from '../percentile-stat';
import { StatGroupCard } from '../stat-group-card';
import { TimelineList } from '../timeline-list';
import { countSlot, getSlotAttr, hasSlot, render, sliceSlot, slotText } from './test-utils';

describe('EntityPanel', () => {
  it('renders the title as an h2 and a link action', () => {
    const m = render(
      <EntityPanel title="Next matches" action={{ label: 'View all', href: '/x' }}>
        body
      </EntityPanel>
    );
    expect(slotText(m, 'entity-panel-title')).toBe('Next matches');
    expect(m).toContain('<h2');
    expect(sliceSlot(m, 'entity-panel-action')).toContain('href="/x"');
  });

  it('draws the Export icon for a share action and no action when absent', () => {
    const share = render(<EntityPanel title="Form" action={{ label: 'Share', icon: 'share' }} />);
    expect(share).toContain('<svg');
    expect(hasSlot(render(<EntityPanel title="Form" />), 'entity-panel-action')).toBe(false);
  });
});

describe('PercentileStat', () => {
  it('clamps the fill to 0-100 and shows the rank', () => {
    const m = render(<PercentileStat label="Dribbler" percentile={140} rankLabel="88th" />);
    expect(sliceSlot(m, 'percentile-stat-fill')).toContain('width:100%');
    expect(slotText(m, 'percentile-stat-rank')).toBe('88th');
    expect(getSlotAttr(m, 'percentile-stat-track', 'aria-valuenow')).toBe('100');
  });
});

describe('StatGroupCard', () => {
  it('lists each item as a value over a caption', () => {
    const m = render(
      <StatGroupCard
        title="Appearances"
        items={[
          { value: '10', label: 'Starts' },
          { value: '+3', label: 'Plus-minus', tone: 'positive' },
        ]}
      />
    );
    expect(countSlot(m, 'stat-group-card-item')).toBe(2);
    expect(m).toContain('data-tone="positive"');
  });
});

describe('HonourCard', () => {
  it('renders one box per season, in order', () => {
    const m = render(<HonourCard competition="La Liga" seasons={['04-05', '05-06', '08-09']} />);
    expect(countSlot(m, 'honour-card-season')).toBe(3);
    expect(m.indexOf('04-05')).toBeLessThan(m.indexOf('08-09'));
    expect(getSlotAttr(m, 'honour-card', 'data-size')).toBe('default');
  });
  it('has a compact size', () => {
    const m = render(<HonourCard size="compact" competition="Euro" seasons={['2016']} />);
    expect(getSlotAttr(m, 'honour-card', 'data-size')).toBe('compact');
  });
});

describe('TimelineList', () => {
  it('marks the current row and shows the fee caption', () => {
    const m = render(
      <TimelineList
        rows={[
          {
            key: 'a',
            title: 'Chelsea',
            year: '2026',
            detail: 'Permanent',
            value: '€ 120.4M',
            valueLabel: 'Fee',
            current: true,
          },
          { key: 'b', title: 'Blackpool', year: '2023', detail: 'Loan' },
        ]}
      />
    );
    expect(countSlot(m, 'timeline-row')).toBe(2);
    expect(countSlot(m, 'timeline-value')).toBe(1);
    expect(m).toContain('data-current="true"');
    expect(m).toContain('Fee');
  });
  it('renders children under a row', () => {
    const m = render(
      <TimelineList rows={[{ key: 'a', title: 'Real Madrid', children: <p>honours</p> }]} />
    );
    expect(sliceSlot(m, 'timeline-children')).toContain('honours');
  });
});

describe('DataTable filled', () => {
  it('flags the variant and the total row', () => {
    const m = render(
      <DataTable variant="filled" columns="1fr 1fr" header={['A', 'B']}>
        <DataRow>
          <DataCell>1</DataCell>
          <DataCell>2</DataCell>
        </DataRow>
        <DataRow total>
          <DataCell>t</DataCell>
          <DataCell>3</DataCell>
        </DataRow>
      </DataTable>
    );
    expect(getSlotAttr(m, 'data-table', 'data-variant')).toBe('filled');
    expect(m).toContain('data-total="true"');
    expect(m).toContain('var(--color-grey-300)');
  });
  it('is unchanged by default', () => {
    const m = render(
      <DataTable columns="1fr" header={['A']}>
        <DataRow>
          <DataCell>1</DataCell>
        </DataRow>
      </DataTable>
    );
    expect(getSlotAttr(m, 'data-table', 'data-variant')).toBe('default');
    expect(m).not.toContain('data-total');
  });
});

describe('entity parts review fixes', () => {
  it('uses the entity muted token, not grey-500, for muted text', () => {
    const m = render(
      <>
        <EntityPanel title="T" action={{ label: 'View all', href: '/x' }}>
          x
        </EntityPanel>
        <PercentileStat label="A" value="1" percentile={50} rankLabel="50th" />
        <StatGroupCard title="G" items={[{ value: 1, label: 'Goals' }]} />
        <TimelineList rows={[{ key: 'a', title: 'A', detail: 'Permanent', valueLabel: 'Fee' }]} />
      </>
    );
    expect(m).not.toContain('text-[var(--color-grey-500)]');
    expect(m).toContain('var(--color-entity-muted)');
  });
  it('puts dt before dd in source order and draws the warning mark', () => {
    const m = render(
      <StatGroupCard title="Cards" items={[{ value: 2, label: 'Yellow', tone: 'warning' }]} />
    );
    expect(m.indexOf('<dt')).toBeLessThan(m.indexOf('<dd'));
    expect(hasSlot(m, 'stat-group-card-mark')).toBe(true);
    expect(m).not.toContain('text-[var(--color-rating-mid)]');
  });
  it('draws the glow and tick on a percentile row', () => {
    const m = render(<PercentileStat label="A" percentile={50} rankLabel="50th" />);
    expect(m).toContain('shadow-[0_0_8px_var(--color-red-100)]');
    expect(hasSlot(m, 'percentile-stat-tick')).toBe(true);
  });
  it('shows a league badge and names the current club for screen readers', () => {
    const m = render(
      <TimelineList rows={[{ key: 'a', title: 'A', leagueLogoUrl: '/l.png', current: true }]} />
    );
    expect(hasSlot(m, 'timeline-league')).toBe(true);
    expect(m).toContain('Current club');
  });
  it('keeps two identical season boxes distinct', () => {
    const m = render(<HonourCard competition="C" seasons={['16-17', '16-17']} />);
    expect(countSlot(m, 'honour-card-season')).toBe(2);
  });
});

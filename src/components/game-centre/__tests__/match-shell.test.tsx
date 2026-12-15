import { describe, expect, it } from 'vitest';

import {
  MatchAdRail,
  MatchAdSlot,
  MatchHousePromo,
  MatchInlineSlot,
  MatchRecapStrip,
  MatchShell,
} from '../match-shell';
import { getSlotAttr, hasSlot, render, sliceSlot, slotText } from './test-utils';

describe('MatchShell', () => {
  it('renders the main column with the three-column preset by default', () => {
    const markup = render(
      <MatchShell>
        <div>content</div>
      </MatchShell>
    );
    expect(getSlotAttr(markup, 'match-shell', 'data-columns')).toBe('three');
    expect(getSlotAttr(markup, 'match-shell', 'data-has-aside')).toBe('false');
    expect(hasSlot(markup, 'match-shell-main')).toBe(true);
    expect(hasSlot(markup, 'match-shell-aside')).toBe(false);
  });

  it('renders the aside rail only when aside content is supplied', () => {
    const markup = render(
      <MatchShell aside={<div>rail</div>}>
        <div>content</div>
      </MatchShell>
    );
    expect(getSlotAttr(markup, 'match-shell', 'data-has-aside')).toBe('true');
    expect(hasSlot(markup, 'match-shell-aside')).toBe(true);
    expect(slotText(markup, 'match-shell-aside')).toContain('rail');
  });

  it('hides the aside below lg and never stacks it', () => {
    const markup = render(
      <MatchShell aside={<div>rail</div>}>
        <div>content</div>
      </MatchShell>
    );
    const aside = sliceSlot(markup, 'match-shell-aside');
    expect(aside).toContain('aria-label="From Breaking the Lines"');
    expect(aside).toContain('hidden');
    expect(aside).toContain('lg:flex');
    expect(aside).toContain('lg:w-[227px]');
    expect(aside).toContain('lg:self-stretch');
    expect(markup).toContain('lg:flex-row');
    expect(markup).not.toContain('xl:');
  });

  it('renders no aside when it is empty', () => {
    for (const aside of [null, undefined, false]) {
      const markup = render(
        <MatchShell aside={aside}>
          <div>content</div>
        </MatchShell>
      );
      expect(hasSlot(markup, 'match-shell-aside')).toBe(false);
      expect(getSlotAttr(markup, 'match-shell', 'data-has-aside')).toBe('false');
      expect(markup).not.toContain('lg:flex-row');
    }
  });

  it('carries the two-column preset for the Stats layout', () => {
    const markup = render(
      <MatchShell columns="two">
        <div>stats</div>
      </MatchShell>
    );
    expect(getSlotAttr(markup, 'match-shell', 'data-columns')).toBe('two');
  });
});

describe('MatchAdRail + MatchAdSlot', () => {
  it('stacks AD slots inside the rail', () => {
    const markup = render(
      <MatchAdRail>
        <MatchAdSlot height={400} />
        <MatchAdSlot height={339} />
      </MatchAdRail>
    );
    expect(hasSlot(markup, 'match-ad-rail')).toBe(true);
    // Two placeholder slots.
    expect((markup.match(/data-slot="match-ad-slot"/g) ?? []).length).toBe(2);
  });

  it('renders the default AD label and applies the gradient', () => {
    const markup = render(<MatchAdSlot />);
    expect(slotText(markup, 'match-ad-slot')).toContain('AD');
    expect(markup).toContain('from-[#191919]');
    expect(markup).toContain('to-[#262525]');
  });

  it('makes the last rail child sticky from lg', () => {
    const markup = render(
      <MatchAdRail>
        <MatchAdSlot height={400} />
        <MatchAdSlot height={355} />
      </MatchAdRail>
    );
    const rail = sliceSlot(markup, 'match-ad-rail');
    expect(rail).toContain('lg:[&amp;&gt;*:last-child]:sticky');
    expect(rail).toContain('lg:[&amp;&gt;*:last-child]:top-6');
  });

  it('holds house promo children without an AD label', () => {
    const markup = render(
      <MatchAdSlot height={400}>
        <MatchHousePromo title="Thoughts" action={{ label: 'Open Thoughts', href: '/x' }} />
      </MatchAdSlot>
    );
    const slot = sliceSlot(markup, 'match-ad-slot');
    expect(slot).not.toContain('>AD<');
    expect(slot).not.toContain('aria-hidden');
    expect(slot).not.toContain('role=');
    expect(slot).not.toContain('aria-label');
    expect(slot).toContain('height:400px');
  });

  it('lets an inline slot grow with its content', () => {
    const markup = render(
      <MatchAdSlot variant="inline">
        <div>promo</div>
      </MatchAdSlot>
    );
    expect(markup).toContain('height:auto');
    expect(markup).toContain('min-h-[120px]');
  });

  it('honours a custom label', () => {
    const markup = render(<MatchAdSlot label="Sponsored" />);
    expect(slotText(markup, 'match-ad-slot')).toContain('Sponsored');
  });
});

describe('MatchRecapStrip', () => {
  const props = {
    home: { label: 'Arsenal', shortLabel: 'ARS' },
    away: { label: 'Chelsea', shortLabel: 'CHE' },
    scoreHome: 1,
    scoreAway: 2,
  };

  it('renders the status, both sides and the score', () => {
    const markup = render(<MatchRecapStrip {...props} />);
    expect(slotText(markup, 'match-recap-strip-status')).toContain('FT');
    expect(slotText(markup, 'match-recap-strip')).toContain('Arsenal');
    expect(slotText(markup, 'match-recap-strip')).toContain('Chelsea');
    const score = slotText(markup, 'match-recap-strip-score');
    expect(score).toContain('1');
    expect(score).toContain('2');
  });

  it('honours a custom status label', () => {
    const markup = render(<MatchRecapStrip {...props} statusLabel="HT" />);
    expect(slotText(markup, 'match-recap-strip-status')).toContain('HT');
  });
});

describe('MatchInlineSlot', () => {
  it('is hidden from lg where the rail takes over', () => {
    const markup = render(
      <MatchInlineSlot>
        <div>promo</div>
      </MatchInlineSlot>
    );
    expect(sliceSlot(markup, 'match-inline-slot')).toContain('lg:hidden');
  });
});

describe('MatchHousePromo', () => {
  it('renders a link action with a 44px tap target', () => {
    const markup = render(
      <MatchHousePromo
        title="Gameday: Premier League"
        body="Predict the score."
        action={{ label: 'Open league', href: '/gameday/pl' }}
      />
    );
    expect(markup).toContain('href="/gameday/pl"');
    expect(markup).toContain('min-h-11');
    expect(markup).toContain('touch-manipulation');
    expect(getSlotAttr(markup, 'match-house-promo', 'data-layout')).toBe('rail');
  });

  it('renders a button action and the inline row layout', () => {
    const markup = render(
      <MatchHousePromo layout="inline" body="Ask" action={{ label: 'Ask', onClick: () => {} }} />
    );
    expect(markup).toContain('<button');
    expect(markup).toContain('sm:flex-row');
  });
});

import { describe, expect, it } from 'vitest';

import { PlayerOfTheMatchBand } from '../player-of-the-match-band';
import { render, slotText, sliceSlot } from './test-utils';

const base = {
  name: 'Phil Foden',
  href: '/player/phil-foden',
  clubName: 'Manchester City',
  ratingText: '8.1',
  facts: [
    { title: 'Goal', detail: "23'" },
    { title: 'Assist', detail: "61'" },
  ],
};

describe('PlayerOfTheMatchBand', () => {
  it('renders Gab eyebrow, name, club and the rating text', () => {
    const markup = render(<PlayerOfTheMatchBand {...base} />);
    expect(slotText(markup, 'player-of-the-match-band-eyebrow')).toBe('Player of the Match');
    expect(slotText(markup, 'player-of-the-match-band-name')).toContain('Phil Foden');
    expect(slotText(markup, 'player-of-the-match-band-club')).toBe('Manchester City');
    expect(markup).toContain('href="/player/phil-foden"');
  });

  it('shows the provider rating in white with no grade direction', () => {
    const markup = render(<PlayerOfTheMatchBand {...base} />);
    const rating = sliceSlot(markup, 'player-of-the-match-band-rating');
    expect(rating).toContain('text-white');
    expect(rating).toContain('bg-[var(--color-grey-300)]');
    expect(rating).toContain('aria-label="Rating 8.1 from the data provider"');
    expect(markup).not.toContain('data-direction');
  });

  it('fills the rating box with the band colour when given one', () => {
    const markup = render(<PlayerOfTheMatchBand {...base} ratingFill="#00a88f" />);
    const rating = sliceSlot(markup, 'player-of-the-match-band-rating');
    expect(rating).toContain('background-color:#00a88f');
    expect(rating).toContain('text-white');
  });

  it('puts the rating cell last, after the player facts', () => {
    const markup = render(<PlayerOfTheMatchBand {...base} />);
    const facts = slotText(markup, 'player-of-the-match-band-facts');
    expect(facts.indexOf('Goal')).toBeLessThan(facts.indexOf('Assist'));
    expect(facts.indexOf('Assist')).toBeLessThan(facts.indexOf('Rating'));
    expect(facts.endsWith('From the data provider')).toBe(true);
  });

  it('caps the facts at four plus the rating cell', () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ title: `Fact ${i}` }));
    const markup = render(<PlayerOfTheMatchBand {...base} facts={many} />);
    expect((markup.match(/data-slot="player-of-the-match-band-fact"/g) ?? []).length).toBe(5);
  });

  it('uses no uppercase or tracked-label classes', () => {
    const markup = render(<PlayerOfTheMatchBand {...base} />);
    expect(markup).not.toMatch(/\buppercase\b/);
    expect(markup).not.toMatch(/tracking-\[0\.\d+em\]/);
  });
});

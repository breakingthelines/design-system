import { describe, expect, it } from 'vitest';

import { ProfileHero } from '../profile-hero';
import { countSlot, render, sliceSlot } from './test-utils';

describe('ProfileHero partner', () => {
  it('shows the Partner badge and the business link, never followed', () => {
    const markup = render(
      <ProfileHero
        name="Andy Robson"
        tier="PRO"
        followers={111}
        partner={{ name: "Andy's Bet Club", url: 'https://andysbetclub.co.uk' }}
      />
    );
    expect(sliceSlot(markup, 'profile-hero-partner-badge')).toContain('Partner');
    const link = sliceSlot(markup, 'profile-hero-partner-link') as string;
    expect(link).toContain('href="https://andysbetclub.co.uk"');
    expect(link).toContain('rel="nofollow noopener noreferrer"');
    expect(link).toContain('Andy&#x27;s Bet Club');
    expect(link).not.toContain('↗');
    expect(link).toContain('<svg');
    // The badge sits beside the name, the link after the counts.
    expect(markup.indexOf('profile-hero-partner-badge')).toBeLessThan(markup.indexOf('Followers'));
    expect(markup.indexOf('profile-hero-partner-link')).toBeGreaterThan(
      markup.indexOf('Followers')
    );
  });

  it('discloses a paid partner link as sponsored', () => {
    const markup = render(
      <ProfileHero
        name="Brand"
        partner={{ name: 'Acme', url: 'https://acme.example', paid: true }}
      />
    );
    expect(sliceSlot(markup, 'profile-hero-partner-link')).toContain('rel="sponsored noopener"');
  });

  it('renders the business as plain text without a URL', () => {
    const markup = render(<ProfileHero name="Andy Robson" partner={{ name: 'Club' }} />);
    expect(sliceSlot(markup, 'profile-hero-partner-link')).not.toContain('href=');
  });

  it('renders nothing extra without a partnership', () => {
    const markup = render(<ProfileHero name="Writer" tier="PRO" />);
    expect(countSlot(markup, 'profile-hero-partner-badge')).toBe(0);
    expect(countSlot(markup, 'profile-hero-partner-link')).toBe(0);
  });
});

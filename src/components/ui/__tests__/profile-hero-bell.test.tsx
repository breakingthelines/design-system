import { describe, expect, it } from 'vitest';

import { ProfileHero } from '../profile-hero';
import { render } from './test-utils';

const noop = () => {};

describe('ProfileHero follow bell', () => {
  it('shows the bell next to Following, off', () => {
    const markup = render(
      <ProfileHero name="Zach Lowy" isFollowing onFollow={noop} onNotifyToggle={noop} />
    );
    expect(markup).toContain('aria-label="Notify me about new pieces"');
    expect(markup).toContain('aria-pressed="false"');
    expect(markup.indexOf('Following')).toBeLessThan(markup.indexOf('Notify me about new pieces'));
  });

  it('reads Stop notifying me while on', () => {
    const markup = render(
      <ProfileHero name="Zach Lowy" isFollowing isNotifying onFollow={noop} onNotifyToggle={noop} />
    );
    expect(markup).toContain('aria-label="Stop notifying me"');
    expect(markup).toContain('aria-pressed="true"');
  });

  it('is hidden when not following, without a handler, or without the follow button', () => {
    for (const markup of [
      render(<ProfileHero name="Zach Lowy" onFollow={noop} onNotifyToggle={noop} />),
      render(<ProfileHero name="Zach Lowy" isFollowing onFollow={noop} />),
      render(<ProfileHero name="Zach Lowy" isFollowing onNotifyToggle={noop} onSubscribe={noop} />),
    ]) {
      expect(markup).not.toContain('Notify me about new pieces');
      expect(markup).not.toContain('Stop notifying me');
    }
  });
});

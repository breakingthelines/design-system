import { describe, expect, it } from 'vitest';

import { ProfileHero } from '../profile-hero';
import { render } from './test-utils';

const noop = () => {};

describe('ProfileHero follow bell', () => {
  it('shows the bell while following, off', () => {
    const markup = render(
      <ProfileHero name="Zach Lowy" isFollowing onFollow={noop} onNotifyToggle={noop} />
    );
    expect(markup).toContain('aria-label="Notify me about new pieces"');
    expect(markup).toContain('aria-pressed="false"');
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

describe('ProfileHero bell placement', () => {
  const markup = render(
    <ProfileHero
      name="Zach Lowy"
      isFollowing
      onFollow={noop}
      onSubscribe={noop}
      onNotifyToggle={noop}
    />
  );
  const bells = markup.split('aria-label="Notify me about new pieces"').length - 1;

  it('renders one bell per breakpoint, the other display:none', () => {
    expect(bells).toBe(2);
    const tags = Array.from(
      markup.matchAll(/<button[^>]*aria-label="Notify me about new pieces"[^>]*>/g)
    ).map((m) => m[0]);
    const phone = tags.find((t) => t.includes('sm:hidden'));
    const desktop = tags.find((t) => t.includes('sm:inline-flex'));
    expect(phone).toBeDefined();
    expect(phone).toContain('absolute');
    expect(desktop).toBeDefined();
    expect(desktop).toMatch(/(^|\s|")hidden\s/);
  });

  it('puts the desktop bell after Subscribe, the phone bell before the name', () => {
    const desktopAt = markup.indexOf('sm:inline-flex');
    expect(markup.indexOf('>Subscribe<')).toBeLessThan(desktopAt);
    expect(markup.indexOf('>Following<')).toBeLessThan(markup.indexOf('>Subscribe<'));
    expect(markup.indexOf('sm:hidden')).toBeLessThan(markup.indexOf('Zach Lowy</h1>'));
  });
});

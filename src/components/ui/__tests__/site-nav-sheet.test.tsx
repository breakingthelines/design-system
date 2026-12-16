import { describe, expect, it } from 'vitest';

import { SiteNav } from '../site-nav';
import { render } from './test-utils';

/**
 * On a phone the bell opens the Inbox full screen when the host passes
 * `notificationSheet`; it is a dialog over the page, not a route.
 */
describe('SiteNav notification sheet', () => {
  it('turns the phone bell into a dialog trigger when a sheet is given', () => {
    const markup = render(
      <SiteNav
        tabs={[{ label: 'Home', href: '/' }]}
        initials="TA"
        notificationCount={3}
        notificationPopover={<div>panel</div>}
        notificationSheet={() => <div>sheet</div>}
      />
    );
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).toContain('aria-expanded="false"');
    // Closed: nothing of the sheet is rendered.
    expect(markup).not.toContain('>sheet<');
  });

  it('keeps the phone menu when no sheet is given', () => {
    const markup = render(
      <SiteNav
        tabs={[{ label: 'Home', href: '/' }]}
        initials="TA"
        notificationPopover={<div>panel</div>}
      />
    );
    expect(markup).not.toContain('aria-haspopup="dialog"');
  });
});

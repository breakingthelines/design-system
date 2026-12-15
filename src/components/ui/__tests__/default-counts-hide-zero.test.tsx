import { describe, expect, it } from 'vitest';

import { EngagementBar } from '../engagement-bar';
import { render } from './test-utils';

/*
 * Defaults must not leak raw zeros: a surface that passes the stats straight
 * through (ThoughtCard and ContentCard default actions) goes via EngagementBar.
 */
describe('EngagementBar counts', () => {
  it('prints no number for 0 or a missing count, and keeps the buttons', () => {
    const html = render(
      <EngagementBar
        actions={[
          { type: 'like', count: 0 },
          { type: 'comment', count: undefined },
        ]}
      />
    );
    expect(html).toContain('aria-label="Like"');
    expect(html).toContain('aria-label="Comment"');
    expect(html).not.toMatch(/>0</);
  });

  it('prints a count above 0', () => {
    const html = render(<EngagementBar actions={[{ type: 'like', count: 12 }]} />);
    expect(html).toContain('>12<');
  });
});

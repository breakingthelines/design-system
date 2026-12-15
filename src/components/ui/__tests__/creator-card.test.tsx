import { describe, expect, it } from 'vitest';

import { hasSlot, render, slotText } from '../../g5/__tests__/test-utils';
import { CreatorCard } from '../creator-card';

const item = {
  id: 'u1',
  name: 'Zach Lowy',
  handle: 'zachlowy',
  href: '/@zachlowy',
  verified: true,
};

describe('CreatorCard action slot', () => {
  it('is unchanged without an action', () => {
    const markup = render(<CreatorCard item={item} />);
    expect(hasSlot(markup, 'creator-action')).toBe(false);
    expect(markup).not.toContain('data-layout="row"');
  });

  it('renders a row with the meta line and the action outside the link', () => {
    const markup = render(
      <CreatorCard
        item={{ ...item, meta: '@zachlowy · 304 followers' }}
        action={<span>Follow</span>}
      />
    );
    expect(markup).toContain('data-layout="row"');
    expect(slotText(markup, 'creator-handle')).toBe('@zachlowy · 304 followers');
    expect(slotText(markup, 'creator-action')).toBe('Follow');
    expect(markup.indexOf('</a>')).toBeLessThan(markup.indexOf('data-slot="creator-action"'));
  });
});

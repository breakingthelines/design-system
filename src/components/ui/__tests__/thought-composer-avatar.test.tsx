import { describe, expect, it } from 'vitest';

import { ThoughtComposer, type ThoughtComposerProps } from '../thought-composer';
import { hasSlot, render } from './test-utils';

/*
 * `showAvatar` — the composer's viewer avatar, made suppressible for a
 * surface where it says nothing (the 332px live chat rail always posts as
 * the signed-in user).
 *
 * The default is `true`, so this file's last block is the regression guard
 * for every existing call site.
 */

function renderComposer(props: ThoughtComposerProps = {}): string {
  return render(<ThoughtComposer {...props} />);
}

describe('ThoughtComposer — the avatar is on by default', () => {
  it('renders the header row and the avatar with nothing asked for', () => {
    const markup = renderComposer();
    expect(hasSlot(markup, 'thought-composer-header')).toBe(true);
    expect(hasSlot(markup, 'avatar')).toBe(true);
    expect(markup).toContain('size-9');
  });

  it('falls back to initials', () => {
    // AvatarImage only mounts once the image loads, so the fallback is what
    // any server render shows regardless of `avatarUrl`.
    expect(renderComposer({ initials: 'ZL' })).toContain('ZL');
  });
});

describe('ThoughtComposer — the avatar suppressed', () => {
  it('drops the avatar', () => {
    const markup = renderComposer({ showAvatar: false, avatarUrl: 'https://example.test/z.png' });
    expect(hasSlot(markup, 'avatar')).toBe(false);
    expect(markup).not.toContain('size-9');
  });

  it('drops the whole header row when nothing else would fill it', () => {
    expect(hasSlot(renderComposer({ showAvatar: false }), 'thought-composer-header')).toBe(false);
  });

  it('keeps the header row when a name or handle still has to live there', () => {
    const markup = renderComposer({
      showAvatar: false,
      displayName: 'Zach Lowy',
      handle: 'zachlowy',
    });
    expect(hasSlot(markup, 'thought-composer-header')).toBe(true);
    expect(markup).toContain('Zach Lowy');
    expect(markup).toContain('@zachlowy');
    expect(hasSlot(markup, 'avatar')).toBe(false);
  });

  it('leaves the composer itself alone — placeholder and shell still render', () => {
    const markup = renderComposer({ showAvatar: false, placeholder: 'Say something' });
    expect(markup).toContain('Say something...');
  });
});

describe('ThoughtComposer — the default is today’s rendering', () => {
  it('matches an explicit showAvatar', () => {
    const props = { initials: 'ZL', displayName: 'Zach Lowy', handle: 'zachlowy' };
    expect(renderComposer({ ...props, showAvatar: true })).toBe(renderComposer(props));
  });

  it('is a no-op in compact mode, which never had an avatar', () => {
    expect(renderComposer({ compact: true, showAvatar: false })).toBe(
      renderComposer({ compact: true })
    );
  });
});

describe('ThoughtComposer — the placeholder ellipsis', () => {
  it('appends an ellipsis to a short placeholder', () => {
    expect(renderComposer({ placeholder: "What's happening" })).toContain(
      'What&#x27;s happening...'
    );
  });

  it('leaves a full-sentence placeholder alone', () => {
    const markup = renderComposer({ placeholder: 'Liverpool 2-1 Arsenal. Who stood out?' });
    expect(markup).toContain('Who stood out?');
    expect(markup).not.toContain('Who stood out?...');
  });
});

describe('ThoughtComposer — an attached card', () => {
  const card = <div data-testid="the-card" />;

  it('renders the attachment under the text', () => {
    const markup = renderComposer({ attachment: card });
    expect(hasSlot(markup, 'thought-composer-attachment')).toBe(true);
    expect(markup).toContain('data-testid="the-card"');
  });

  it('renders no attachment slot by default', () => {
    expect(hasSlot(renderComposer(), 'thought-composer-attachment')).toBe(false);
  });

  it('counts as content: Create is enabled with no text, from the first paint', () => {
    const withCard = renderComposer({ placeholder: 'Add a line', attachment: card });
    expect(createState(withCard)).toBe('enabled');
    // Without the card the composer starts collapsed, with no Create at all.
    expect(createState(renderComposer({ placeholder: 'Add a line' }))).toBe('absent');
  });

  it('hides the image and GIF controls, and keeps emoji', () => {
    const props = {
      onImageUpload: async () => 'x',
      gifs: [],
      onGifSearch: () => {},
      emojiEnabled: true,
    } as ThoughtComposerProps;
    const plain = renderComposer(props);
    const attached = renderComposer({ ...props, attachment: card });
    expect(plain).toContain('Add image');
    expect(attached).not.toContain('Add image');
    expect(plain).toMatch(/GIF/);
    expect(attached).not.toMatch(/Add GIF|aria-label="GIF/);
    expect(attached).toMatch(/emoji/i);
  });
});

function createState(markup: string): 'enabled' | 'disabled' | 'absent' {
  const m = markup.match(/<button[^>]*>(?:(?!<\/button>).)*Create(?:(?!<\/button>).)*<\/button>/s);
  if (!m) return 'absent';
  return /\sdisabled=""/.test(m[0].split('>')[0]) ? 'disabled' : 'enabled';
}

import { Plus } from '@phosphor-icons/react';
import { describe, expect, it } from 'vitest';

import { PitchIcon } from '../pitch-icon';
import {
  ThoughtComposer,
  ThoughtComposerToolbarButton,
  type ThoughtComposerProps,
} from '../thought-composer';
import { countSlot, hasSlot, render, sliceSlot } from './test-utils';

/*
 * The composer toolbar (owner's option C, from Gab's composer 3414:26818):
 * photo, GIF and emoji as 20px glyphs, then a hairline and whatever the host
 * adds (platform adds one "+" for game blocks). One 24px gap throughout, and
 * the touch area grows on a coarse pointer while the drawn size stays put.
 */

const MEDIA = {
  onImageClick: () => {},
  onGifClick: () => {},
  onEmojiClick: () => {},
} satisfies ThoughtComposerProps;

const plus = (
  <ThoughtComposerToolbarButton aria-label="Add a game block">
    <Plus weight="regular" className="size-5" />
  </ThoughtComposerToolbarButton>
);

function toolbar(props: ThoughtComposerProps = {}): string {
  const markup = render(<ThoughtComposer {...MEDIA} {...props} />);
  const slice = sliceSlot(markup, 'thought-composer-toolbar');
  if (!slice) throw new Error('no toolbar');
  return slice;
}

function buttonTags(markup: string): string[] {
  return markup.match(/<button[^>]*>/g) ?? [];
}

const label = (tag: string) => /aria-label="([^"]*)"/.exec(tag)?.[1];

describe('ThoughtComposer toolbar', () => {
  it('renders three glyphs then the host "+", in that order', () => {
    const bar = toolbar({ composerActions: plus });
    expect(buttonTags(bar).map(label)).toEqual([
      'Add image',
      'Add GIF',
      'Add emoji',
      'Add a game block',
    ]);
    expect(countSlot(bar, 'thought-composer-toolbar-button')).toBe(4);
  });

  it('draws GIF as a glyph, not set text', () => {
    const bar = toolbar();
    const gif =
      sliceSlot(
        bar.slice(bar.indexOf('aria-label="Add GIF"') - 200),
        'thought-composer-toolbar-button'
      ) ?? '';
    expect(gif).toContain('<svg');
    expect(gif).not.toMatch(/>GIF</);
  });

  it('spaces every control with one 24px gap and no fixed-width boxes', () => {
    const bar = toolbar({ composerActions: plus });
    expect(bar).toMatch(/data-slot="thought-composer-toolbar" class="[^"]*\bgap-6\b/);
    expect(bar).not.toMatch(/gap-9|min-w-8|min-w-11/);
  });

  it('draws each control at 20px on every pointer', () => {
    for (const tag of buttonTags(toolbar({ composerActions: plus }))) {
      expect(tag).toContain('size-5');
      expect(tag).not.toMatch(/pointer-coarse:(h|w|size|min-w|min-h)-/);
    }
  });

  it('grows the tap area to 44px on a coarse pointer, sized to meet the next one', () => {
    for (const tag of buttonTags(toolbar({ composerActions: plus }))) {
      expect(tag).toContain('pointer-coarse:after:h-11');
      expect(tag).toContain('pointer-coarse:after:w-[calc(100%+24px)]');
      expect(tag).toContain('pointer-coarse:after:-translate-x-1/2');
      expect(tag).toContain('pointer-coarse:after:content-[&quot;&quot;]');
    }
  });

  it('puts a hairline before host actions and none without them', () => {
    expect(hasSlot(toolbar({ composerActions: plus }), 'thought-composer-actions')).toBe(true);
    expect(toolbar({ composerActions: plus })).toContain('before:w-px');
    expect(hasSlot(toolbar(), 'thought-composer-actions')).toBe(false);
    expect(hasSlot(toolbar({ composerActions: () => null }), 'thought-composer-actions')).toBe(
      false
    );
  });

  it('uses 16px side padding on a phone and 28px from sm up', () => {
    const markup = render(<ThoughtComposer {...MEDIA} />);
    expect(markup).toMatch(
      /data-slot="thought-composer"[^>]*class="[^"]*px-4 py-5 sm:px-7 sm:py-7/
    );
  });
});

describe('PitchIcon', () => {
  it('draws in currentColor at Phosphor strokes and sizes', () => {
    expect(render(<PitchIcon />)).toContain('stroke="currentColor"');
    expect(render(<PitchIcon />)).toContain('stroke-width="16"');
    expect(render(<PitchIcon weight="bold" />)).toContain('stroke-width="24"');
    expect(render(<PitchIcon weight="light" />)).toContain('stroke-width="12"');
    expect(render(<PitchIcon size={14} />)).toContain('width="14"');
    expect(render(<PitchIcon />)).toContain('viewBox="0 0 256 256"');
  });

  it('names itself only when given alt text, like a Phosphor icon', () => {
    expect(render(<PitchIcon alt="Lineup" />)).toContain('<title>Lineup</title>');
    expect(render(<PitchIcon />)).not.toContain('<title>');
  });
});

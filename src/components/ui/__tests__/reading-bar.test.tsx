import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ReadingBar, formatReadingBarTime, type ReadingBarProps } from '../reading-bar';
import { getSlotAttr, hasSlot, render, sliceSlot, slotText } from './test-utils';

type AnyProps = Record<string, unknown> & { children?: React.ReactNode };

/**
 * The unit project has no DOM. ReadingBar holds no hooks, so calling it returns
 * its element tree and we can find an element and invoke its handler directly.
 */
function findAll(node: React.ReactNode, match: (props: AnyProps) => boolean, out: AnyProps[] = []) {
  if (Array.isArray(node)) {
    node.forEach((child) => findAll(child, match, out));
  } else if (React.isValidElement(node)) {
    const props = node.props as AnyProps;
    if (match(props)) out.push(props);
    findAll(props.children, match, out);
  }
  return out;
}

function baseProps(over: Partial<ReadingBarProps> = {}): ReadingBarProps {
  return {
    focused: true,
    onFocusedChange: vi.fn(),
    fontSize: 'md',
    onFontSizeChange: vi.fn(),
    player: { state: 'none' },
    ...over,
  };
}

const readyPlayer = (over: Record<string, unknown> = {}) =>
  ({
    state: 'ready',
    playing: false,
    currentTime: 12,
    duration: 589,
    speed: 1,
    onToggle: vi.fn(),
    onSkip: vi.fn(),
    onSeek: vi.fn(),
    onCycleSpeed: vi.fn(),
    ...over,
  }) as ReadingBarProps['player'];

/** Player states are inner components; call the one the bar mounted to get its tree. */
function expandPlayer(tree: React.ReactNode): React.ReactNode {
  const el = findAllElements(tree, (e) => (e.props as AnyProps).player !== undefined)[0];
  return (el.type as (p: unknown) => React.ReactNode)(el.props);
}

function findAllElements(
  node: React.ReactNode,
  match: (el: React.ReactElement) => boolean,
  out: React.ReactElement[] = []
) {
  if (Array.isArray(node)) {
    node.forEach((child) => findAllElements(child, match, out));
  } else if (React.isValidElement(node)) {
    if (match(node)) out.push(node);
    findAllElements((node.props as AnyProps).children, match, out);
  }
  return out;
}

const slot = (tree: React.ReactNode, name: string) =>
  findAll(tree, (p) => p['data-slot'] === name)[0];

describe('ReadingBar', () => {
  it('formats times as m:ss', () => {
    expect(formatReadingBarTime(12)).toBe('0:12');
    expect(formatReadingBarTime(589)).toBe('9:49');
    expect(formatReadingBarTime(300)).toBe('5:00');
    expect(formatReadingBarTime(NaN)).toBe('0:00');
  });

  it('draws the switch as a named switch and reports aria-checked', () => {
    const on = render(<ReadingBar {...baseProps({ focused: true })} />);
    expect(on).toMatch(/role="switch"[^>]*aria-checked="true"/);
    expect(on).toContain('aria-label="Focused Reading"');
    expect(render(<ReadingBar {...baseProps({ focused: false })} />)).toContain(
      'aria-checked="false"'
    );
  });

  it('off: the label is the plain words at full strength, no bold halves, nothing dimmed', () => {
    const m = render(<ReadingBar {...baseProps({ focused: false })} />);
    const label = sliceSlot(m, 'reading-bar-switch-label') ?? '';
    expect(label).toContain('Focused Reading');
    expect(label).not.toContain('<b');
    expect(label).toContain('text-white');
    expect(label).not.toMatch(/entity-muted|font-light|opacity/);
    // The off switch keeps its knob at full opacity.
    const glyph = sliceSlot(m, 'reading-bar-switch-glyph') ?? '';
    expect(glyph).not.toMatch(/fill-opacity|linearGradient/);
  });

  it('on: the label shows the bold-first halves reading Focused Reading', () => {
    const m = render(<ReadingBar {...baseProps({ focused: true })} />);
    const label = sliceSlot(m, 'reading-bar-switch-label') ?? '';
    expect(label.replace(/<[^>]+>/g, '')).toBe('Focused Reading');
    expect(label).toContain('<b');
    expect(m).not.toContain('Bionic');
    // Flat knob: no gradient anywhere in the switch.
    expect(m).not.toContain('linearGradient');
  });

  it('sets Aa as text at the size of the size label, not as an icon', () => {
    const m = render(<ReadingBar {...baseProps({ fontSize: 'lg' })} />);
    const aa = sliceSlot(m, 'reading-bar-aa') ?? '';
    expect(aa.replace(/<[^>]+>/g, '').trim()).toBe('Aa');
    expect(aa).toContain('text-xs');
    expect(aa).not.toContain('<svg');
  });

  it('toggles through onFocusedChange', () => {
    const props = baseProps({ focused: false });
    const tree = ReadingBar(props);
    (slot(tree, 'reading-bar-switch').onClick as () => void)();
    expect(props.onFocusedChange).toHaveBeenCalledWith(true);
  });

  it('shows the current size in the trigger name and lists Small, Medium, Large', () => {
    const props = baseProps({ fontSize: 'lg' });
    const m = render(<ReadingBar {...props} />);
    expect(m).toContain('aria-label="Text size: Large"');
    const tree = ReadingBar(props);
    const items = findAll(
      tree,
      (p) => typeof p.value === 'string' && typeof p.children === 'string'
    );
    expect(items.map((p) => p.children)).toEqual(['Small', 'Medium', 'Large']);
    // Picking a size closes the menu.
    expect(items.every((p) => p.closeOnClick === true)).toBe(true);
    const group = findAll(tree, (p) => typeof p.onValueChange === 'function')[0];
    (group.onValueChange as (v: string) => void)('sm');
    expect(props.onFontSizeChange).toHaveBeenCalledWith('sm');
  });

  it('ready: renders 0:12 / 9:49 and the named controls', () => {
    const m = render(<ReadingBar {...baseProps({ player: readyPlayer() })} />);
    expect(slotText(m, 'reading-bar-time')).toBe('0:12 / 9:49');
    for (const name of [
      'Play',
      'Rewind 15 seconds',
      'Forward 15 seconds',
      'Playback speed',
      'Seek',
    ]) {
      expect(m).toContain(`aria-label="${name}"`);
    }
    expect(slotText(m, 'reading-bar-speed')).toBe('1x');
    expect(
      render(<ReadingBar {...baseProps({ player: readyPlayer({ playing: true }) })} />)
    ).toContain('aria-label="Pause"');
  });

  it('ready: callbacks fire for toggle, skip, seek and speed', () => {
    const player = readyPlayer() as Extract<ReadingBarProps['player'], { state: 'ready' }>;
    const tree = ReadingBar(baseProps({ player }));
    const out = expandPlayer(tree);
    (slot(out, 'reading-bar-play').onClick as () => void)();
    (slot(out, 'reading-bar-back').onClick as () => void)();
    (slot(out, 'reading-bar-forward').onClick as () => void)();
    (slot(out, 'reading-bar-speed').onClick as () => void)();
    const seekEl = findAllElements(out, (e) => (e.props as AnyProps).onSeek !== undefined)[0];
    const seekOut = (seekEl.type as (p: unknown) => React.ReactElement)(seekEl.props);
    const seek = seekOut.props as AnyProps;
    (seek.onChange as (e: unknown) => void)({
      currentTarget: { value: '100' },
    });
    expect(player.onToggle).toHaveBeenCalled();
    expect(player.onSkip).toHaveBeenNthCalledWith(1, -15);
    expect(player.onSkip).toHaveBeenNthCalledWith(2, 15);
    expect(player.onCycleSpeed).toHaveBeenCalled();
    expect(player.onSeek).toHaveBeenCalledWith(100);
  });

  it('ready: seek is a 2px line, white played on grey-500, never red', () => {
    const m = render(<ReadingBar {...baseProps({ player: readyPlayer() })} />);
    const seek = sliceSlot(m, 'reading-bar-seek') ?? '';
    expect(seek).toContain('#fff');
    expect(seek).toContain('#807c7c');
    expect(seek).not.toContain('#2b2b2b');
    expect(seek).toContain('100% 2px');
    expect(seek.toLowerCase()).not.toMatch(/red|#eb0000/);
    expect(getSlotAttr(m, 'reading-bar-seek', 'max')).toBe('589');
  });

  it('ready: skip buttons are circular arrows with the skipped seconds set in them', () => {
    const m = render(<ReadingBar {...baseProps({ player: readyPlayer() })} />);
    for (const name of ['reading-bar-back', 'reading-bar-forward']) {
      const el = sliceSlot(m, name) ?? '';
      expect(el).toContain('size-[26px]');
      expect(el.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, '')).toBe('15');
    }
    expect(m).not.toContain('Clock');
  });

  it('lays out one row from md up and two rows on a phone, both rows edge to edge', () => {
    const m = render(<ReadingBar {...baseProps({ player: readyPlayer() })} />);
    const bar = sliceSlot(m, 'reading-bar') ?? '';
    expect(bar).toContain('md:flex-nowrap');
    expect(bar).toContain('gap-y-1');
    const opts = sliceSlot(m, 'reading-bar-options') ?? '';
    expect(opts).toContain('w-full');
    expect(opts).toContain('justify-between');
    expect(opts).toContain('md:contents');
    expect(sliceSlot(m, 'reading-bar-player') ?? '').toContain('w-full');
  });

  it('locked: renders the offer in one button and calls onUnlock', () => {
    const onUnlock = vi.fn();
    const player = {
      state: 'locked',
      durationSeconds: 589,
      onUnlock,
      unlockLabel: 'Sign in to listen',
    } as const;
    const m = render(<ReadingBar {...baseProps({ player })} />);
    const text = m.replace(/<[^>]+>/g, '|');
    expect(text).toContain('Listen to this article');
    expect(text).toContain('9:49');
    expect(text).toContain('Pro');
    expect(m).toContain('aria-label="Sign in to listen"');
    expect(hasSlot(m, 'reading-bar-time')).toBe(false);
    const tree = ReadingBar(baseProps({ player }));
    const out = expandPlayer(tree) as React.ReactElement<AnyProps>;
    (out.props.onClick as () => void)();
    expect(onUnlock).toHaveBeenCalled();
  });

  it('none: draws no player slot and no lock', () => {
    const m = render(<ReadingBar {...baseProps()} />);
    expect(hasSlot(m, 'reading-bar-player')).toBe(false);
    expect(m).not.toContain('Listen to this article');
    expect(m).not.toContain('Pro');
  });

  it('uses no all-caps tracked labels', () => {
    for (const player of [readyPlayer(), { state: 'none' } as const]) {
      const m = render(<ReadingBar {...baseProps({ player })} />);
      expect(m).not.toContain('uppercase');
      expect(m).not.toMatch(/tracking-\[0\./);
    }
  });

  it('gives every control a 44px touch hit area and manipulation touch action', () => {
    const m = render(<ReadingBar {...baseProps({ player: readyPlayer() })} />);
    expect(m).toContain('touch-manipulation');
    expect(m).toContain('pointer-coarse:after:h-11');
    expect(m).toContain('pointer-coarse:h-11');
  });

  it('locked: hides the length when it is unknown', () => {
    const player = {
      state: 'locked',
      durationSeconds: 0,
      onUnlock: vi.fn(),
      unlockLabel: 'Sign in to listen',
    } as const;
    const m = render(<ReadingBar {...baseProps({ player })} />);
    expect(hasSlot(m, 'reading-bar-locked-length')).toBe(false);
    expect(m).not.toContain('0:00');
  });

  it('skip and speed controls are real touch boxes, not overlapping ::after areas', () => {
    const m = render(<ReadingBar {...baseProps({ player: readyPlayer() })} />);
    for (const slot of ['reading-bar-back', 'reading-bar-speed', 'reading-bar-forward']) {
      const el = sliceSlot(m, slot);
      expect(el).toContain('pointer-coarse:min-w-9');
      expect(el).toContain('pointer-coarse:min-h-11');
      expect(el).not.toContain('after:');
    }
  });
});

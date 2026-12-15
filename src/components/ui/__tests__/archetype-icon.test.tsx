import { describe, expect, it } from 'vitest';

import { ARCHETYPE_GLYPHS } from '../archetype-icon-glyphs';
import { ArchetypeIcon, ARCHETYPE_ICON_IDS, hasArchetypeIcon } from '../archetype-icon';
import { getSlotAttr, hasSlot, render, sliceSlot } from './test-utils';

// The registry's archetypes, in display order (game.archetypes, 2026-12-15).
const REGISTRY_IDS = [
  'box-threat',
  'poacher',
  'clinical',
  'target-forward',
  'target-man',
  'carrying-forward',
  'ball-runner',
  'dribbler',
  'wide-creator',
  'inside-forward',
  'wide-threat',
  'link-forward',
  'presser',
  'pressing-forward',
  'metronome',
  'conductor',
  'engine',
  'two-way',
  'ball-winner',
  'final-ball',
  'playmaker',
  'late-runner',
  'goal-threat',
  'screen',
  'line-breaker',
  'stopper',
  'interceptor',
  'distributor',
  'quarterback',
  'overlapper',
  'wide-provider',
  'composed',
  'clean-defender',
  'duel-winner',
  'lockdown',
  'aerial',
];

describe('ArchetypeIcon', () => {
  it('has a glyph for every registry archetype and no others', () => {
    expect(ARCHETYPE_ICON_IDS).toHaveLength(REGISTRY_IDS.length);
    expect(new Set(ARCHETYPE_ICON_IDS)).toEqual(new Set(REGISTRY_IDS));
  });

  it('gives every archetype its own drawing', () => {
    const drawings = new Set(REGISTRY_IDS.map((id) => JSON.stringify(ARCHETYPE_GLYPHS[id])));
    expect(drawings.size).toBe(REGISTRY_IDS.length);
  });

  it('cuts the glyph out of the hexagon with a mask', () => {
    const m = render(<ArchetypeIcon archetypeId="dribbler" />);
    expect(getSlotAttr(m, 'archetype-icon', 'data-variant')).toBe('glyph');
    const id = /<mask id="([^"]+)"/.exec(m)?.[1];
    expect(id).toBeTruthy();
    expect(sliceSlot(m, 'archetype-icon-hexagon')).toContain(`mask="url(#${id})"`);
    expect(sliceSlot(m, 'archetype-icon-hexagon')).toContain('fill="currentColor"');
  });

  it('draws the hexagon alone for an unknown id', () => {
    const m = render(<ArchetypeIcon archetypeId="not-an-archetype" />);
    expect(getSlotAttr(m, 'archetype-icon', 'data-variant')).toBe('fallback');
    expect(m).not.toContain('<mask');
    expect(hasSlot(m, 'archetype-icon-hexagon')).toBe(true);
    expect(hasArchetypeIcon('not-an-archetype')).toBe(false);
    expect(hasArchetypeIcon('toString')).toBe(false);
  });

  it('draws an override image in the same box with no hexagon', () => {
    const m = render(<ArchetypeIcon archetypeId="dribbler" size={24} src="https://x/y.png" />);
    expect(getSlotAttr(m, 'archetype-icon', 'data-variant')).toBe('image');
    expect(sliceSlot(m, 'archetype-icon-image')).toContain('src="https://x/y.png"');
    expect(hasSlot(m, 'archetype-icon-hexagon')).toBe(false);
    expect(sliceSlot(m, 'archetype-icon')).toContain('width:24px;height:24px');
  });

  it('is decorative unless given a label', () => {
    expect(
      getSlotAttr(render(<ArchetypeIcon archetypeId="aerial" />), 'archetype-icon', 'aria-hidden')
    ).toBe('true');
    const named = render(<ArchetypeIcon archetypeId="aerial" label="Aerial" />);
    expect(getSlotAttr(named, 'archetype-icon', 'role')).toBe('img');
    expect(getSlotAttr(named, 'archetype-icon', 'aria-label')).toBe('Aerial');
  });

  it('keeps every glyph on the 24 grid inside the hexagon', () => {
    for (const id of REGISTRY_IDS) {
      for (const part of ARCHETYPE_GLYPHS[id]!) {
        const d = typeof part === 'string' ? part : 'd' in part ? part.d : '';
        // Arc commands carry flags and radii, so check only M/L/H/V/C/Q coordinates.
        const nums = d
          .replace(/A[^A-Za-z]*/g, '')
          .match(/-?\d+(\.\d+)?/g)
          ?.map(Number);
        for (const n of nums ?? []) {
          expect(n, `${id}: ${d}`).toBeGreaterThanOrEqual(5.5);
          expect(n, `${id}: ${d}`).toBeLessThanOrEqual(18.75);
        }
      }
    }
  });
});

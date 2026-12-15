import { describe, expect, it } from 'vitest';

import {
  Governor,
  SLOW_FRAMES,
  TIERS,
  mapPageToLayout,
  resolveLayout,
  startingMode,
  stepDown,
} from './quality';

const fine = { coarsePointer: false, webgl2: true, deviceMemory: 8, cores: 8 };

describe('startingMode', () => {
  it('fine pointer starts high', () => expect(startingMode(fine)).toBe('high'));
  it('coarse pointer starts mid', () =>
    expect(startingMode({ ...fine, coarsePointer: true })).toBe('mid'));
  it('under 4GB or under 4 cores starts low', () => {
    expect(startingMode({ ...fine, deviceMemory: 3 })).toBe('low');
    expect(startingMode({ ...fine, cores: 2 })).toBe('low');
    expect(startingMode({ ...fine, coarsePointer: true, deviceMemory: 2 })).toBe('low');
  });
  it('an absent deviceMemory is not a failure', () =>
    expect(startingMode({ ...fine, deviceMemory: undefined })).toBe('high'));
  it('no WebGL2 is the strip curl, whatever was asked for', () => {
    expect(startingMode({ ...fine, webgl2: false })).toBe('2d');
    expect(startingMode({ ...fine, webgl2: false }, 'high')).toBe('2d');
  });
  it('2d can be asked for', () => expect(startingMode(fine, '2d')).toBe('2d'));
  it('a pinned tier wins on a capable device', () =>
    expect(startingMode({ ...fine, coarsePointer: true }, 'high')).toBe('high'));
});

describe('tiers', () => {
  it('match the spec table', () => {
    expect(TIERS.high).toMatchObject({
      sx: 40,
      sy: 16,
      dpr: 2,
      shw: 64,
      shh: 16,
      grain: 1,
      faceWidth: 1024,
    });
    expect(TIERS.mid).toMatchObject({
      sx: 24,
      sy: 10,
      dpr: 1.5,
      shw: 48,
      shh: 8,
      grain: 1,
      faceWidth: 768,
    });
    expect(TIERS.low).toMatchObject({
      sx: 14,
      sy: 6,
      dpr: 1,
      shw: 32,
      shh: 4,
      grain: 0,
      faceWidth: 768,
    });
  });
  it('steps down one tier at a time, then to 2d', () => {
    expect(stepDown('high')).toBe('mid');
    expect(stepDown('mid')).toBe('low');
    expect(stepDown('low')).toBe('2d');
    expect(stepDown('2d')).toBe('2d');
  });
});

describe('Governor', () => {
  const feed = (g: Governor, ms: number, n: number) => {
    for (let i = 0; i < n; i++) g.frame(ms);
  };

  it('holds when frames are on time', () => {
    const g = new Governor('high');
    feed(g, 16.7, 500);
    expect(g.pending).toBeNull();
    expect(g.rest()).toBeNull();
  });

  it('asks for a step down after 40 slow frames in a row, and applies it only at rest', () => {
    const g = new Governor('high');
    feed(g, 40, SLOW_FRAMES + 20);
    expect(g.pending).toBe('mid');
    expect(g.mode).toBe('high');
    expect(g.rest()).toBe('mid');
    expect(g.mode).toBe('mid');
  });

  it('a short burst of slow frames does not trip it', () => {
    const g = new Governor('high');
    feed(g, 60, 10);
    feed(g, 16.7, 100);
    feed(g, 60, 10);
    expect(g.pending).toBeNull();
  });

  it('never steps back up, and goes to 2d when low is still failing', () => {
    const g = new Governor('low');
    feed(g, 50, 100);
    expect(g.rest()).toBe('2d');
    feed(g, 8, 500);
    expect(g.rest()).toBeNull();
    expect(g.mode).toBe('2d');
  });

  it('a pinned tier never steps down', () => {
    const g = new Governor('high', true);
    feed(g, 50, 200);
    expect(g.rest()).toBeNull();
  });

  it('a lost context goes to 2d at once', () => {
    const g = new Governor('mid');
    expect(g.contextLost()).toBe('2d');
    expect(g.mode).toBe('2d');
  });
});

describe('layout', () => {
  it('spread at 1.05 aspect and 700px, otherwise one page', () => {
    expect(resolveLayout(1280, 800)).toBe('spread');
    expect(resolveLayout(390, 844)).toBe('single');
    expect(resolveLayout(640, 400)).toBe('single'); // wide aspect, under 700px
    expect(resolveLayout(900, 900)).toBe('single'); // square is under 1.05
    expect(resolveLayout(1000, 950)).toBe('spread');
  });

  it('keeps the same face on the right when the layout swaps', () => {
    expect(mapPageToLayout(0, 'spread', 'single')).toBe(0);
    expect(mapPageToLayout(2, 'spread', 'single')).toBe(4);
    expect(mapPageToLayout(4, 'single', 'spread')).toBe(2);
    expect(mapPageToLayout(3, 'single', 'spread')).toBe(2);
    expect(mapPageToLayout(3, 'spread', 'spread')).toBe(3);
  });
});

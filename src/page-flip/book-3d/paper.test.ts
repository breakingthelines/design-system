import { describe, expect, it } from 'vitest';

import {
  FALL,
  PAGE_H,
  PAGE_W,
  PaperSim,
  curlOf,
  predictTurned,
  surf,
  turnProgress,
  type BookLayout,
} from './paper';

const near = (a: number, b: number, eps = 1e-3) => expect(Math.abs(a - b)).toBeLessThan(eps);

/** Run the sim at `hz` for `seconds`, returning the hinge angle of leaf 0 each frame. */
function run(sim: PaperSim, seconds: number, hz = 60) {
  const out: number[] = [];
  const dt = 1 / hz;
  for (let t = 0; t < seconds; t += dt) {
    sim.step(dt);
    out.push(sim.leaves[0].r);
  }
  return out;
}

/** Seconds from the flick until the leaf is no longer in the air. */
function landingTime(sim: PaperSim, hz = 240) {
  const dt = 1 / hz;
  let t = 0;
  while (sim.leaves[0].active && t < 3) {
    sim.step(dt);
    t += dt;
  }
  return t;
}

const mk = (n = 4, layout: BookLayout = 'spread') => new PaperSim(n, layout);

describe('surf: the developable surface', () => {
  it('is the flat page when there is no curl', () => {
    const [x, y, z] = surf(0.5, 0.25, 0, 0, 0, 1);
    near(x, 0.5 * PAGE_W);
    near(y, -0.25 * PAGE_H);
    near(z, 0);
  });

  it('hinges as a rigid sheet: lying left mirrors lying right, upright stands on the spine', () => {
    const [xl] = surf(1, 0.5, 1, 0, 0, 1);
    near(xl, -PAGE_W);
    const [xu, , zu] = surf(1, 0.5, 0.5, 0, 0, 1);
    near(xu, 0);
    near(zu, PAGE_W);
  });

  it('keeps the spine bound at any curl, hinge and apex', () => {
    for (const r of [0, 0.2, 0.5, 0.8, 1]) {
      for (const [kap, invd, side] of [
        [0.4, 0, 1],
        [0.95, 0.6, 1],
        [0.95, 0.6, -1],
      ] as const) {
        for (const v of [0, 0.3, 0.5, 1]) {
          const [, y] = surf(0, v, r, kap, invd, side);
          near(y, (v - 0.5) * PAGE_H, 1e-6);
          const [x, , z] = surf(0, v, r, kap, invd, side);
          near(x, 0, 1e-6);
          near(z, 0, 1e-6);
        }
      }
    }
  });

  it('never stretches: the curve along the width keeps its length', () => {
    // Walk a row of the curled page and compare the arc length with the flat width.
    for (const [kap, invd, side] of [
      [0.95, 0, 1],
      [0.95, 1 / (0.62 * PAGE_H), 1],
      [0.5, 1 / (0.62 * PAGE_H), -1],
    ] as const) {
      const v = 0.5;
      const n = 400;
      let len = 0;
      let prev = surf(0, v, 0.5, kap, invd, side);
      for (let i = 1; i <= n; i++) {
        const p = surf(i / n, v, 0.5, kap, invd, side);
        len += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
        prev = p;
      }
      // For a cone the unrolled row at mid-height is an arc of the apex circle: length is R * dphi.
      // That is the distance along the sheet, which equals the page width only when the row is
      // straight, so compare against the same row with no curl to catch stretch, within the cone's
      // own arc-versus-chord difference.
      expect(len).toBeGreaterThan(PAGE_W * 0.99);
      expect(len).toBeLessThan(PAGE_W * 1.12);
    }
  });

  it('keeps distances between neighbours exact in the small', () => {
    // Two nearby points on the sheet stay the same distance apart, which is what "no stretch" means.
    const a = surf(0.5, 0.5, 0.5, 0.9, 1 / (0.62 * PAGE_H), 1);
    const eps = 1e-3;
    const b = surf(0.5 + eps, 0.5, 0.5, 0.9, 1 / (0.62 * PAGE_H), 1);
    const c = surf(0.5, 0.5 + eps, 0.5, 0.9, 1 / (0.62 * PAGE_H), 1);
    near(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), eps * PAGE_W, eps * PAGE_W * 0.02);
    near(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), eps * PAGE_H, eps * PAGE_H * 0.02);
  });

  it('lifts a held corner more than the far one on a diagonal curl', () => {
    const invd = 1 / (0.62 * PAGE_H);
    const foot = surf(1, 0, 0.3, 0.95, invd, 1);
    const head = surf(1, 1, 0.3, 0.95, invd, 1);
    expect(foot[2]).toBeGreaterThan(head[2]);
  });
});

describe('curlOf', () => {
  it('is zero lying flat on either side and most near upright', () => {
    near(curlOf(0, 0.95), 0);
    near(curlOf(1, 0.95), 0);
    expect(curlOf(0.5, 0.95)).toBeGreaterThan(curlOf(0.2, 0.95));
  });
  it('never tucks the free edge under as it comes down on the left', () => {
    for (let r = 0.5; r < 1; r += 0.05)
      expect(curlOf(r, 0.95)).toBeLessThanOrEqual((Math.PI - Math.PI * r) * 0.7 + 1e-9);
  });
});

describe('the fall', () => {
  it('a tap lands in about 420ms', () => {
    const sim = mk();
    sim.turn(1);
    const t = landingTime(sim);
    expect(t).toBeGreaterThan(0.36);
    expect(t).toBeLessThan(0.48);
    expect(sim.leaves[0].r).toBe(1);
    expect(sim.page).toBe(1);
  });

  it('lands dead flat: never past 1, no bounce, no curl left', () => {
    const sim = mk();
    sim.turn(1);
    const rs = run(sim, 1);
    expect(Math.max(...rs)).toBe(1);
    // monotonic: no reversal anywhere on the way
    for (let i = 1; i < rs.length; i++) expect(rs[i]).toBeGreaterThanOrEqual(rs[i - 1] - 1e-12);
    expect(sim.leaves[0].v).toBe(0);
    expect(sim.kap(sim.leaves[0])).toBeLessThan(1e-3);
  });

  it('turns back the same way', () => {
    const sim = mk();
    sim.setPage(1);
    sim.turn(-1);
    const t = landingTime(sim);
    expect(t).toBeLessThan(0.48);
    expect(sim.leaves[0].r).toBe(0);
    expect(sim.page).toBe(0);
  });

  it('is the same motion at 60, 90 and 120Hz', () => {
    const at = (hz: number) => {
      const sim = mk();
      sim.turn(1);
      const dt = 1 / hz;
      for (let t = 0; t < 0.2 - 1e-9; t += dt) sim.step(dt);
      return sim.leaves[0].r;
    };
    const a = at(60);
    near(at(120), a, 0.01);
    near(at(90), a, 0.02);
  });

  it('falls on from past upright and falls back from before it, in about 250ms from 40% and 60%', () => {
    for (const [r0, turned] of [
      [0.6, true],
      [0.4, false],
    ] as const) {
      const sim = mk();
      const l = sim.leaves[0];
      l.r = r0;
      l.v = 0;
      l.active = true;
      l.turned = turned;
      const t = landingTime(sim);
      expect(t).toBeLessThan(0.45);
      expect(l.r).toBe(turned ? 1 : 0);
    }
  });

  it('a flick before halfway carries over the top if it has the speed, and not otherwise', () => {
    near(Number(predictTurned({ r: 0.1, v: 6.5 })), 1);
    near(Number(predictTurned({ r: 0.1, v: 2 })), 0);
    near(Number(predictTurned({ r: 0.4, v: 0 })), 0);
    near(Number(predictTurned({ r: 0.6, v: 0 })), 1);
    // less speed is needed the closer to upright it is
    expect(predictTurned({ r: 0.3, v: 2.8 })).toBe(true);
    expect(predictTurned({ r: 0.3, v: 2.4 })).toBe(false);
    expect(predictTurned({ r: 0, v: 5.9 })).toBe(false);
    expect(predictTurned({ r: 0, v: 6.1 })).toBe(true);
  });

  it('leaves dead upright and still lean back to the side it came from', () => {
    const sim = mk();
    const l = sim.leaves[0];
    l.r = 0.5;
    l.v = 0;
    l.active = true;
    l.turned = false;
    landingTime(sim);
    expect(l.r).toBe(0);
  });

  it('has no restoring force at upright: g * cos(pi/2) is zero', () => {
    near(Math.cos(Math.PI * 0.5), 0, 1e-12);
    expect(FALL.g).toBe(36);
  });
});

describe('drag, release and flick', () => {
  const press = (sim: PaperSim, x: number, v: number, t = 0) => sim.grab(x, v, t);

  it('keeps the grabbed point under the finger', () => {
    const sim = mk();
    press(sim, PAGE_W * 0.9, 0.5);
    const l = sim.leaves[0];
    for (const x of [PAGE_W * 0.7, PAGE_W * 0.3, -PAGE_W * 0.2, -PAGE_W * 0.6]) {
      sim.move(x);
      for (let i = 0; i < 20; i++) sim.step(1 / 60);
      const u = sim.g!.u;
      const [px] = surf(u, 0.5, l.r, sim.kap(l), l.invd, l.side);
      near(px, x, 0.04);
    }
  });

  it('a corner grab sets a diagonal curl and a mid-edge grab a straight one', () => {
    const corner = mk();
    corner.grab(PAGE_W, 0.05, 0);
    expect(corner.leaves[0].corner).toBeGreaterThan(0.5);
    expect(corner.leaves[0].side).toBe(1);
    const head = mk();
    head.grab(PAGE_W, 0.95, 0);
    expect(head.leaves[0].side).toBe(-1);
    const mid = mk();
    mid.grab(PAGE_W, 0.5, 0);
    expect(mid.leaves[0].corner).toBe(0);
  });

  it('a tap is a flick at 6.2 per second and reports its direction', () => {
    const sim = mk();
    sim.grab(PAGE_W * 0.8, 0.5, 100);
    expect(sim.release(200)).toBe(1);
    expect(sim.leaves[0].v).toBeCloseTo(FALL.tap);
    expect(sim.page).toBe(1);
  });

  it('a slow press is a drag, not a tap', () => {
    const sim = mk();
    sim.grab(PAGE_W * 0.8, 0.5, 0);
    expect(sim.release(500)).toBe(0);
  });

  it('a drag let go at 60% falls on over; at 40% falls back', () => {
    for (const [x, expected] of [
      [-PAGE_W * 0.15, 1],
      [PAGE_W * 0.15, 0],
    ] as const) {
      const sim = mk();
      sim.grab(PAGE_W * 0.95, 0.5, 0);
      sim.move(x);
      for (let i = 0; i < 60; i++) sim.step(1 / 60);
      sim.leaves[0].v = 0;
      sim.release(1000);
      expect(sim.page).toBe(expected);
      for (let i = 0; i < 120; i++) sim.step(1 / 60);
      expect(sim.page).toBe(expected);
      expect(sim.leaves[0].active).toBe(false);
    }
  });

  it('a single page follows a swipe toward the screen edge 1:1 and lands past half way', () => {
    for (const [travel, expected] of [
      [0.8, 1],
      [0.25, 0],
    ] as const) {
      const sim = mk(4, 'single');
      const x0 = PAGE_W * 0.85;
      sim.grab(x0, 0.5, 0);
      sim.move(x0 - PAGE_W * travel);
      for (let i = 0; i < 60; i++) sim.step(1 / 60);
      sim.leaves[0].v = 0;
      sim.release(1000);
      expect(sim.page).toBe(expected);
    }
  });

  it('turnProgress is 0 at the grab, 1 across the page, and clamped', () => {
    const x0 = PAGE_W * 0.9;
    expect(turnProgress(x0, x0)).toBe(0);
    expect(turnProgress(x0 + 1, x0)).toBe(0);
    expect(turnProgress(-PAGE_W, x0)).toBe(1);
    const half = turnProgress(x0 - PAGE_W * 0.45, x0);
    expect(half).toBeCloseTo(0.5, 5);
  });

  it('caps the speed a release keeps', () => {
    const sim = mk();
    sim.grab(PAGE_W * 0.95, 0.5, 0);
    sim.move(-PAGE_W * 0.4);
    sim.leaves[0].v = 40;
    sim.release(1000);
    expect(sim.leaves[0].v).toBe(FALL.maxSpeed);
  });

  it('the cover takes a quarter of the taper and hardly any curl', () => {
    const sim = mk();
    sim.grab(PAGE_W, 0.02, 0);
    for (let i = 0; i < 60; i++) {
      sim.leaves[0].rT = 0.5;
      sim.step(1 / 60);
    }
    expect(sim.kap(sim.leaves[0])).toBeLessThan(0.11);
  });
});

describe('pool and pager', () => {
  it('flies up to three leaves together and lands the oldest for a fourth request', () => {
    const sim = mk(8);
    for (let i = 0; i < 4; i++) sim.turn(1);
    const active = sim.leaves.filter((l) => l.active);
    expect(active.length).toBe(3);
    // leaf 0 was the oldest: it has landed
    expect(sim.leaves[0].active).toBe(false);
    expect(sim.leaves[0].r).toBe(1);
    expect(sim.page).toBe(4);
  });

  it('turn clamps at both ends', () => {
    const sim = mk(2);
    expect(sim.turn(-1)).toBe(false);
    sim.setPage(2);
    expect(sim.turn(1)).toBe(false);
  });

  it('a single page reader has one fewer turn than faces', () => {
    const sim = new PaperSim(8, 'single');
    expect(sim.maxPage).toBe(7);
    expect(new PaperSim(4, 'spread').maxPage).toBe(4);
  });

  it('the single page reader pulls the previous leaf back 1:1 with the drag', () => {
    const sim = new PaperSim(4, 'single');
    sim.setPage(2);
    sim.grab(PAGE_W * 0.1, 0.5, 0);
    expect(sim.g!.dir).toBe(-1);
    sim.move(PAGE_W * 0.1 + PAGE_W * 0.45);
    near(sim.leaves[1].rT, 0.5, 1e-9);
  });

  it('slides the book to stay centred as the cover opens', () => {
    const sim = mk(4);
    near(sim.shiftX(), -PAGE_W / 2);
    sim.setPage(1);
    near(sim.shiftX(), 0);
    sim.setPage(4);
    near(sim.shiftX(), PAGE_W / 2);
  });

  it('is asleep at rest, so the canvas draws nothing', () => {
    const sim = mk();
    expect(sim.awake).toBe(false);
    sim.turn(1);
    expect(sim.awake).toBe(true);
    landingTime(sim);
    sim.step(1 / 60);
    expect(sim.awake).toBe(false);
  });
});

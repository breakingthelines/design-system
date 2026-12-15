// Paper model for the page turn: the surface, the fall and the gestures.
// Pure TypeScript, no three, no DOM, so it is unit tested and shared by the
// WebGL view, the shadow splat, the drag solver and the 2D strip fallback.
//
// A leaf is a sheet of paper bound along one edge. Paper bends and never
// stretches, so the only shapes it takes are developable ones: a cone (or its
// limit, a cylinder) touching the page plane along the spine. A released leaf
// is a hinge under gravity, not a spring to a target.

/** Page size in world units: the DS page, 1.28 x 1.71. */
export const PAGE_W = 1.28;
export const PAGE_H = 1.71;
/** Block thickness: 5% of the page height, the same as the CSS book. */
export const BLOCK_T = PAGE_H * 0.05;
/** The block sits this far inside every sheet (the overhang, 0.4% of the height). */
export const BLOCK_SQ = PAGE_H * 0.004;

/** Springs, (k, c) with mass 1. See PAPER-FLIP.md section 6. */
export const SPRING = {
  /** The hinge angle under the finger. Critically damped, one frame of lag. */
  follow: { k: 900, c: 60 },
  /** A leaf's curl and apex easing between held and free. */
  shape: { k: 260, c: 32 },
  /** The corner lifting under a hovering pointer. */
  hint: { k: 170, c: 26 },
  /** The book answering the pointer. */
  tilt: { k: 170, c: 26 },
} as const;

/**
 * A released leaf is not on a spring. It is a sheet hinged at the spine: gravity
 * pulls it away from upright towards whichever side it is over, air slows it,
 * and the air trapped under it cushions the landing.
 */
export const FALL = {
  /** Gravity on the hinge, in r per second squared at flat. r: 0 lying right, 0.5 upright, 1 lying left. */
  g: 36,
  /** Air drag, per second. */
  drag: 3,
  /** Extra drag in the last stretch before landing, per second. */
  cushion: 90,
  /** Where the cushion starts, in r (22 degrees). */
  cushionAt: 0.12,
  /** r per second given by a tap, an arrow key or the pager: lands in about 420ms. */
  tap: 6.2,
  /** Cap on the speed a release can keep, r per second. */
  maxSpeed: 9,
} as const;

export interface Stock {
  /** Curl in radians across the page width while held, at upright. */
  held: number;
  /** Curl while free (a tap, a key, after release). */
  free: number;
  /** Share of the apex taper applied. */
  taper: number;
}

/** How much each stock curls. Pages are 130gsm, covers are card. */
export const STOCK: { page: Stock; cover: Stock } = {
  page: { held: 0.95, free: 0.38, taper: 1 },
  cover: { held: 0.1, free: 0.03, taper: 0.25 },
};

/** Most leaves that fly together. A fourth request lands the oldest first. */
export const MAX_IN_AIR = 3;
/** Fixed integration step, so the motion is the same at 60, 90 and 120Hz. */
export const SUBSTEP = 1 / 240;
export const MAX_SUBSTEPS = 24;

export type BookLayout = 'spread' | 'single';

export function smootherstep(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Curl actually applied: none lying flat, most at upright, never enough to tuck the free edge under. */
export function curlOf(r: number, K: number): number {
  return Math.min(
    K * Math.pow(Math.max(Math.sin(Math.PI * r), 0), 0.6),
    (Math.PI - Math.PI * r) * 0.7
  );
}

/**
 * Where the point (u, v) of the page is.
 * u: 0 at the spine to 1 at the free edge. v: 0 foot to 1 head.
 * r: hinge. kap: curl in radians across the width, mid-height.
 * invd: 1 / distance from the page centre to the cone's apex along the spine (0: a cylinder).
 * side: +1 apex past the foot, -1 past the head.
 * Returns [x, y, z, wrap] in world units; wrap is how far round the cone the point has gone.
 */
export function surf(
  u: number,
  v: number,
  r: number,
  kap: number,
  invd: number,
  side: number
): [number, number, number, number] {
  let x = u * PAGE_W;
  let y = (v - 0.5) * PAGE_H;
  let z = 0;
  let wrap = 0;
  if (kap > 1e-4) {
    const d = 1 / Math.max(invd, 0.04); // 0.04: apex 25 units away, a cylinder to within a hair
    const th = Math.atan2(PAGE_W, kap * d);
    const sn = Math.sin(th);
    const cs = Math.cos(th);
    const Y = side * y + d;
    const R = Math.hypot(x, Y);
    const phi = Math.atan2(x, Y);
    wrap = phi / sn;
    x = R * sn * Math.sin(wrap);
    z = R * sn * cs * (1 - Math.cos(wrap));
    y = side * (R * (cs * cs + sn * sn * Math.cos(wrap)) - d);
  }
  const a = Math.PI * r;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - z * s, y, Math.max(x * s + z * c, 0), wrap];
}

export interface Leaf {
  /** Index in the book, cover first. */
  i: number;
  /** Hinge, 0 lying right to 1 lying left. */
  r: number;
  /** Hinge velocity, per second. */
  v: number;
  /** Which stack it is on (or heading for). */
  turned: boolean;
  /** Under a finger. */
  drag: boolean;
  /** Hinge target while dragged. */
  rT: number;
  /** Corner hint (hover) is holding it up. */
  hint: boolean;
  /** Curl actually in force, easing between held and free. */
  K: number;
  Kv: number;
  /** 1 / distance to the apex, easing. */
  invd: number;
  iv: number;
  /** Which end the apex is at. */
  side: number;
  /** Target apex taper while held, before the stock's share. */
  corner: number;
  /** In the air (being simulated and drawn). */
  active: boolean;
  /** Order of activation, for the oldest-lands-first rule. */
  seq: number;
  stock: Stock;
}

export function makeLeaves(count: number, layout: BookLayout): Leaf[] {
  return Array.from({ length: count }, (_, i) => ({
    i,
    r: 0,
    v: 0,
    turned: false,
    drag: false,
    rT: 0,
    hint: false,
    K: 0,
    Kv: 0,
    invd: 0,
    iv: 0,
    side: 1,
    corner: 0,
    active: false,
    seq: 0,
    stock: i === 0 || (layout === 'spread' && i === count - 1) ? STOCK.cover : STOCK.page,
  }));
}

export interface Grab {
  l: Leaf | null;
  dir: number;
  x0: number;
  v0: number;
  t0: number;
  moved: number;
  /** Distance from the spine in page widths, clamped to 0.3 and up. */
  u: number;
  vg: number;
}

export interface Tilt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
}

export class PaperSim {
  layout: BookLayout;
  leaves: Leaf[];
  tilt: Tilt = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
  g: Grab | null = null;
  private seq = 0;

  constructor(count: number, layout: BookLayout) {
    this.layout = layout;
    this.leaves = makeLeaves(count, layout);
  }

  /** Rebuild for a new leaf count or layout. Only call when nothing is in the air. */
  reset(count: number, layout: BookLayout, page = 0) {
    this.layout = layout;
    this.leaves = makeLeaves(count, layout);
    this.g = null;
    this.setPage(page);
  }

  get n() {
    return this.leaves.length;
  }

  /** Leaves turned, counting one in flight at its destination. */
  get page() {
    let c = 0;
    for (const l of this.leaves) if (l.turned) c++;
    return c;
  }

  /** The most the page index reaches: every leaf in a spread, all but the last face on a phone. */
  get maxPage() {
    return this.layout === 'spread' ? this.n : Math.max(0, this.n - 1);
  }

  /** A leaf is moving: in the air or under a finger. A corner lifted by a still pointer is waiting, not moving. */
  get airborne() {
    return this.leaves.some((l) => l.active && !this.waiting(l));
  }

  /** A hover-lifted corner that has settled: it stays drawn but costs no frames. */
  private waiting(l: Leaf) {
    return (
      l.hint &&
      !l.drag &&
      !l.turned &&
      Math.abs(l.r - 0.045) < 1e-3 &&
      Math.abs(l.v) < 1e-3 &&
      Math.abs(l.K - l.stock.held) < 1e-3 &&
      Math.abs(l.Kv) < 1e-3 &&
      Math.abs(l.invd - l.corner * l.stock.taper) < 1e-4 &&
      Math.abs(l.iv) < 1e-4
    );
  }

  /** Anything still moving, including the pointer lean. */
  get awake() {
    const t = this.tilt;
    return (
      this.airborne ||
      Math.abs(t.tx - t.x) + Math.abs(t.ty - t.y) + Math.abs(t.vx) + Math.abs(t.vy) > 1e-4
    );
  }

  /** Put the book at rest on `page` with nothing in the air. */
  setPage(page: number) {
    const p = Math.max(0, Math.min(page, this.maxPage));
    this.leaves.forEach((l, i) => {
      l.turned = i < p;
      l.r = l.turned ? 1 : 0;
      l.v = 0;
      l.active = false;
      l.drag = false;
      l.hint = false;
      l.K = l.stock.free;
      l.Kv = 0;
      l.invd = 0;
      l.iv = 0;
    });
  }

  /** Land one leaf where it was heading, with no motion. */
  land(l: Leaf) {
    l.r = l.turned ? 1 : 0;
    l.v = 0;
    l.K = l.stock.free;
    l.Kv = 0;
    l.invd = 0;
    l.iv = 0;
    l.drag = false;
    l.hint = false;
    l.active = false;
  }

  private activate(l: Leaf) {
    if (!l.active) {
      const flying = this.leaves.filter((x) => x.active && !x.drag);
      if (flying.length >= MAX_IN_AIR) {
        flying.sort((a, b) => a.seq - b.seq);
        this.land(flying[0]);
      }
      l.seq = ++this.seq;
    }
    l.active = true;
  }

  /** Tap, arrow key, pager: the leaf is flicked over. Not held, so it swings on its hinge with a small curl. */
  turn(dir: 1 | -1): boolean {
    const p = this.page;
    const l =
      dir > 0 ? (p < this.maxPage ? this.leaves[p] : null) : p > 0 ? this.leaves[p - 1] : null;
    if (!l) return false;
    this.activate(l);
    l.turned = dir > 0;
    l.v = dir * FALL.tap;
    l.hint = false;
    l.drag = false;
    l.corner = 0;
    return true;
  }

  /** Advance by `dt` seconds on fixed substeps. */
  step(dt: number) {
    let n = Math.max(1, Math.min(MAX_SUBSTEPS, Math.round(dt / SUBSTEP)));
    const hh = dt / n;
    while (n--) {
      for (const l of this.leaves) {
        if (l.active) this.stepLeaf(l, hh);
      }
      const t = this.tilt;
      t.vx += (SPRING.tilt.k * (t.tx - t.x) - SPRING.tilt.c * t.vx) * hh;
      t.x += t.vx * hh;
      t.vy += (SPRING.tilt.k * (t.ty - t.y) - SPRING.tilt.c * t.vy) * hh;
      t.y += t.vy * hh;
    }
  }

  private stepLeaf(l: Leaf, hh: number) {
    const held = l.drag || (l.hint && !l.turned);
    if (held) {
      const s = l.drag ? SPRING.follow : SPRING.hint;
      const goal = l.drag ? l.rT : 0.045;
      l.v += (s.k * (goal - l.r) - s.c * l.v) * hh;
    } else {
      // gravity about the hinge: zero upright, full lying flat, always away from upright
      let a = -FALL.g * Math.cos(Math.PI * l.r) - FALL.drag * l.v;
      // dead upright and still: it goes back to the side it came from
      if (Math.abs(l.r - 0.5) < 0.004 && Math.abs(l.v) < 0.05) a += l.turned ? 4 : -4;
      // the air under a landing sheet
      const gap = l.v > 0 ? 1 - l.r : l.r;
      if (gap < FALL.cushionAt) a -= FALL.cushion * (1 - gap / FALL.cushionAt) * l.v;
      l.v += a * hh;
    }
    l.r += l.v * hh;
    // landing is dead: no bounce, no overshoot past flat
    if (l.r >= 1) {
      l.r = 1;
      l.v = 0;
    } else if (l.r <= 0) {
      l.r = 0;
      l.v = 0;
    }
    // the shape eases between held (curl where the hand is) and free (a small straight curl)
    const Kt = held ? l.stock.held : l.stock.free;
    const it = held ? l.corner * l.stock.taper : 0;
    const sp = SPRING.shape;
    l.Kv += (sp.k * (Kt - l.K) - sp.c * l.Kv) * hh;
    l.K += l.Kv * hh;
    l.iv += (sp.k * (it - l.invd) - sp.c * l.iv) * hh;
    l.invd += l.iv * hh;
    if (!held && (l.r === 0 || l.r === 1)) {
      l.turned = l.r === 1;
      l.K = l.stock.free;
      l.Kv = 0;
      l.invd = 0;
      l.iv = 0;
      l.active = false;
    }
  }

  /** The curl a leaf has right now. */
  kap(l: Leaf): number {
    return curlOf(l.r, l.K);
  }

  // Gestures, in book space: x is 0 at the spine and PAGE_W at the fore-edge; v is 0 at the foot, 1 at the head.

  /** Press on a page: that side's top leaf is picked up. */
  grab(x: number, v: number, now: number) {
    const p = this.page;
    let l: Leaf | null = null;
    let dir = 0;
    const fwd = this.layout === 'single' ? x > PAGE_W * 0.35 : x > 0.02;
    if (fwd && p < this.maxPage) {
      l = this.leaves[p];
      dir = 1;
    } else if (!fwd && p > 0) {
      l = this.leaves[p - 1];
      dir = -1;
    }
    this.g = {
      l,
      dir,
      x0: x,
      v0: v,
      t0: now,
      moved: 0,
      u: Math.min(1, Math.max(0.3, Math.abs(x) / PAGE_W)),
      vg: Math.min(1, Math.max(0, v)),
    };
    if (!l) return;
    this.activate(l);
    l.drag = true;
    l.hint = false;
    l.rT = l.r;
    this.holdAt(l, v);
  }

  /** Where it is held decides where it curls from: near a corner the apex comes in close on that side. */
  holdAt(l: Leaf, v: number) {
    const off = Math.min(1, Math.abs(v - 0.5) * 2); // 0 mid-edge, 1 at a corner
    l.side = v < 0.5 ? 1 : -1; // apex past the foot for a foot-corner grab
    l.corner = smootherstep((off - 0.25) / 0.6) / (0.62 * PAGE_H);
  }

  /** Drag: keep the grabbed point of the paper under the finger. */
  move(x: number) {
    const g = this.g;
    if (!g || !g.l) return;
    g.moved = Math.max(g.moved, Math.abs(x - g.x0));
    const l = g.l;
    if (this.layout === 'single' && g.dir < 0) {
      // the previous leaf comes back in from the left edge, mapped 1:1 to the drag
      l.rT = Math.min(1, Math.max(0, 1 - (x - g.x0) / (PAGE_W * 0.9)));
      return;
    }
    if (this.layout === 'single') {
      // The spine is the screen's left edge, so a finger can never get past it for the hinge solve to
      // fold the page over. The leaf follows the drag 1:1 instead: across the span it was grabbed from
      // turns it, and a half way release lands it.
      l.rT = turnProgress(x, g.x0);
      return;
    }
    l.rT = solveHinge(x, g.u, g.vg, l);
  }

  /**
   * Let go. Returns +1 or -1 for a tap that turns, 0 otherwise. Either way
   * `page` reflects the predicted side at once; the landing confirms it.
   */
  release(now: number): number {
    const g = this.g;
    this.g = null;
    if (!g || !g.l) return 0;
    const l = g.l;
    l.drag = false;
    if (g.moved < 0.03 && now - g.t0 < 300) {
      l.turned = g.dir > 0;
      l.v = g.dir * FALL.tap;
      l.corner = 0;
      return g.dir;
    }
    // It keeps the speed it had, capped at a hard flick. Which side it lands on is then physics:
    // which side of upright it is on, unless it is moving fast enough to carry over the top.
    l.v = Math.max(-FALL.maxSpeed, Math.min(FALL.maxSpeed, l.v));
    l.turned = predictTurned(l);
    return 0;
  }

  /** Hover on the outer foot corner: it lifts and waits. */
  setHint(on: boolean) {
    const l = this.leaves[this.page];
    for (const x of this.leaves) {
      if (x !== l && x.hint) {
        x.hint = false;
        x.active = true;
      }
    }
    if (!l || l.turned || l.drag || this.page >= this.maxPage || (l.active && !l.hint)) return;
    if (l.hint !== on) {
      l.hint = on;
      if (on) {
        this.activate(l);
        this.holdAt(l, 0.02);
      } else l.active = true;
    }
  }

  /** How far the book has slid to stay centred: a closed front sits right of the spine, a closed back left. */
  shiftX(): number {
    if (this.layout === 'single') return -PAGE_W / 2;
    const L = this.leaves;
    if (!L.length) return 0;
    return (
      (-PAGE_W / 2) * (1 - smootherstep(L[0].r)) + (PAGE_W / 2) * smootherstep(L[L.length - 1].r)
    );
  }
}

/** Solve x(u_grab, v_grab; r) = x for r by bisection, with the held curl at each r. */
export function solveHinge(x: number, u: number, vg: number, l: Leaf): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (surf(u, vg, m, curlOf(m, l.stock.held), l.corner * l.stock.taper, l.side)[0] > x) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** A single page's forward drag: 0 where it was grabbed, 1 after dragging across the page toward the spine. */
export function turnProgress(x: number, x0: number): number {
  const span = Math.max(PAGE_W * 0.5, Math.min(PAGE_W * 0.9, x0));
  return Math.min(1, Math.max(0, (x0 - x) / span));
}

/** Which side a released leaf will land on: its side of upright, unless it has the speed to carry over. */
export function predictTurned(l: Pick<Leaf, 'r' | 'v'>): boolean {
  const top = 0.5 - l.r;
  const need =
    Math.sqrt(Math.max(0, ((2 * FALL.g) / Math.PI) * (1 - Math.sin(Math.PI * l.r)))) * 1.25;
  return l.v * Math.sign(top || 1) > need ? top > 0 : l.r > 0.5;
}

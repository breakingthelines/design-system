// Quality tiers, the step-down governor and the layout rule for the page turn.
// Pure, so the policy is unit tested without a GPU. PAPER-FLIP.md section 5.

import type { BookLayout } from './paper';

export type QualityTier = 'high' | 'mid' | 'low';
/** What is actually drawing: a tier of WebGL, or the CSS strip curl. */
export type RenderMode = QualityTier | '2d';
/** `auto` starts on the device's tier; any other value pins it (and `2d` forces the strip curl). */
export type QualityPreference = RenderMode | 'auto';

export interface TierSpec {
  /** Leaf grid: columns and rows. */
  sx: number;
  sy: number;
  /** Cap on the device pixel ratio. */
  dpr: number;
  /** Shadow texture size. */
  shw: number;
  shh: number;
  /** Per-pixel grain, 1 or 0. */
  grain: 0 | 1;
  /** Width the face textures are drawn at. */
  faceWidth: number;
  /** Rows of the shadow splat and samples per row. */
  samples: number;
}

export const TIERS: Record<QualityTier, TierSpec> = {
  high: { sx: 40, sy: 16, dpr: 2, shw: 64, shh: 16, grain: 1, faceWidth: 1024, samples: 18 },
  mid: { sx: 24, sy: 10, dpr: 1.5, shw: 48, shh: 8, grain: 1, faceWidth: 768, samples: 18 },
  low: { sx: 14, sy: 6, dpr: 1, shw: 32, shh: 4, grain: 0, faceWidth: 768, samples: 18 },
};

export interface DeviceSignals {
  coarsePointer: boolean;
  /** `navigator.deviceMemory`, undefined where the browser does not say. */
  deviceMemory?: number;
  /** `navigator.hardwareConcurrency`. */
  cores?: number;
  /** Whether a WebGL2 context can be made. */
  webgl2: boolean;
}

/** Where a session starts. Coarse pointer is mid, weak hardware is low, no WebGL2 is the strip curl. */
export function startingMode(d: DeviceSignals, preference: QualityPreference = 'auto'): RenderMode {
  if (!d.webgl2) return '2d';
  if (preference !== 'auto') return preference;
  const lowMem = typeof d.deviceMemory === 'number' && d.deviceMemory < 4;
  const lowCores = typeof d.cores === 'number' && d.cores > 0 && d.cores < 4;
  if (lowMem || lowCores) return 'low';
  return d.coarsePointer ? 'mid' : 'high';
}

export function readDevice(): DeviceSignals {
  if (typeof window === 'undefined') return { coarsePointer: false, webgl2: false };
  let webgl2 = false;
  try {
    webgl2 = !!document.createElement('canvas').getContext('webgl2');
  } catch {
    webgl2 = false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    coarsePointer: !!window.matchMedia?.('(pointer: coarse)').matches,
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    webgl2,
  };
}

/** One tier down, or the strip curl when low is already failing. */
export function stepDown(mode: RenderMode): RenderMode {
  if (mode === 'high') return 'mid';
  if (mode === 'mid') return 'low';
  return '2d';
}

/** Frame interval above which a frame is "slow", in ms (under about 48fps). */
export const SLOW_FRAME_MS = 21;
/** Slow frames in a row before the governor asks for a step down. */
export const SLOW_FRAMES = 40;
/** Weight of the newest frame in the exponential average. */
export const EMA_WEIGHT = 0.1;

/**
 * Watches the frame interval while a leaf is in the air. After 40 frames in a
 * row over 21ms on an exponential average it asks for one tier down, applied at
 * the next rest and never mid-turn. It never steps back up in the session.
 */
export class Governor {
  private ema = 16.7;
  private slow = 0;
  private want: RenderMode | null = null;
  /** Never steps down when the caller pinned a tier. */
  pinned: boolean;
  mode: RenderMode;

  constructor(mode: RenderMode, pinned = false) {
    this.mode = mode;
    this.pinned = pinned;
  }

  /** Feed one frame interval, only for frames with a leaf in the air. */
  frame(dtMs: number) {
    if (this.mode === '2d') return;
    this.ema += (dtMs - this.ema) * EMA_WEIGHT;
    this.slow = this.ema > SLOW_FRAME_MS ? this.slow + 1 : 0;
    if (this.slow > SLOW_FRAMES && !this.pinned) this.want = stepDown(this.mode);
  }

  /** Called when nothing is moving. Returns the mode to switch to now, if any. */
  rest(): RenderMode | null {
    const next = this.want;
    this.ema = 16.7;
    this.slow = 0;
    this.want = null;
    if (next && next !== this.mode) {
      this.mode = next;
      return next;
    }
    return null;
  }

  /** A lost context cannot wait for a rest. */
  contextLost(): RenderMode {
    this.mode = '2d';
    this.want = null;
    return '2d';
  }

  get pending(): RenderMode | null {
    return this.want;
  }
}

/** Spread at an aspect of 1.05 or wider and at least 700px wide; otherwise one page. */
export function resolveLayout(width: number, height: number): BookLayout {
  if (width <= 0 || height <= 0) return 'spread';
  return width / height >= 1.05 && width >= 700 ? 'spread' : 'single';
}

/**
 * The page index to show after the layout changes, so the same face stays on
 * the right. A spread at page p shows faces 2p-1 and 2p; a single page at s
 * shows face s.
 */
export function mapPageToLayout(page: number, from: BookLayout, to: BookLayout): number {
  if (from === to) return page;
  if (to === 'single') return Math.max(0, 2 * page);
  return Math.max(0, Math.ceil(page / 2));
}

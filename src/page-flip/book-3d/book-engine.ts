// The book engine: owns the sim, the view, the input and the loop, outside React.
//
// The loop is on demand. A frame is requested only while a leaf is in the air,
// the pointer lean is settling or a finger is down; at rest nothing is drawn
// and nothing is scheduled. PAPER-FLIP.md sections 4.5, 4.6 and 5.3.

import { PAGE_W, PaperSim, type BookLayout } from './paper';
import {
  Governor,
  mapPageToLayout,
  readDevice,
  resolveLayout,
  startingMode,
  type QualityPreference,
  type RenderMode,
} from './quality';
import { StripBookView } from './view-2d';
import { WebGLBookView, type BookPose } from './view-webgl';
import type { BookView, LeafFaces } from './view';

export interface BookSource {
  /** Paired faces per physical leaf, for the spread. */
  pages: LeafFaces[];
  /** The real faces in order, for the single-page layout. Defaults to the pages flattened. */
  faces?: LeafFaces['front'][];
  /** Blank stock, the back of a single-page leaf. Defaults to the last face. */
  filler?: LeafFaces['front'];
}

export interface EngineOptions {
  host: HTMLElement;
  layout?: BookLayout | 'auto';
  quality?: QualityPreference;
  pose?: BookPose;
  /** The page changed because of a gesture (a release, a landing that differs from the pager). */
  onPage?: (page: number) => void;
  /** The layout swapped at rest; `page` is the same face, in the new layout. */
  onLayout?: (layout: BookLayout, page: number) => void;
  /** The renderer changed: a tier step-down, or the fall back to the strip curl. */
  onMode?: (mode: RenderMode) => void;
}

/** Gap between the turns of a multi-leaf jump, ms. */
const TURN_GAP_MS = 90;

export class BookEngine {
  readonly sim: PaperSim;
  view: BookView | null = null;
  governor: Governor;

  private host: HTMLElement;
  private opts: EngineOptions;
  private source: BookSource | null = null;
  private layoutPref: BookLayout | 'auto';
  private qualityPref: QualityPreference;
  private pose: BookPose;
  private canvas: HTMLCanvasElement | null = null;
  private raf = 0;
  private last = 0;
  private goal = 0;
  private pendingTurns = 0;
  private nextTurnAt = 0;
  private pendingLayout: BookLayout | null = null;
  private reportedLayout: BookLayout | null = null;
  private rect: DOMRect | null = null;
  private fine: boolean;
  private ro: ResizeObserver | null = null;
  private disposed = false;
  private detach: Array<() => void> = [];

  constructor(opts: EngineOptions) {
    this.opts = opts;
    this.host = opts.host;
    this.layoutPref = opts.layout ?? 'auto';
    this.qualityPref = opts.quality ?? 'auto';
    this.pose = opts.pose ?? 'auto';
    const layout = this.resolve();
    this.sim = new PaperSim(0, layout);
    const device = readDevice();
    this.fine = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches;
    const mode = startingMode(device, this.qualityPref);
    this.governor = new Governor(mode, this.qualityPref !== 'auto');
    this.mount(mode);
    this.listen();
  }

  private resolve(): BookLayout {
    if (this.layoutPref !== 'auto') return this.layoutPref;
    return resolveLayout(this.host.clientWidth, this.host.clientHeight);
  }

  get mode(): RenderMode {
    return this.governor.mode;
  }

  // ── setup ───────────────────────────────────────────────────────────────

  private mount(mode: RenderMode) {
    this.view?.dispose();
    this.canvas?.remove();
    this.canvas = null;
    this.view = null;
    let view: BookView | null = null;
    if (mode !== '2d') {
      try {
        const canvas = document.createElement('canvas');
        canvas.style.cssText =
          'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
        this.host.appendChild(canvas);
        this.canvas = canvas;
        const onLost = (e: Event) => {
          // a canvas we threw away loses its context on dispose; that is not a failure
          if (canvas !== this.canvas) return;
          e.preventDefault();
          this.fallBack(this.governor.contextLost());
        };
        canvas.addEventListener('webglcontextlost', onLost);
        view = new WebGLBookView(canvas, this.sim, mode, this.pose);
      } catch {
        this.canvas?.remove();
        this.canvas = null;
        mode = this.governor.contextLost();
      }
    }
    if (!view) {
      view = new StripBookView(this.host, this.sim, () => this.requestFrame());
      (this.host.querySelector('.pf2') as HTMLElement | null)?.style.setProperty(
        'touch-action',
        'none'
      );
    }
    this.view = view;
    this.host.dataset.bookMode = view.mode;
    this.host.dataset.bookLayout = this.sim.layout;
    if (this.source) this.applySource();
  }

  /** Tell the engine what to draw. Safe to call again when the textures change. */
  setSource(source: BookSource, page: number) {
    this.source = source;
    this.rebuild(this.sim.layout, page);
    // the parent learns which layout the stage resolved to, once and on every swap
    if (this.reportedLayout !== this.sim.layout) {
      this.reportedLayout = this.sim.layout;
      this.opts.onLayout?.(this.sim.layout, this.sim.page);
    }
  }

  private leavesFor(layout: BookLayout): LeafFaces[] {
    const s = this.source;
    if (!s) return [];
    if (layout === 'spread') return s.pages;
    const faces = s.faces ?? s.pages.flatMap((p) => [p.front, p.back]);
    const filler = s.filler ?? faces[faces.length - 1];
    return faces.map((front) => ({ front, back: filler }));
  }

  private rebuild(layout: BookLayout, page: number) {
    const leaves = this.leavesFor(layout);
    this.sim.reset(leaves.length, layout, page);
    this.goal = this.sim.page;
    this.pendingTurns = 0;
    this.applySource();
  }

  private applySource() {
    if (!this.view) return;
    this.view.setLeaves(this.leavesFor(this.sim.layout));
    this.host.dataset.bookLayout = this.sim.layout;
    this.view.resize();
    this.requestFrame();
  }

  /** Face textures were drawn. Upload them and redraw once. */
  texturesChanged() {
    this.view?.texturesChanged();
    this.requestFrame();
  }

  setQuality(q: QualityPreference) {
    if (q === this.qualityPref) return;
    this.qualityPref = q;
    const mode = startingMode(readDevice(), q);
    this.governor = new Governor(mode, q !== 'auto');
    if (mode !== this.view?.mode) this.switchMode(mode);
  }

  setLayout(layout: BookLayout | 'auto') {
    if (layout === this.layoutPref) return;
    this.layoutPref = layout;
    this.maybeSwapLayout();
  }

  // ── page, from outside ──────────────────────────────────────────────────

  /** The page prop changed: turn there, one leaf per 90ms, at most three in the air. */
  setPage(page: number) {
    const target = Math.max(0, Math.min(page, this.sim.maxPage));
    if (target === this.goal && this.pendingTurns === 0) return;
    this.goal = target;
    this.pendingTurns = target - this.sim.page;
    this.nextTurnAt = 0;
    this.requestFrame();
  }

  get page() {
    return this.sim.page;
  }

  // ── layout and mode ─────────────────────────────────────────────────────

  private maybeSwapLayout() {
    const want = this.resolve();
    if (want === this.sim.layout) {
      this.pendingLayout = null;
      return;
    }
    // swap only when nothing is in the air or under a finger
    if (this.sim.airborne || this.sim.g || this.pendingTurns !== 0) {
      this.pendingLayout = want;
      return;
    }
    this.pendingLayout = null;
    const from = this.sim.layout;
    const mapped = mapPageToLayout(this.sim.page, from, want);
    this.rebuild(want, mapped);
    this.reportedLayout = want;
    this.opts.onLayout?.(want, this.sim.page);
    this.requestFrame();
  }

  private switchMode(mode: RenderMode) {
    this.mount(mode);
    this.opts.onMode?.(mode);
    this.requestFrame();
  }

  private fallBack(mode: RenderMode) {
    this.switchMode(mode);
  }

  // ── loop ────────────────────────────────────────────────────────────────

  private requestFrame() {
    if (this.disposed || this.raf) return;
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (ts: number) => {
    this.raf = 0;
    const view = this.view;
    if (this.disposed || !view) return;
    const dtMs = this.last ? ts - this.last : 16.7;
    this.last = ts;
    this.issueTurns(ts);
    this.sim.step(Math.min(dtMs, 50) / 1000);
    view.render();
    if (this.sim.airborne) this.governor.frame(dtMs);
    if (this.sim.awake || this.pendingTurns !== 0) {
      this.requestFrame();
    } else {
      this.onRest();
    }
  };

  private issueTurns(now: number) {
    if (this.pendingTurns === 0 || now < this.nextTurnAt) return;
    const dir = this.pendingTurns > 0 ? 1 : -1;
    if (this.sim.turn(dir)) {
      this.pendingTurns -= dir;
      this.nextTurnAt = now + TURN_GAP_MS;
    } else {
      this.pendingTurns = 0;
    }
  }

  private onRest() {
    this.last = 0;
    // a landing that differs from what the pager was told
    if (this.sim.page !== this.goal) {
      this.goal = this.sim.page;
      this.opts.onPage?.(this.goal);
    }
    const next = this.governor.rest();
    if (next) {
      this.switchMode(next);
      return;
    }
    if (this.pendingLayout) this.maybeSwapLayout();
    this.host.dataset.bookFrames = String(this.view?.frames ?? 0);
  }

  // ── input ───────────────────────────────────────────────────────────────

  private listen() {
    const host = this.host;
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void
    ) => {
      host.addEventListener(type, fn as EventListener);
      this.detach.push(() => host.removeEventListener(type, fn as EventListener));
    };
    on('pointerdown', (e) => {
      if (e.button !== 0 || !this.view) return;
      // one layout read per gesture, none per move
      this.rect = host.getBoundingClientRect();
      try {
        host.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic pointer ids have nothing to capture */
      }
      const p = this.toBook(e.clientX, e.clientY);
      if (!p) return;
      this.sim.grab(p.x, p.v, performance.now());
      this.requestFrame();
    });
    on('pointermove', (e) => {
      if (!this.view) return;
      const pressed = e.buttons > 0 || e.pointerType === 'touch';
      if (pressed && this.sim.g) {
        const p = this.toBook(e.clientX, e.clientY);
        if (p) this.sim.move(p.x);
      } else if (this.fine && this.view.mode !== '2d' && e.pointerType !== 'touch') {
        if (!this.rect) this.rect = host.getBoundingClientRect();
        const [nx, ny] = this.norm(e.clientX, e.clientY);
        // the lean that follows the pointer: about 4 degrees each way
        this.sim.tilt.ty = nx * 0.07;
        this.sim.tilt.tx = -ny * 0.05;
        const p = this.view.toBook(nx, ny);
        this.sim.setHint(
          this.sim.layout === 'spread' &&
            p.x > PAGE_W * 0.8 &&
            p.x < PAGE_W * 1.04 &&
            p.v < 0.3 &&
            p.v > -0.03
        );
      }
      this.requestFrame();
    });
    const up = () => {
      if (!this.sim.g) return;
      this.sim.release(performance.now());
      // the pager is told the predicted side at once; the landing confirms it
      if (this.sim.page !== this.goal) {
        this.goal = this.sim.page;
        this.opts.onPage?.(this.goal);
      }
      this.requestFrame();
    };
    on('pointerup', up);
    on('pointercancel', up);
    on('pointerleave', () => {
      this.sim.tilt.tx = this.sim.tilt.ty = 0;
      this.sim.setHint(false);
      this.requestFrame();
    });
    on('pointerenter', () => {
      this.rect = host.getBoundingClientRect();
    });
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => {
        this.rect = null;
        this.maybeSwapLayout();
        this.view?.resize();
        this.requestFrame();
      });
      this.ro.observe(host);
    }
  }

  private norm(cx: number, cy: number): [number, number] {
    const r = this.rect ?? (this.rect = this.host.getBoundingClientRect());
    return [((cx - r.left) / r.width) * 2 - 1, -(((cy - r.top) / r.height) * 2 - 1)];
  }

  private toBook(cx: number, cy: number) {
    const [nx, ny] = this.norm(cx, cy);
    return this.view?.toBook(nx, ny) ?? null;
  }

  dispose() {
    this.disposed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const d of this.detach) d();
    this.detach = [];
    this.ro?.disconnect();
    this.view?.dispose();
    this.canvas?.remove();
    this.view = null;
  }
}

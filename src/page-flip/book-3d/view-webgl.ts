// The WebGL view: a pool of three shader-bent leaves over two static stacks,
// one splatted shadow texture, no shadow map, no environment map, no bones.
// Six to eight draw calls and one pass. PAPER-FLIP.md sections 3, 4.2 and 4.7.

import {
  BoxGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Group,
  LinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RedFormat,
  Scene,
  ShaderMaterial,
  type Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';

import {
  BLOCK_SQ,
  BLOCK_T,
  MAX_IN_AIR,
  PAGE_H,
  PAGE_W,
  STOCK,
  type Leaf,
  type PaperSim,
  smootherstep,
  surf,
} from './paper';
import { TIERS, type QualityTier } from './quality';
import {
  DESK_FRAG,
  EDGE_FRAG,
  EDGE_VERT,
  LEAF_FRAG,
  LEAF_VERT,
  TOP_FRAG,
  TOP_VERT,
} from './shaders';
import { isPending, type BookView, type LeafFaces } from './view';

export type BookPose = 'auto' | 'desk' | 'upright';

/** The desk pose leans the open book back 8 degrees. */
const DESK_LEAN = -0.14;
/** Camera field of view, degrees. 30 keeps the keystone on the page low. */
export const CAMERA_FOV = 30;
/** Key light from the upper left in front (view space, y up). */
const KEY_LIGHT = new Vector3(-0.38, 0.42, 0.82).normalize();

/** Pixel ratio for a tier on this device. */
export function tierPixelRatio(tier: QualityTier, deviceRatio: number): number {
  return Math.min(deviceRatio, TIERS[tier].dpr);
}

/**
 * Camera distance that keeps a page at most 74% of the stage height (80% on a
 * single page) and the whole spread inside 92% of the width (the page, 90%).
 */
export function cameraDistance(aspect: number, single: boolean): number {
  const vis = 2 * Math.tan((CAMERA_FOV * Math.PI) / 360);
  const byH = PAGE_H / (single ? 0.8 : 0.74) / vis;
  const byW = (single ? PAGE_W / 0.9 : (2 * PAGE_W) / 0.92) / (vis * Math.max(aspect, 0.1));
  return Math.max(byH, byW);
}

interface Stack {
  top: Mesh;
  block: Mesh;
}

export class WebGLBookView implements BookView {
  readonly mode: QualityTier;
  frames = 0;
  readonly renderer: WebGLRenderer;

  private scene = new Scene();
  private camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.1, 50);
  private book = new Group();
  private pose = new Group();
  private ray = new Raycaster();
  private tier: (typeof TIERS)[QualityTier];
  private leaves: LeafFaces[] = [];
  private pool: Mesh[] = [];
  private right!: Stack;
  private left!: Stack;
  private desk!: Mesh;
  private shData: Uint8Array;
  private shAcc: Float32Array;
  private shTex: DataTexture;
  private shClear = false;
  private blank: DataTexture;
  private posePref: BookPose;
  // scratch, so a frame allocates nothing
  private tmpA = new Vector3();
  private tmpB = new Vector3();
  private tmp2 = new Vector2();

  constructor(
    private canvas: HTMLCanvasElement,
    private sim: PaperSim,
    mode: QualityTier,
    posePref: BookPose = 'auto'
  ) {
    this.mode = mode;
    this.tier = TIERS[mode];
    this.posePref = posePref;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias:
        mode === 'high' && (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1) < 2,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(new Color('#151515'));
    this.pose.add(this.book);
    this.scene.add(this.pose);
    const t = this.tier;
    this.shData = new Uint8Array(t.shw * t.shh);
    this.shAcc = new Float32Array(t.shw * t.shh);
    this.shTex = new DataTexture(this.shData, t.shw, t.shh, RedFormat, UnsignedByteType);
    this.shTex.magFilter = this.shTex.minFilter = LinearFilter;
    this.shTex.needsUpdate = true;
    // 1x1 stand-in for a face that has not been drawn yet
    this.blank = new DataTexture(new Uint8Array([31, 31, 31, 255]), 1, 1);
    this.blank.needsUpdate = true;
    this.build();
    this.resize();
  }

  private build() {
    const t = this.tier;
    const common = { uL: { value: KEY_LIGHT }, uGrain: { value: t.grain } };
    const size = () => new Vector2(PAGE_W, PAGE_H);
    // The turning leaves: a pool of three is enough for the fastest flick.
    const geo = new PlaneGeometry(1, 1, t.sx, t.sy);
    for (let i = 0; i < MAX_IN_AIR; i++) {
      const m = new Mesh(
        geo,
        new ShaderMaterial({
          vertexShader: LEAF_VERT,
          fragmentShader: LEAF_FRAG,
          side: DoubleSide,
          uniforms: {
            ...common,
            uR: { value: 0 },
            uKap: { value: 0 },
            uInvD: { value: 0 },
            uSide: { value: 1 },
            uSize: { value: size() },
            uZ0: { value: 0 },
            uZ1: { value: 0 },
            uZeps: { value: 0 },
            uFront: { value: this.blank },
            uBack: { value: this.blank },
            uOpenF: { value: 0 },
            uOpenB: { value: 0 },
            uOuterF: { value: 0 },
            uOuterB: { value: 0 },
            uShin: { value: 12 },
            uGloss: { value: 0.09 },
          },
        })
      );
      m.frustumCulled = false;
      m.visible = false;
      this.book.add(m);
      this.pool.push(m);
    }
    // The two resting stacks: a top sheet and the block under it.
    const mk = (side: number): Stack => {
      const top = new Mesh(
        new PlaneGeometry(PAGE_W, PAGE_H),
        new ShaderMaterial({
          vertexShader: TOP_VERT,
          fragmentShader: TOP_FRAG,
          uniforms: {
            ...common,
            uFace: { value: this.blank },
            uShadow: { value: this.shTex },
            uOpen: { value: 0 },
            uOuter: { value: 0 },
            uSide: { value: side },
            uShin: { value: 22 },
            uGloss: { value: 0.05 },
            uShadowK: { value: 0.88 },
            uBookX: { value: 0 },
            uSize: { value: size() },
          },
        })
      );
      top.position.x = (side * PAGE_W) / 2;
      const block = new Mesh(
        new BoxGeometry(1, 1, 1),
        new ShaderMaterial({
          vertexShader: EDGE_VERT,
          fragmentShader: EDGE_FRAG,
          uniforms: {
            ...common,
            uThick: { value: BLOCK_T },
            uSheets: { value: 20 / BLOCK_T },
            uSide: { value: side },
            uSize: { value: new Vector2(PAGE_W - BLOCK_SQ, PAGE_H - 2 * BLOCK_SQ) },
          },
        })
      );
      block.scale.set(PAGE_W - BLOCK_SQ, PAGE_H - 2 * BLOCK_SQ, 1);
      block.position.x = (side * (PAGE_W - BLOCK_SQ)) / 2;
      this.book.add(top, block);
      return { top, block };
    };
    this.right = mk(1);
    this.left = mk(-1);
    this.desk = new Mesh(
      new PlaneGeometry(12, 8),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
        fragmentShader: DESK_FRAG,
        uniforms: {
          uRect: { value: new Vector4() },
          uLift: { value: 0 },
          uShadow: { value: this.shTex },
          uSize: { value: size() },
        },
      })
    );
    this.desk.position.z = -0.001;
    this.desk.renderOrder = -1;
    this.book.add(this.desk);
  }

  setLeaves(leaves: LeafFaces[]) {
    this.leaves = leaves;
    this.texturesChanged();
  }

  /** Upload the faces that have been drawn: the cover and the first spread first, so the first turn never stalls. */
  texturesChanged() {
    for (const l of this.leaves) {
      for (const t of [l.front, l.back]) if (!isPending(t)) this.renderer.initTexture(t);
    }
  }

  private tex(t: Texture | undefined): Texture {
    return !t || isPending(t) ? this.blank : t;
  }

  resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    const ratio = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    this.renderer.setPixelRatio(tierPixelRatio(this.mode, ratio));
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.position.set(0, 0, cameraDistance(aspect, this.sim.layout === 'single'));
    this.camera.updateProjectionMatrix();
  }

  /** Pointer in book space, through the book's own plane so the lean of the desk pose does not shift the grab. */
  toBook(nx: number, ny: number) {
    this.pose.updateMatrixWorld(true);
    this.ray.setFromCamera(this.tmp2.set(nx, ny), this.camera);
    const e = this.book.matrixWorld.elements;
    // invert the book's rigid transform by hand: no allocation
    const o = this.ray.ray.origin;
    const d = this.ray.ray.direction;
    const ox = o.x - e[12];
    const oy = o.y - e[13];
    const oz = o.z - e[14];
    const a = this.tmpA.set(
      ox * e[0] + oy * e[1] + oz * e[2],
      ox * e[4] + oy * e[5] + oz * e[6],
      ox * e[8] + oy * e[9] + oz * e[10]
    );
    const b = this.tmpB.set(
      d.x * e[0] + d.y * e[1] + d.z * e[2],
      d.x * e[4] + d.y * e[5] + d.z * e[6],
      d.x * e[8] + d.y * e[9] + d.z * e[10]
    );
    const t = -a.z / b.z;
    return { x: a.x + b.x * t, v: (a.y + b.y * t) / PAGE_H + 0.5 };
  }

  render() {
    const sim = this.sim;
    const L = sim.leaves;
    const n = L.length;
    if (!n) return;
    // The right block thins as leaves leave it. The left block only exists once a leaf has landed
    // on it, then thickens under the next one as it comes over.
    let S = 0;
    for (const l of L) S += smootherstep(l.r);
    const tR = BLOCK_T - (BLOCK_T * S) / n;
    let anyLanded = false;
    for (const l of L) if (!l.active && l.turned) anyLanded = true;
    const tL = anyLanded ? (BLOCK_T * S) / n : 0;
    const zL = (BLOCK_T * S) / n;
    this.book.position.x = sim.shiftX();
    const desk = this.posePref === 'desk' || (this.posePref === 'auto' && sim.layout === 'spread');
    this.pose.rotation.set((desk ? DESK_LEAN : 0) + sim.tilt.x, sim.tilt.y, 0);
    // which faces lie on top of each stack
    const restR = L.find((l) => !l.active && !l.turned);
    let restL: Leaf | undefined;
    for (let i = n - 1; i >= 0; i--) {
      if (!L[i].active && L[i].turned) {
        restL = L[i];
        break;
      }
    }
    const spread = sim.layout === 'spread';
    const openR = spread ? smootherstep(L[0].r) : 0;
    const openL = spread ? 1 - smootherstep(L[n - 1].r) : 1;
    const set = (
      st: Stack,
      leaf: Leaf | undefined,
      face: Texture | undefined,
      t: number,
      open: number,
      outer: number
    ) => {
      const show = !!leaf && t > 1e-4;
      st.top.visible = show;
      st.block.visible = t > 1e-4;
      const bt = Math.max(t - 0.0012, 1e-4);
      st.block.scale.z = bt;
      st.block.position.z = bt / 2;
      (st.block.material as ShaderMaterial).uniforms.uThick.value = t;
      st.top.position.z = t;
      if (show) {
        const u = (st.top.material as ShaderMaterial).uniforms;
        u.uFace.value = this.tex(face);
        u.uOpen.value = open;
        u.uOuter.value = outer;
        u.uGloss.value = outer ? 0.07 : 0.09;
        u.uShin.value = outer ? 40 : 12;
      }
    };
    set(
      this.right,
      restR,
      restR ? this.leaves[restR.i]?.front : undefined,
      tR,
      openR,
      restR && restR.i === 0 ? 1 : 0
    );
    set(
      this.left,
      restL,
      restL ? this.leaves[restL.i]?.back : undefined,
      spread ? tL : 0,
      openL,
      restL && restL.i === n - 1 && spread ? 1 : 0
    );
    // the leaves in the air, oldest first
    const act = L.filter((l) => l.active).sort((a, b) => a.seq - b.seq);
    let lift = 0;
    this.pool.forEach((m, j) => {
      const l = act[j];
      m.visible = !!l;
      if (!l) return;
      const u = (m.material as ShaderMaterial).uniforms;
      const cover = l.stock === STOCK.cover;
      const faces = this.leaves[l.i];
      u.uR.value = l.r;
      u.uKap.value = sim.kap(l);
      u.uInvD.value = l.invd;
      u.uSide.value = l.side;
      u.uFront.value = this.tex(faces?.front);
      u.uBack.value = this.tex(faces?.back);
      u.uZ0.value = tR;
      u.uZ1.value = zL;
      u.uZeps.value = 0.0006 + 0.0006 * ((1 - l.r) * (n - l.i) + l.r * l.i);
      u.uOpenF.value = openR;
      u.uOpenB.value = openL;
      u.uOuterF.value = l.i === 0 ? 1 : 0;
      u.uOuterB.value = l.i === n - 1 && spread ? 1 : 0;
      u.uGloss.value = cover ? 0.07 : 0.09;
      u.uShin.value = cover ? 40 : 12;
      lift = Math.max(lift, Math.sin(Math.PI * l.r));
    });
    this.splatShadow(act);
    const r = (this.desk.material as ShaderMaterial).uniforms.uRect.value as Vector4;
    r.set(tL > 1e-4 ? -PAGE_W : 0, tR > 1e-4 ? PAGE_W : 0, -PAGE_H / 2, PAGE_H / 2);
    (this.desk.material as ShaderMaterial).uniforms.uLift.value = lift;
    this.renderer.render(this.scene, this.camera);
    this.frames++;
  }

  /**
   * The shadow under the turning leaves: each sample of the real surface drops a
   * blurred mark where the light puts it, sized by its height over the stack.
   * Touching, it is tight and dark; high, wide and faint; landed, gone.
   */
  private splatShadow(act: Leaf[]) {
    const { shw, shh, samples: N } = this.tier;
    const acc = this.shAcc;
    const out = this.shData;
    if (!act.length) {
      if (this.shClear) return;
      out.fill(0);
      this.shTex.needsUpdate = true;
      this.shClear = true;
      return;
    }
    this.shClear = false;
    acc.fill(0);
    const lx = -KEY_LIGHT.x / KEY_LIGHT.z;
    for (const l of act) {
      const kap = this.sim.kap(l);
      for (let j = 0; j < shh; j++) {
        const v = (j + 0.5) / shh;
        const row = j * shw;
        let px = 0;
        for (let i = 0; i < N; i++) {
          const [x, , z] = surf((i + 0.5) / N, v, l.r, kap, l.invd, l.side);
          const span = Math.abs(x - px) + 0.012;
          px = x;
          if (z < 0.004) continue;
          const sx = x + z * lx;
          const sig = 0.014 + z * 0.3;
          const amp = span / (sig * 2.5066) / (1 + z * 2.4);
          const c = ((sx + PAGE_W) / (2 * PAGE_W)) * shw;
          const sp = (sig / (2 * PAGE_W)) * shw;
          const a = Math.max(0, Math.floor(c - 2.5 * sp));
          const b = Math.min(shw - 1, Math.ceil(c + 2.5 * sp));
          for (let p = a; p <= b; p++) {
            const dd = (p + 0.5 - c) / sp;
            acc[row + p] += amp * Math.exp(-0.5 * dd * dd);
          }
        }
      }
    }
    for (let i = 0; i < acc.length; i++) out[i] = Math.min(255, acc[i] * 255);
    this.shTex.needsUpdate = true;
  }

  dispose() {
    this.scene.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as ShaderMaterial).dispose();
      }
    });
    this.shTex.dispose();
    this.blank.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

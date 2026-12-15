// The 2D strip fallback: for weak or missing WebGL. A leaf is a chain of ten
// nested strips, each `preserve-3d`, each rotated by the change in the surface's
// angle over its width (a CSS bone chain). Same fall model, same curl amounts and
// same gestures as the WebGL view; the JS writes ten transforms and twenty
// opacities a frame and nothing else. PAPER-FLIP.md section 5.4.
//
// It gives up the diagonal curl (strips are full height, so the apex is always
// at infinity), the paper edges and the grain.

import type { Texture } from 'three';

import { PAGE_H, PAGE_W, type PaperSim, smootherstep, surf } from './paper';
import { isPending, type BookView, type LeafFaces } from './view';

const STRIPS = 10;
const STYLE_ID = 'btl-book3d-2d';

const CSS = `
.pf2{position:absolute;inset:0;perspective:2600px;overflow:hidden}
.pf2-book{position:absolute;inset:0;transform-style:preserve-3d;will-change:transform}
.pf2-page{position:absolute;top:50%;margin-top:calc(var(--ph)/-2);width:var(--pw);height:var(--ph);background-size:100% 100%;overflow:hidden}
.pf2-r{left:50%}.pf2-l{left:calc(50% - var(--pw))}
.pf2-gut,.pf2-sh{position:absolute;inset:0;pointer-events:none}
.pf2-r .pf2-gut{background:linear-gradient(to right,rgba(0,0,0,.55),rgba(0,0,0,.18) 5%,rgba(0,0,0,.06) 16%,transparent 34%)}
.pf2-l .pf2-gut{background:linear-gradient(to left,rgba(0,0,0,.55),rgba(0,0,0,.18) 5%,rgba(0,0,0,.06) 16%,transparent 34%)}
.pf2-sh{opacity:0;will-change:transform,opacity}
.pf2-r .pf2-sh{transform-origin:0 50%;background:linear-gradient(to right,rgba(0,0,0,.8),rgba(0,0,0,.5) 55%,transparent)}
.pf2-l .pf2-sh{transform-origin:100% 50%;background:linear-gradient(to left,rgba(0,0,0,.8),rgba(0,0,0,.5) 55%,transparent)}
.pf2-desk{position:absolute;left:50%;top:50%;margin-top:calc(var(--ph)/-2);width:var(--pw);height:var(--ph);background:#000;opacity:.55;filter:blur(22px);transform-origin:0 50%}
.pf2-leaf{position:absolute;left:50%;top:50%;margin-top:calc(var(--ph)/-2);width:0;height:var(--ph);transform-style:preserve-3d;transform:translateZ(1px)}
.pf2-strip{position:absolute;top:0;width:calc(var(--pw)/var(--n) + .6px);height:100%;transform-origin:0 50%;transform-style:preserve-3d;will-change:transform}
.pf2-f,.pf2-b{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;background-size:var(--pw) 100%;background-repeat:no-repeat}
.pf2-b{transform:rotateY(180deg)}
.pf2-f i,.pf2-b i{position:absolute;inset:0;background:#000;opacity:0}
`;

function ensureStyle() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = CSS;
  document.head.appendChild(el);
}

interface Strip {
  s: HTMLElement;
  f: HTMLElement;
  b: HTMLElement;
  fs: HTMLElement;
  bs: HTMLElement;
}

interface FlatLeaf {
  leaf: HTMLElement;
  strips: Strip[];
  front: string;
  back: string;
}

/**
 * Face bitmaps as decoded blob URLs, made once per texture. A multi-megabyte
 * `data:` URL on twenty strips decodes on the main thread on the first turn;
 * a blob URL does not.
 */
class BlobFaces {
  private urls = new WeakMap<Texture, string>();
  private pending = new WeakSet<Texture>();
  private all = new Set<string>();
  constructor(private onReady: () => void) {}

  get(t: Texture | undefined): string | null {
    if (!t || isPending(t)) return null;
    const have = this.urls.get(t);
    if (have) return have;
    const img = t.image as unknown;
    // an already-decoded <img> (a texture made from a picture) is its own URL
    if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement && img.src) {
      this.urls.set(t, img.src);
      return img.src;
    }
    if (img && typeof (img as HTMLCanvasElement).toBlob === 'function' && !this.pending.has(t)) {
      this.pending.add(t);
      (img as HTMLCanvasElement).toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        this.all.add(url);
        // decode before first use
        const im = new Image();
        im.src = url;
        const done = () => {
          this.urls.set(t, url);
          this.onReady();
        };
        if (im.decode) im.decode().then(done, done);
        else im.onload = done;
      }, 'image/png');
    }
    return null;
  }

  dispose() {
    for (const u of this.all) URL.revokeObjectURL(u);
    this.all.clear();
  }
}

export class StripBookView implements BookView {
  readonly mode = '2d' as const;
  frames = 0;
  private root: HTMLElement;
  private bookEl!: HTMLElement;
  private pageL!: HTMLElement;
  private pageR!: HTMLElement;
  private shL!: HTMLElement;
  private shR!: HTMLElement;
  private desk!: HTMLElement;
  private pool: FlatLeaf[] = [];
  private leaves: LeafFaces[] = [];
  private pw = 0;
  private ph = 0;
  private faces: BlobFaces;
  private lastR: string | null = null;
  private lastL: string | null = null;

  constructor(
    host: HTMLElement,
    private sim: PaperSim,
    onFaceReady: () => void
  ) {
    ensureStyle();
    this.faces = new BlobFaces(onFaceReady);
    this.root = document.createElement('div');
    this.root.className = 'pf2';
    this.root.innerHTML = `<div class="pf2-book"><div class="pf2-desk"></div>
      <div class="pf2-page pf2-l"><i class="pf2-gut"></i><i class="pf2-sh"></i></div>
      <div class="pf2-page pf2-r"><i class="pf2-gut"></i><i class="pf2-sh"></i></div></div>`;
    host.appendChild(this.root);
    this.bookEl = this.root.querySelector('.pf2-book') as HTMLElement;
    this.pageL = this.root.querySelector('.pf2-l') as HTMLElement;
    this.pageR = this.root.querySelector('.pf2-r') as HTMLElement;
    this.shL = this.pageL.querySelector('.pf2-sh') as HTMLElement;
    this.shR = this.pageR.querySelector('.pf2-sh') as HTMLElement;
    this.desk = this.root.querySelector('.pf2-desk') as HTMLElement;
    this.pool = Array.from({ length: 3 }, () => this.makeLeaf());
    this.resize();
  }

  private makeLeaf(): FlatLeaf {
    const leaf = document.createElement('div');
    leaf.className = 'pf2-leaf';
    leaf.style.visibility = 'hidden';
    let parent: HTMLElement = leaf;
    const strips: Strip[] = [];
    for (let i = 0; i < STRIPS; i++) {
      const s = document.createElement('div');
      s.className = 'pf2-strip';
      s.style.left = i ? 'calc(var(--pw) / var(--n))' : '0';
      s.innerHTML = '<div class="pf2-f"><i></i></div><div class="pf2-b"><i></i></div>';
      const f = s.children[0] as HTMLElement;
      const b = s.children[1] as HTMLElement;
      f.style.backgroundPosition = `${(i / (STRIPS - 1)) * 100}% 0`;
      b.style.backgroundPosition = `${((STRIPS - 1 - i) / (STRIPS - 1)) * 100}% 0`;
      parent.appendChild(s);
      parent = s;
      strips.push({ s, f, b, fs: f.firstChild as HTMLElement, bs: b.firstChild as HTMLElement });
    }
    this.bookEl.appendChild(leaf);
    return { leaf, strips, front: '', back: '' };
  }

  setLeaves(leaves: LeafFaces[]) {
    this.leaves = leaves;
    this.texturesChanged();
  }

  texturesChanged() {
    for (const l of this.leaves) {
      this.faces.get(l.front);
      this.faces.get(l.back);
    }
    this.lastR = this.lastL = null;
  }

  resize() {
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    if (!w || !h) return;
    const single = this.sim.layout === 'single';
    const ph = Math.min(
      h * (single ? 0.8 : 0.74),
      ((single ? w * 0.9 : w * 0.46) * PAGE_H) / PAGE_W
    );
    this.pw = (ph * PAGE_W) / PAGE_H;
    this.ph = ph;
    this.root.style.setProperty('--pw', `${this.pw}px`);
    this.root.style.setProperty('--ph', `${ph}px`);
    this.root.style.setProperty('--n', String(STRIPS));
  }

  toBook(nx: number, ny: number) {
    const x = ((nx * this.root.clientWidth) / 2 / this.pw) * PAGE_W - this.sim.shiftX();
    return { x, v: (ny * this.root.clientHeight) / 2 / this.ph + 0.5 };
  }

  private paint(el: HTMLElement, url: string | null, key: 'lastR' | 'lastL') {
    const k = url ?? '';
    if (this[key] === k) return;
    this[key] = k;
    el.style.backgroundImage = url ? `url(${url})` : 'none';
    el.style.visibility = url ? 'visible' : 'hidden';
  }

  render() {
    const sim = this.sim;
    const L = sim.leaves;
    const n = L.length;
    if (!n || !this.pw) return;
    const pw = this.pw;
    this.bookEl.style.transform = `translate3d(${(sim.shiftX() / PAGE_W) * pw}px,0,0)`;
    const restR = L.find((l) => !l.active && !l.turned);
    let restL: (typeof L)[number] | undefined;
    for (let i = n - 1; i >= 0; i--) {
      if (!L[i].active && L[i].turned) {
        restL = L[i];
        break;
      }
    }
    this.paint(this.pageR, restR ? this.faces.get(this.leaves[restR.i]?.front) : null, 'lastR');
    this.paint(
      this.pageL,
      sim.layout === 'single' || !restL ? null : this.faces.get(this.leaves[restL.i]?.back),
      'lastL'
    );
    const act = L.filter((l) => l.active).sort((a, b) => a.seq - b.seq);
    let shR = 0;
    let shL = 0;
    let xr = 0;
    let xl = 0;
    this.pool.forEach((p, j) => {
      const l = act[j];
      p.leaf.style.visibility = l ? 'visible' : 'hidden';
      if (!l) return;
      const lf = this.leaves[l.i];
      const fu = this.faces.get(lf?.front) ?? '';
      const bu = this.faces.get(lf?.back) ?? '';
      if (p.front !== fu || p.back !== bu) {
        p.front = fu;
        p.back = bu;
        for (const s of p.strips) {
          s.f.style.backgroundImage = fu ? `url(${fu})` : 'none';
          s.b.style.backgroundImage = bu ? `url(${bu})` : 'none';
        }
      }
      p.leaf.style.zIndex = String(10 + (l.r < 0.5 ? n - l.i : l.i));
      // strips cannot do a diagonal: the straight (cylindrical) curl plus the hinge
      const kap = sim.kap(l);
      const hinge = Math.PI * l.r;
      const air = Math.sin(hinge);
      let prev = 0;
      for (let i = 0; i < STRIPS; i++) {
        const th = Math.min(Math.PI, hinge + (kap * (i + 0.5)) / STRIPS);
        const s = p.strips[i];
        s.s.style.transform = `rotateY(${(-(th - prev) * 180) / Math.PI}deg)`;
        prev = th;
        s.fs.style.opacity = (0.3 * (kap / 1.2) * ((i + 0.5) / STRIPS) + 0.1 * air).toFixed(3);
        s.bs.style.opacity = (0.14 * air).toFixed(3);
      }
      const [tx, , tz] = surf(1, 0.5, l.r, kap, 0, 1);
      const txw = tx / PAGE_W;
      const tzw = tz / PAGE_W;
      if (txw > 0) {
        shR = Math.max(shR, air);
        xr = Math.max(xr, Math.min(1, txw + tzw * 0.45));
      } else {
        shL = Math.max(shL, air);
        xl = Math.max(xl, Math.min(1, -txw + 0.1));
        shR = Math.max(shR, air * 0.5);
        xr = Math.max(xr, 0.25 * air);
      }
    });
    this.shR.style.opacity = (shR * 0.8).toFixed(3);
    this.shR.style.transform = `scaleX(${Math.max(0.02, xr).toFixed(3)})`;
    this.shL.style.opacity = (shL * 0.8).toFixed(3);
    this.shL.style.transform = `scaleX(${Math.max(0.02, xl).toFixed(3)})`;
    let minQ = 1;
    let maxQ = 0;
    for (const l of L) {
      minQ = Math.min(minQ, l.r);
      maxQ = Math.max(maxQ, l.r);
    }
    const x0 = -smootherstep(maxQ);
    const x1 = 1 - smootherstep(minQ);
    this.desk.style.transform = `translate3d(${x0 * pw + 10}px,18px,0) scaleX(${Math.max(0.05, x1 - x0)})`;
    this.frames++;
  }

  dispose() {
    this.faces.dispose();
    this.root.remove();
  }
}

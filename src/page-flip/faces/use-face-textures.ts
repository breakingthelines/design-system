// useFaceTextures — turn FaceSpec[] into the paired front/back textures the
// Book3D engine renders. Preloads every referenced image (CORS-safe, with a
// per-image timeout so one slow crest can't stall the reveal), ensures the
// platform fonts are ready (canvas text would otherwise fall back to a system
// face), draws each face, and pairs faces into physical pages.
//
// The cover, the first spread and the blank stock are drawn first and reported
// ready; every other face is drawn one per idle callback, so rasterising ten
// 1024 x 1368 faces is not one long task at the moment the hand-off is
// cross-fading. A face not drawn yet is a texture marked `userData.pending`:
// the engine shows blank paper in its place and never uploads it.
//
// useEffect is the right tool here: this is genuinely imperative resource work
// (image decode → canvas raster → GPU texture upload → dispose), not data
// fetching or derived state.

import { useEffect, useMemo, useRef, useState } from 'react';

import { SRGBColorSpace, Texture } from 'three';

import { collectFaceImageUrls, type FaceSpec, type HeadingFont } from './face-spec';
import { pairIntoLeaves } from '../book';
import { drawFaceCanvas, drawFillerCanvas, FACE_W } from './draw-face-canvas';

/** A physical leaf of the book: a front face and a back face. */
export interface BookTexturePage {
  front: Texture;
  back: Texture;
}

export interface UseFaceTexturesOptions {
  headingFont: HeadingFont;
  /** Faint tactical-doodle texture for content pages. */
  doodleUrl?: string;
  /** Per-image load cap (ms). After this, the image is treated as failed. */
  imageTimeoutMs?: number;
  /**
   * Width the faces are drawn at, px. Default 1024. The mid and low quality
   * tiers use 768: ten faces at 1024 x 1368 with mipmaps is about 75MB of
   * texture memory.
   */
  textureWidth?: number;
}

export interface FaceTextures {
  /** Leaves, each with a front and a back. An odd face count gets the filler before the last face. */
  pages: BookTexturePage[];
  /** The real faces in order, without the filler. The single-page reader turns these. */
  faces: Texture[];
  /** Blank stock: the back of a single-page leaf. */
  filler: Texture | null;
  /** True once the cover and first spread are drawn. The rest follow on idle. */
  ready: boolean;
  /** Bumps each time more faces are drawn. Pass it to Book3D as `revision`. */
  revision: number;
}

function loadImage(url: string, timeoutMs: number): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let done = false;
    const onLoad = () => finish(true);
    const onError = () => finish(false);
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
      resolve(ok && img.width > 0 ? img : null);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    img.addEventListener('load', onLoad);
    img.addEventListener('error', onError);
    // Cache-bust the crossOrigin request. A plain <img> shown earlier (the
    // closed-cover poster, the static fallback) may have cached the same URL
    // WITHOUT CORS; reusing that entry makes this crossOrigin fetch fail and the
    // texture silently drop (the "cover loads in the DOM but not the 3D book"
    // bug). A distinct query key forces a fresh, CORS-clean response.
    img.src = `${url}${url.includes('?') ? '&' : '?'}__cors=1`;
  });
}

async function ensureFonts(): Promise<void> {
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!fonts?.load) return;
  const faces = [
    "700 64px 'Inter'",
    "500 28px 'Inter'",
    "600 22px 'Inter'",
    "700 64px 'lemonde-journal'",
  ];
  await Promise.race([
    Promise.allSettled(faces.map((f) => fonts.load(f))),
    new Promise((r) => setTimeout(r, 1500)),
  ]);
}

/** Cheap signature so the effect re-runs only when content actually changes. */
function specsSignature(
  specs: FaceSpec[],
  headingFont: HeadingFont,
  doodleUrl: string | undefined,
  width: number
): string {
  return `${headingFont}|${doodleUrl ?? ''}|${width}|${JSON.stringify(specs)}`;
}

/** Draw `canvas` at `width` px wide, keeping the page aspect. */
function atWidth(canvas: HTMLCanvasElement, width: number): HTMLCanvasElement {
  if (width >= canvas.width) return canvas;
  const out = document.createElement('canvas');
  out.width = width;
  out.height = Math.round((canvas.height * width) / canvas.width);
  const ctx = out.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, out.width, out.height);
  return out;
}

function pendingTexture(): Texture {
  const tex = new Texture();
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData.pending = true;
  return tex;
}

/** Give a pending texture its drawing. It has never been uploaded, so any size is fine. */
function commit(tex: Texture, canvas: HTMLCanvasElement) {
  tex.image = canvas;
  tex.userData.pending = false;
  tex.needsUpdate = true;
}

type IdleHandle = { cancel: () => void };

/** One callback when the browser is idle, with a timer where `requestIdleCallback` does not exist (Safari). */
function whenIdle(fn: () => void): IdleHandle {
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(fn, { timeout: 400 });
    return { cancel: () => w.cancelIdleCallback?.(id) };
  }
  const id = setTimeout(fn, 24);
  return { cancel: () => clearTimeout(id) };
}

const EMPTY: FaceTextures = { pages: [], faces: [], filler: null, ready: false, revision: 0 };

export function useFaceTextures(specs: FaceSpec[], options: UseFaceTexturesOptions): FaceTextures {
  const { headingFont, doodleUrl, imageTimeoutMs = 10000, textureWidth = FACE_W } = options;
  const [state, setState] = useState<FaceTextures>(EMPTY);
  const sig = useMemo(
    () => specsSignature(specs, headingFont, doodleUrl, textureWidth),
    [specs, headingFont, doodleUrl, textureWidth]
  );
  const disposeRef = useRef<Texture[]>([]);

  useEffect(() => {
    let cancelled = false;
    let idle: IdleHandle | null = null;
    setState((s) => (s.ready ? { ...s, ready: false } : s));

    (async () => {
      const urls = collectFaceImageUrls(specs);
      const [pairs] = await Promise.all([
        Promise.all(urls.map(async (u) => [u, await loadImage(u, imageTimeoutMs)] as const)),
        ensureFonts(),
      ]);
      const doodle = doodleUrl ? await loadImage(doodleUrl, imageTimeoutMs) : null;
      if (cancelled) return;

      const images = new Map<string, HTMLImageElement>();
      for (const [u, img] of pairs) if (img) images.set(u, img);

      const faces = specs.map(() => pendingTexture());
      const filler = pendingTexture();
      // Pair faces into physical leaves. An odd count gets the filler before the
      // last face so the back cover is always the OUTSIDE of the last leaf;
      // padding after it left the back on the inside and a blank outside.
      const pages: BookTexturePage[] = pairIntoLeaves(faces, () => filler).map(([front, back]) => ({
        front,
        back,
      }));
      disposeRef.current = [...faces, filler];

      const drawFace = (i: number) =>
        commit(
          faces[i],
          atWidth(drawFaceCanvas(specs[i], { images, doodle, headingFont }), textureWidth)
        );
      const drawFiller = () => commit(filler, atWidth(drawFillerCanvas({ doodle }), textureWidth));

      // The cover, the first spread and the blank stock, then report ready.
      const first = Math.min(3, faces.length);
      for (let i = 0; i < first; i++) drawFace(i);
      drawFiller();
      let revision = 1;
      setState({ pages, faces, filler, ready: true, revision });

      // Everything else, one face per idle callback.
      let next = first;
      const more = () => {
        if (cancelled) return;
        if (next >= faces.length) return;
        drawFace(next++);
        revision++;
        setState((s) => ({ ...s, revision }));
        idle = whenIdle(more);
      };
      if (next < faces.length) idle = whenIdle(more);
    })();

    return () => {
      cancelled = true;
      idle?.cancel();
      for (const t of disposeRef.current) t.dispose();
      disposeRef.current = [];
    };
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps -- sig captures specs/font/doodle/width

  return state;
}

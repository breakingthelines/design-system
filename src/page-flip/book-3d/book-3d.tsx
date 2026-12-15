// Book3D — the page-turn book.
//
// A pool of three shader-bent leaves over two static stacks, drawn on demand:
// a frame only while something moves, zero at rest. Each leaf is a developable
// surface (a cone curl bound at the spine, curling from where it is held) and a
// released leaf falls under gravity and lands flat. One shadow splatted on the
// CPU, no shadow map, no HDR fetch. Three quality tiers with a step-down
// governor, and a CSS strip curl for weak or missing WebGL. A phone gets one
// page at a time, the desktop a spread leaning back 8 degrees on a desk.
// (PAPER-FLIP.md; the model is in paper.ts, the rest in book-engine.ts.)
//
// This is a presentation-only engine: it takes already-rendered page TEXTURES
// (front/back per physical leaf) and a controlled page index. The Issue faces
// (cover, content, photos, back) are drawn to those textures upstream by
// drawFaceCanvas — the owner's tactical doodle is composited into the inner-page
// textures there, so it rides the page geometry as it bends.

import { useEffect, useRef } from 'react';

import type { Texture } from 'three';

import type { BookTexturePage } from '../faces/use-face-textures';
import { BookEngine } from './book-engine';
import type { BookLayout } from './paper';
import type { QualityPreference, RenderMode } from './quality';
import type { BookPose } from './view-webgl';

export type { BookLayout } from './paper';
export type { QualityPreference, QualityTier, RenderMode } from './quality';

export interface Book3DProps {
  /** Paired front/back textures per physical leaf (cover leaf first). */
  pages: BookTexturePage[];
  /**
   * The real faces in order, without the filler. Used by the single-page layout,
   * where a leaf is one face and its back is blank stock. Defaults to the pages
   * flattened.
   */
  faces?: Texture[];
  /** Blank stock, the back of a single-page leaf. Defaults to the last face. */
  filler?: Texture | null;
  /**
   * Turn index (0 = closed on the cover; N turns the Nth leaf). Controlled: a
   * change from outside turns leaf by leaf, and a drag, flick or tap that lands
   * calls {@link onPageChange}. A spread has `pages.length` turns; the single
   * page has one fewer than there are faces.
   */
  page: number;
  onPageChange: (page: number) => void;
  /**
   * `spread` at an aspect of 1.05 or wider and at least 700px, otherwise
   * `single`. `auto` (default) follows the stage size and swaps only when no
   * leaf is in the air.
   */
  layout?: 'auto' | BookLayout;
  /** Pin a quality tier. `auto` starts on the device's tier and steps down if it cannot hold 60fps. */
  quality?: QualityPreference;
  /** `desk` leans the open book back 8 degrees. `auto` is desk on a spread, upright on a single page. */
  pose?: BookPose;
  /** The layout swapped at rest. `page` is the same face in the new layout, so the parent can follow. */
  onLayoutChange?: (layout: BookLayout, page: number) => void;
  /** The renderer changed: a tier stepped down, or it fell back to the strip curl. */
  onModeChange?: (mode: RenderMode) => void;
  /** Bumped by `useFaceTextures` as faces finish drawing, so the canvas redraws once. */
  revision?: number;
  className?: string;
  style?: React.CSSProperties;
}

/** The book stage. Mounts one {@link BookEngine} and keeps it in step with the props. */
export function Book3D({
  pages,
  faces,
  filler,
  page,
  onPageChange,
  layout = 'auto',
  quality = 'auto',
  pose = 'auto',
  onLayoutChange,
  onModeChange,
  revision = 0,
  className,
  style,
}: Book3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BookEngine | null>(null);
  // Callbacks and the latest page are read through refs, so the engine is made once.
  const cb = useRef({ onPageChange, onLayoutChange, onModeChange, page });
  cb.current = { onPageChange, onLayoutChange, onModeChange, page };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const engine = new BookEngine({
      host,
      layout,
      quality,
      pose,
      onPage: (p) => cb.current.onPageChange(p),
      onLayout: (l, p) => cb.current.onLayoutChange?.(l, p),
      onMode: (m) => cb.current.onModeChange?.(m),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // The engine is made once per mount; layout and quality follow in their own effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setSource({ pages, faces, filler: filler ?? undefined }, cb.current.page);
  }, [pages, faces, filler]);

  useEffect(() => {
    engineRef.current?.setPage(page);
  }, [page, pages, faces, filler]);

  useEffect(() => {
    engineRef.current?.texturesChanged();
  }, [revision]);

  useEffect(() => {
    engineRef.current?.setLayout(layout);
  }, [layout]);

  useEffect(() => {
    engineRef.current?.setQuality(quality);
  }, [quality]);

  return (
    <div
      ref={hostRef}
      data-book-3d=""
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        cursor: 'grab',
        ...style,
      }}
    />
  );
}

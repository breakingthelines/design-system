import type { Texture } from 'three';

import type { RenderMode } from './quality';

/** A physical leaf: its two faces as textures. */
export interface LeafFaces {
  front: Texture;
  back: Texture;
}

/** What the engine asks of a renderer, WebGL or the CSS strip curl. */
export interface BookView {
  readonly mode: RenderMode;
  /** Frames drawn, for tests and the governor. */
  frames: number;
  setLeaves(leaves: LeafFaces[]): void;
  /** Pointer in normalised stage coordinates (-1..1, y up) to book space. */
  toBook(nx: number, ny: number): { x: number; v: number };
  resize(): void;
  /** Draw the current state of the sim. */
  render(): void;
  /** Face textures were drawn or replaced. */
  texturesChanged(): void;
  dispose(): void;
}

/** A texture that has not been drawn yet. The engine shows blank paper in its place and never uploads it. */
export function isPending(t: Texture): boolean {
  return t.userData?.pending === true;
}

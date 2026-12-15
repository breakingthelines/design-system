/**
 * Touch hit area. On a coarse pointer a transparent ::after, centred on the
 * control, grows to at least 44px in each direction. The control itself keeps
 * its drawn size, padding and position (nothing here changes layout).
 *
 * Use it where the neighbours are 44px or more away on both axes. Where two
 * controls sit closer than that, size the ::after by hand and split the gap, so
 * one control's hit area never lands on the next. An ancestor with `overflow`
 * other than visible clips the ::after at its own edge; leave room in it.
 */
export const HIT_44 =
  'relative pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:h-[max(100%,44px)] pointer-coarse:after:w-[max(100%,44px)] pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-[""]';

/** Same, vertical only: for controls that already sit in a row at least as wide as they are. */
export const HIT_44_Y =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:h-[max(100%,44px)] pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-[""]';

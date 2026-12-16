import * as React from 'react';

/* ─────────────────────────────────────────────────────────────────────────────
 * PitchIcon: a football pitch seen from above, upright like a lineup card
 * (halfway line, centre circle, both goal boxes). The glyph for "lineup".
 *
 * Phosphor has no pitch, so this is drawn in Phosphor's construction to sit
 * beside its glyphs: a 256 grid, round caps and joins, `currentColor`, and the
 * same stroke per weight (light 12, regular 16, bold 24). It takes Phosphor's
 * `size` and `weight` props, so it drops into a slot typed for a Phosphor icon.
 *
 * A pitch with formation dots was tried first: at 20px the dots fight the
 * lines and it reads as a keypad.
 * ──────────────────────────────────────────────────────────────────────────── */

export type PitchIconWeight = 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone';

export interface PitchIconProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  /** Edge of the square box. Default `1em`, like Phosphor. */
  size?: number | string;
  /** Stroke weight, on Phosphor's scale. `fill` and `duotone` draw as `regular`. */
  weight?: PitchIconWeight;
}

const STROKE: Record<PitchIconWeight, number> = {
  thin: 8,
  light: 12,
  regular: 16,
  bold: 24,
  fill: 16,
  duotone: 16,
};

function PitchIcon({ size = '1em', weight = 'regular', ...props }: PitchIconProps) {
  return (
    <svg
      data-slot="pitch-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE[weight] ?? STROKE.regular}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={props['aria-label'] ? undefined : true}
      {...props}
    >
      <rect x="48" y="16" width="160" height="224" rx="16" />
      <path d="M48 128H208" />
      <circle cx="128" cy="128" r="24" />
      <path d="M96 16V44H160V16M96 240V212H160V240" />
    </svg>
  );
}

export { PitchIcon };

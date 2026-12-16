import * as React from 'react';
import type { Icon, IconWeight } from '@phosphor-icons/react';
import IconBase from '@phosphor-icons/react/dist/lib/IconBase';

/* ─────────────────────────────────────────────────────────────────────────────
 * PitchIcon: a football pitch seen from above, upright like a lineup card
 * (halfway line, centre circle, both goal boxes). The glyph for "lineup".
 *
 * Phosphor has no pitch, so this is a Phosphor icon built on its own
 * `IconBase`: same 256 grid, round caps and joins, the same stroke per weight
 * (thin 8, light 12, regular 16, bold 24; fill and duotone draw as regular),
 * and the same props and `IconContext`. It drops in wherever a Phosphor `Icon`
 * goes. It draws in `currentColor`; set the colour with CSS rather than the
 * `color` prop.
 *
 * A pitch with formation dots was tried first: at 20px the dots fight the
 * lines and it reads as a keypad.
 * ──────────────────────────────────────────────────────────────────────────── */

const STROKE: Record<IconWeight, number> = {
  thin: 8,
  light: 12,
  regular: 16,
  bold: 24,
  fill: 16,
  duotone: 16,
};

function pitch(strokeWidth: number): React.ReactElement {
  return (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="48" y="16" width="160" height="224" rx="16" />
      <path d="M48 128H208" />
      <circle cx="128" cy="128" r="24" />
      <path d="M96 16V44H160V16M96 240V212H160V240" />
    </g>
  );
}

const WEIGHTS = new Map<IconWeight, React.ReactElement>(
  (Object.keys(STROKE) as IconWeight[]).map((weight) => [weight, pitch(STROKE[weight])])
);

const PitchIcon: Icon = React.forwardRef((props, ref) => (
  <IconBase ref={ref} data-slot="pitch-icon" {...props} weights={WEIGHTS} />
));
PitchIcon.displayName = 'PitchIcon';

export { PitchIcon };

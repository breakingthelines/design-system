'use client';

import * as React from 'react';

import { cn } from '#/lib/utils';

import {
  ARCHETYPE_GLYPHS,
  ARCHETYPE_HEXAGON_PATH,
  ARCHETYPE_ICON_IDS,
  type ArchetypeGlyphPart,
} from './archetype-icon-glyphs';

/* ─────────────────────────────────────────────────────────────────────────────
 * ArchetypeIcon: the hexagon badge beside an archetype's name.
 *
 * Gab's Player Page Archetypes rows (Figma 3808:9130): a solid hexagon with
 * the glyph cut out of it, so the glyph shows the surface behind. Both take
 * `currentColor`, so the caller sets the colour (grey on the dark card, darker
 * grey on a light one). An unknown id draws the hexagon alone.
 *
 * `src` replaces the drawing with an image in the same box, with no hexagon:
 * the slot for an admin-set override.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface ArchetypeIconProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  /** Archetype id, as the archetypes registry stores it ("box-threat"). */
  archetypeId: string;
  /** Edge of the square box in px. Default 20. */
  size?: number;
  /** An image URL or data URL drawn instead of the built-in icon. */
  src?: string | null;
  /**
   * Accessible name. Leave it out where the archetype's name is already
   * written beside the icon: the icon is then decorative.
   */
  label?: string;
}

const STROKE = {
  fill: 'none',
  stroke: '#000',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function GlyphPart({ part }: { part: ArchetypeGlyphPart }) {
  if (typeof part === 'string') return <path d={part} {...STROKE} />;
  if ('ball' in part) {
    const [cx, cy, r = 1.75] = part.ball;
    return <circle cx={cx} cy={cy} r={r} fill="#000" />;
  }
  if ('fill' in part) return <path d={part.d} fill="#000" />;
  return <path d={part.d} {...STROKE} strokeDasharray={part.dash} />;
}

function hasArchetypeIcon(archetypeId: string): boolean {
  return Object.hasOwn(ARCHETYPE_GLYPHS, archetypeId);
}

function ArchetypeIcon({
  archetypeId,
  size = 20,
  src,
  label,
  className,
  style,
  ...props
}: ArchetypeIconProps) {
  const maskId = `archetype-icon-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const glyph = hasArchetypeIcon(archetypeId) ? ARCHETYPE_GLYPHS[archetypeId] : undefined;
  const a11y = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true } as const);

  return (
    <span
      data-slot="archetype-icon"
      data-archetype-id={archetypeId}
      data-variant={src ? 'image' : glyph ? 'glyph' : 'fallback'}
      className={cn('inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size, ...style }}
      {...a11y}
      {...props}
    >
      {src ? (
        <img
          data-slot="archetype-icon-image"
          src={src}
          alt=""
          width={size}
          height={size}
          decoding="async"
          className="size-full object-contain"
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          width={size}
          height={size}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="block"
        >
          {glyph ? (
            <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
              <rect width="24" height="24" fill="#fff" />
              {glyph.map((part, i) => (
                <GlyphPart key={i} part={part} />
              ))}
            </mask>
          ) : null}
          <path
            data-slot="archetype-icon-hexagon"
            d={ARCHETYPE_HEXAGON_PATH}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            mask={glyph ? `url(#${maskId})` : undefined}
          />
        </svg>
      )}
    </span>
  );
}

export { ArchetypeIcon, ARCHETYPE_ICON_IDS, hasArchetypeIcon };

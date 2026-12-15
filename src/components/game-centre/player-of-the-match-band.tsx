'use client';

import { imageChain, useSourceChain } from '#/components/ui/entity-asset-image';
import { useLinkComponent } from '#/components/ui/link-context';
import { cn } from '#/lib/utils';

import { PotmEyebrow } from './player-of-the-match-card';

/* ─────────────────────────────────────────────────────────────────────────────
 * PlayerOfTheMatchBand (Match page Overview, Figma 2316:11627)
 *
 * Full-width band: Gab's eyebrow, then a gradient plate (avatar, name, club)
 * with the provider rating box on its right, then the player's match facts as
 * cells. The rating is the data provider's, shown as white text on grey-300, or
 * on `ratingFill` when the caller passes a band colour. The last cell is always "Rating / From the data
 * provider". From `sm` the plate and cells share one row with 1px rules between
 * cells; below `sm` the facts are lines under the plate.
 *
 * Render-only. Router-agnostic through `useLinkComponent`.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface PlayerOfTheMatchFact {
  title: string;
  detail?: string;
}

export interface PlayerOfTheMatchBandProps {
  name: string;
  /** Route to the player page. The name links when set. */
  href?: string;
  /** Ordered avatar addresses to try (entityAssetCandidates). */
  avatarSources?: readonly string[];
  avatarUrl?: string;
  clubName?: string;
  clubCrestSources?: readonly string[];
  clubCrestUrl?: string;
  /** Provider rating as shown, for example "7.8". */
  ratingText: string;
  /** A fill for the rating box (a rating band colour). Grey-300 when unset. */
  ratingFill?: string;
  /** The player's match facts, at most 4. The band adds the rating cell. */
  facts: readonly PlayerOfTheMatchFact[];
  className?: string;
}

const MAX_FACTS = 4;
const RATING_FACT: PlayerOfTheMatchFact = { title: 'Rating', detail: 'From the data provider' };

export function PlayerOfTheMatchBand({
  name,
  href,
  avatarSources,
  avatarUrl,
  clubName,
  clubCrestSources,
  clubCrestUrl,
  ratingText,
  ratingFill,
  facts,
  className,
}: PlayerOfTheMatchBandProps) {
  const Link = useLinkComponent();
  const cells = [...facts.slice(0, MAX_FACTS), RATING_FACT];
  const nameNode = href ? (
    <Link href={href} className="truncate transition-colors hover:text-[var(--color-red-100)]">
      {name}
    </Link>
  ) : (
    <span className="truncate">{name}</span>
  );

  return (
    <section
      data-slot="player-of-the-match-band"
      aria-label="Player of the Match"
      className={cn(
        'flex w-full flex-col gap-6 rounded-[4px] border border-white/5 bg-[var(--color-grey-200)] p-5 text-white',
        className
      )}
    >
      <PotmEyebrow
        slot="player-of-the-match-band-eyebrow"
        starClassName="text-[var(--color-entity-soft)]"
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-stretch sm:gap-0">
        <div
          data-slot="player-of-the-match-band-plate"
          className="flex w-full min-w-0 items-center gap-2 rounded-[4px] border border-white/5 bg-gradient-to-b from-[#191919] to-[#262525] px-2 py-4 sm:w-[280px] sm:shrink-0"
        >
          <Round
            sources={imageChain(avatarSources, avatarUrl)}
            label={name}
            className="size-9 ring-1 ring-white/5"
            slot="player-of-the-match-band-avatar"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span
              data-slot="player-of-the-match-band-name"
              className="flex min-w-0 text-[14px] font-semibold tracking-tight text-white"
            >
              {nameNode}
            </span>
            {clubName ? (
              <span className="flex min-w-0 items-center gap-1.5">
                <Round
                  sources={imageChain(clubCrestSources, clubCrestUrl)}
                  label={clubName}
                  className="size-4"
                  slot="player-of-the-match-band-crest"
                />
                <span
                  data-slot="player-of-the-match-band-club"
                  className="truncate text-[12px] leading-[18px] tracking-tight text-white"
                >
                  {clubName}
                </span>
              </span>
            ) : null}
          </div>
          <span
            data-slot="player-of-the-match-band-rating"
            role="img"
            aria-label={`Rating ${ratingText} from the data provider`}
            style={ratingFill ? { backgroundColor: ratingFill } : undefined}
            className="shrink-0 rounded-[4px] border border-white/5 bg-[var(--color-grey-300)] p-2 text-[14px] font-semibold tabular-nums tracking-tight text-white backdrop-blur-[15px]"
          >
            <span aria-hidden="true">{ratingText}</span>
          </span>
        </div>
        <ul
          data-slot="player-of-the-match-band-facts"
          className="flex min-w-0 flex-col gap-2 sm:flex-1 sm:flex-row sm:gap-0"
        >
          {cells.map((fact, i) => (
            <li
              key={`${fact.title}-${i}`}
              data-slot="player-of-the-match-band-fact"
              className={cn(
                'text-[12px] leading-[18px] tracking-tight',
                'sm:flex sm:min-w-0 sm:flex-1 sm:flex-col sm:justify-center sm:px-4',
                i > 0 && 'sm:border-l sm:border-white/10'
              )}
            >
              <b className="font-semibold text-white">{fact.title}</b>
              {fact.detail ? (
                <>
                  {' '}
                  <span className="text-[var(--color-grey-500)] sm:block">{fact.detail}</span>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Round({
  sources,
  label,
  className,
  slot,
}: {
  sources: readonly string[];
  label: string;
  className: string;
  slot: string;
}) {
  const { src, onError, imgRef } = useSourceChain(sources);
  return (
    <span
      data-slot={slot}
      aria-hidden="true"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-grey-300)] text-[10px] font-semibold text-white',
        className
      )}
    >
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          ref={imgRef}
          onError={onError}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        initials(label)
      )}
    </span>
  );
}

function initials(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0].slice(0, 2);
  return words[0][0] + words[words.length - 1][0];
}

'use client';

import {
  ArrowClockwise,
  ArrowCounterClockwise,
  CaretDown,
  Lock,
  PauseCircle,
  PlayCircle,
} from '@phosphor-icons/react';

import { cn } from '#/lib/utils';
import { Badge } from './badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from './dropdown-menu';

/* ─────────────────────────────────────────────────────────────────────────────
 * ReadingBar: the toolbar under an article's byline.
 *
 * Figma 92:2934 inside 1:670. Grey-100 bar, 5% white border, 4px radius,
 * 16px / 8px padding, 40px tall. Left: the Focused Reading switch and the text
 * size menu. Right: the audio player. The player is a slot with three states:
 * `ready` (controls), `locked` (the length and a Pro badge, one button) and
 * `none` (nothing is drawn).
 *
 * The bar is presentational. It holds no <audio> element: the host owns the
 * element and passes state in and callbacks out.
 *
 * From `md` up the switch, the text size menu and the player sit on one line,
 * spread edge to edge. Phones: the two groups do not fit in one line, so the
 * options (switch left, text size right) take the first line and the player the
 * second, inside the same box; its seek line grows to the right padding.
 * Hit areas reach 44px on touch through ::after, so the bar keeps Gab's size.
 * ──────────────────────────────────────────────────────────────────────────── */

export type ReadingBarFontSize = 'sm' | 'md' | 'lg';

export type ReadingBarPlayer =
  | { state: 'none' }
  | {
      state: 'locked';
      durationSeconds: number;
      onUnlock: () => void;
      /** Accessible name of the button, for example "Sign in to listen". */
      unlockLabel: string;
    }
  | {
      state: 'ready';
      playing: boolean;
      currentTime: number;
      duration: number;
      speed: number;
      onToggle: () => void;
      onSkip: (delta: number) => void;
      onSeek: (time: number) => void;
      onCycleSpeed: () => void;
    };

export interface ReadingBarProps {
  focused: boolean;
  onFocusedChange: (on: boolean) => void;
  fontSize: ReadingBarFontSize;
  onFontSizeChange: (size: ReadingBarFontSize) => void;
  player: ReadingBarPlayer;
  className?: string;
}

const FONT_SIZE_LABELS: Record<ReadingBarFontSize, string> = {
  sm: 'Small',
  md: 'Medium',
  lg: 'Large',
};

const FONT_SIZES: ReadingBarFontSize[] = ['sm', 'md', 'lg'];

/** m:ss, never "5 min". */
export function formatReadingBarTime(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Hit area that grows to 44px tall on touch while the visual box stays put. */
const HIT =
  'touch-manipulation relative pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:h-11 pointer-coarse:after:min-w-11 pointer-coarse:after:w-[calc(100%+8px)] pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-[""]';

/**
 * The three player controls sit 8px apart, so overlapping ::after areas would
 * steal each other's taps. On touch they become real, adjacent boxes instead.
 */
const CLUSTER_HIT = 'touch-manipulation pointer-coarse:min-h-11 pointer-coarse:min-w-9';

/** Seconds each skip button moves; the button numeral and the callback share it. */
const SKIP_SECONDS = 15;

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

const LABEL_TEXT = 'text-xs leading-[18px] tracking-[-0.03em]';

/** Gab's "on" asset: 25.67 x 24, track grey-300, knob 7px. Flat fills only. */
function SwitchGlyph({ on }: { on: boolean }) {
  return (
    <svg
      aria-hidden="true"
      data-slot="reading-bar-switch-glyph"
      width="25.667"
      height="24"
      viewBox="0 0 25.667 24"
      fill="none"
      className="shrink-0"
    >
      <rect
        x="0.5"
        y="5.5"
        width="24.6669"
        height="13"
        rx="6.5"
        fill="#2B2B2B"
        stroke="var(--color-grey-500)"
      />
      <circle
        cx="7"
        cy="12"
        r="3.5"
        fill={on ? '#fff' : 'var(--color-entity-soft)'}
        className="transition-transform duration-200 motion-reduce:transition-none"
        style={{ transform: on ? 'translateX(11.6669px)' : 'translateX(0)' }}
      />
    </svg>
  );
}

/**
 * Off: the plain words at full strength. On: Gab's bold first halves
 * (Foc used Rea ding), the effect the switch turns on.
 */
function FocusedReadingLabel({ on }: { on: boolean }) {
  if (!on) {
    return (
      <span
        data-slot="reading-bar-switch-label"
        aria-hidden="true"
        className={cn(LABEL_TEXT, 'text-white')}
      >
        Focused Reading
      </span>
    );
  }
  return (
    <span
      data-slot="reading-bar-switch-label"
      aria-hidden="true"
      className={cn(LABEL_TEXT, 'font-light text-white')}
    >
      <b className="font-semibold">Foc</b>used <b className="font-semibold">Rea</b>ding
    </span>
  );
}

const SEEK_THUMB =
  '[&::-webkit-slider-thumb]:size-2 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:scale-0 [&::-webkit-slider-thumb]:transition-transform hover:[&::-webkit-slider-thumb]:scale-100 focus-visible:[&::-webkit-slider-thumb]:scale-100 active:[&::-webkit-slider-thumb]:scale-100 [&::-moz-range-thumb]:size-2 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:scale-0 hover:[&::-moz-range-thumb]:scale-100 focus-visible:[&::-moz-range-thumb]:scale-100 active:[&::-moz-range-thumb]:scale-100 [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent';

function SeekLine({
  currentTime,
  duration,
  onSeek,
}: {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
}) {
  const max = duration > 0 ? duration : 0;
  const pct = max > 0 ? Math.min(100, Math.max(0, (currentTime / max) * 100)) : 0;
  return (
    <input
      type="range"
      data-slot="reading-bar-seek"
      aria-label="Seek"
      aria-valuetext={`${formatReadingBarTime(currentTime)} of ${formatReadingBarTime(max)}`}
      min={0}
      max={max}
      step={1}
      value={Math.min(currentTime, max)}
      onChange={(event) => onSeek(Number(event.currentTarget.value))}
      style={{
        // Played part white, rest grey-500 so the track reads on grey-100. 2px line, never red.
        backgroundImage: `linear-gradient(to right, #fff ${pct}%, #807c7c ${pct}%)`,
        backgroundSize: '100% 2px',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
      className={cn(
        'h-4 min-w-[72px] flex-1 cursor-pointer appearance-none bg-transparent outline-none touch-manipulation pointer-coarse:-my-3.5 pointer-coarse:h-11 md:w-[72px] md:flex-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
        SEEK_THUMB
      )}
    />
  );
}

/** A circular arrow with the seconds set inside it, 26px so the numeral stays legible. */
function SkipGlyph({ Icon }: { Icon: typeof ArrowClockwise }) {
  return (
    <span
      data-slot="reading-bar-skip-glyph"
      className="relative inline-flex size-[26px] items-center justify-center"
    >
      <Icon className="size-[26px]" aria-hidden="true" />
      <span
        aria-hidden="true"
        className="absolute text-[8px] leading-none font-semibold tracking-normal tabular-nums"
      >
        {SKIP_SECONDS}
      </span>
    </span>
  );
}

function ReadyPlayer({ player }: { player: Extract<ReadingBarPlayer, { state: 'ready' }> }) {
  const Icon = player.playing ? PauseCircle : PlayCircle;
  return (
    <div
      data-slot="reading-bar-player"
      data-state="ready"
      className="flex w-full items-center gap-4 md:w-auto"
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          data-slot="reading-bar-play"
          aria-label={player.playing ? 'Pause' : 'Play'}
          onClick={player.onToggle}
          className={cn('inline-flex shrink-0 items-center justify-center text-white', HIT, FOCUS)}
        >
          <Icon weight="fill" className="size-[18px]" aria-hidden="true" />
        </button>
        <span
          data-slot="reading-bar-time"
          className={cn(LABEL_TEXT, 'text-white tabular-nums whitespace-nowrap')}
        >
          {formatReadingBarTime(player.currentTime)} / {formatReadingBarTime(player.duration)}
        </span>
      </div>
      <SeekLine
        currentTime={player.currentTime}
        duration={player.duration}
        onSeek={player.onSeek}
      />
      <div className="flex items-center gap-2 pointer-coarse:gap-0">
        <button
          type="button"
          data-slot="reading-bar-back"
          aria-label={`Rewind ${SKIP_SECONDS} seconds`}
          onClick={() => player.onSkip(-SKIP_SECONDS)}
          className={cn(
            'inline-flex shrink-0 items-center justify-center text-white',
            CLUSTER_HIT,
            FOCUS
          )}
        >
          <SkipGlyph Icon={ArrowCounterClockwise} />
        </button>
        <button
          type="button"
          data-slot="reading-bar-speed"
          aria-label="Playback speed"
          onClick={player.onCycleSpeed}
          className={cn(
            'inline-flex shrink-0 items-center justify-center text-[10px] leading-[18px] font-semibold tracking-[-0.03em] text-white tabular-nums',
            CLUSTER_HIT,
            FOCUS
          )}
        >
          {player.speed}x
        </button>
        <button
          type="button"
          data-slot="reading-bar-forward"
          aria-label={`Forward ${SKIP_SECONDS} seconds`}
          onClick={() => player.onSkip(SKIP_SECONDS)}
          className={cn(
            'inline-flex shrink-0 items-center justify-center text-white',
            CLUSTER_HIT,
            FOCUS
          )}
        >
          <SkipGlyph Icon={ArrowClockwise} />
        </button>
      </div>
    </div>
  );
}

function LockedPlayer({ player }: { player: Extract<ReadingBarPlayer, { state: 'locked' }> }) {
  return (
    <button
      type="button"
      data-slot="reading-bar-player"
      data-state="locked"
      aria-label={player.unlockLabel}
      onClick={player.onUnlock}
      className={cn('flex w-full items-center gap-2 text-left md:w-auto', HIT, FOCUS)}
    >
      <Lock className="size-3.5 shrink-0 text-white" aria-hidden="true" />
      <span className={cn(LABEL_TEXT, 'text-white')}>Listen to this article</span>
      {player.durationSeconds > 0 ? (
        <span
          data-slot="reading-bar-locked-length"
          className={cn(LABEL_TEXT, 'text-[var(--color-entity-muted)] tabular-nums')}
        >
          {formatReadingBarTime(player.durationSeconds)}
        </span>
      ) : null}
      <Badge variant="tintedBrand">Pro</Badge>
    </button>
  );
}

function ReadingBar({
  focused,
  onFocusedChange,
  fontSize,
  onFontSizeChange,
  player,
  className,
}: ReadingBarProps) {
  const sizeName = FONT_SIZE_LABELS[fontSize];
  return (
    <div
      data-slot="reading-bar"
      className={cn(
        'bg-grey-100 flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[4px] border border-white/5 px-4 py-[7px] md:flex-nowrap',
        className
      )}
    >
      <div
        data-slot="reading-bar-options"
        className="flex w-full items-center justify-between gap-4 md:contents"
      >
        <button
          type="button"
          role="switch"
          data-slot="reading-bar-switch"
          aria-checked={focused}
          aria-label="Focused Reading"
          onClick={() => onFocusedChange(!focused)}
          className={cn('inline-flex items-center gap-2', HIT, FOCUS)}
        >
          <SwitchGlyph on={focused} />
          <FocusedReadingLabel on={focused} />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger
            data-slot="reading-bar-text-size"
            aria-label={`Text size: ${sizeName}`}
            className={cn('inline-flex items-center gap-2 text-white', HIT, FOCUS)}
          >
            <span aria-hidden="true" data-slot="reading-bar-aa" className={LABEL_TEXT}>
              Aa
            </span>
            <span className={LABEL_TEXT}>{sizeName}</span>
            <CaretDown className="size-3.5 shrink-0" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup
              value={fontSize}
              onValueChange={(value) => onFontSizeChange(value as ReadingBarFontSize)}
            >
              {FONT_SIZES.map((size) => (
                <DropdownMenuRadioItem key={size} value={size} closeOnClick>
                  {FONT_SIZE_LABELS[size]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {player.state === 'ready' ? <ReadyPlayer player={player} /> : null}
      {player.state === 'locked' ? <LockedPlayer player={player} /> : null}
    </div>
  );
}

export { ReadingBar };

import * as React from 'react';
import { CaretRightIcon } from '@phosphor-icons/react';

import { useLinkComponent } from '#/components/ui/link-context';
import { cn } from '#/lib/utils';

/** Width and height of an issue page: the cover is drawn at this ratio. */
const COVER_ASPECT = 1.28 / 1.71;

/**
 * The size the cover node is laid out at before it is scaled into the card.
 * A page-flip `FaceDOM` sizes its type from its own width, so drawing it at the
 * reader's page width and scaling it down keeps the small cover's proportions
 * identical to the book.
 */
const COVER_DRAW_WIDTH = 640;

/** Rendered cover width per variant, in px. */
const COVER_WIDTH = { full: 204, compact: 48 } as const;

export interface IssueCardProps {
  /**
   * `full` shows the cover large above the title row (a feed, a Thought page,
   * the composer). `compact` is one row with a small cover (a profile list).
   */
  variant?: 'full' | 'compact';
  /**
   * The cover face. Pass a page-flip `FaceDOM` of the issue's cover spec; it is
   * drawn at the reader's page size and scaled. Null shows an empty plate.
   */
  cover?: React.ReactNode;
  /** The issue's title, e.g. "@rahulzola's Issue #1". */
  title: string;
  /** The line under the title, e.g. "First Touch, 15 Dec 2026". */
  meta?: string;
  /**
   * Where the card goes. Omit for a card that is only shown (the composer): it
   * renders a div, with no link and no caret.
   */
  href?: string;
  className?: string;
}

function Cover({ width, children }: { width: number; children: React.ReactNode }) {
  return (
    <div
      data-slot="issue-card-cover"
      className="bg-grey-300 shrink-0 overflow-hidden rounded-[2px] shadow-[0_10px_28px_rgba(0,0,0,0.6)]"
      style={{ width, height: width / COVER_ASPECT }}
    >
      {children == null ? null : (
        <div
          style={{
            width: COVER_DRAW_WIDTH,
            height: COVER_DRAW_WIDTH / COVER_ASPECT,
            transform: `scale(${width / COVER_DRAW_WIDTH})`,
            transformOrigin: '0 0',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * A First Touch issue shown as a card: the cover, the title and the date. It is
 * what a shared issue looks like inside a Thought. Two sizes, one component.
 */
function IssueCard({ variant = 'full', cover, title, meta, href, className }: IssueCardProps) {
  const Link = useLinkComponent();
  const interactive = href != null;
  const Tag = (interactive ? Link : 'div') as React.ElementType;
  // Inside a clickable ThoughtCard: the card's own link wins, the Thought's
  // click does not also fire (it would navigate to the Thought instead).
  const linkProps = interactive
    ? { href, onClick: (e: React.MouseEvent) => e.stopPropagation() }
    : {};

  const text = (
    <div className="min-w-0 flex-1">
      <p
        data-slot="issue-card-title"
        className="text-foreground truncate font-sans text-sm leading-5 font-semibold"
      >
        {title}
      </p>
      {meta ? (
        <p
          data-slot="issue-card-meta"
          className="text-foreground/50 truncate font-sans text-xs leading-[18px]"
        >
          {meta}
        </p>
      ) : null}
    </div>
  );
  const caret = interactive ? (
    <CaretRightIcon className="text-foreground/50 size-4 shrink-0" aria-hidden />
  ) : null;

  if (variant === 'compact') {
    return (
      <Tag
        {...linkProps}
        data-slot="issue-card"
        data-variant="compact"
        className={cn(
          'border-grey-300 bg-grey-100 flex max-w-[420px] items-center gap-3 rounded-[6px] border p-2 pr-3 transition-colors',
          interactive && 'hover:border-grey-500',
          className
        )}
      >
        <Cover width={COVER_WIDTH.compact}>{cover}</Cover>
        {text}
        {caret}
      </Tag>
    );
  }

  return (
    <Tag
      {...linkProps}
      data-slot="issue-card"
      data-variant="full"
      className={cn(
        'border-grey-300 bg-grey-100 block max-w-[420px] overflow-hidden rounded-[6px] border transition-colors',
        interactive && 'hover:border-grey-500',
        className
      )}
    >
      <div className="bg-grey-200 flex justify-center px-6 py-6">
        <Cover width={COVER_WIDTH.full}>{cover}</Cover>
      </div>
      <div className="border-grey-300 flex items-center gap-3 border-t px-4 py-3">
        {text}
        {caret}
      </div>
    </Tag>
  );
}

export { IssueCard };

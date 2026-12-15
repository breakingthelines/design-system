import * as React from 'react';
import { Export } from '@phosphor-icons/react';

import { cn } from '#/lib/utils';
import { HIT_44 } from '#/lib/hit-area';

/* ─────────────────────────────────────────────────────────────────────────────
 * EntityPanel: the panel chrome Gab draws on every entity page card.
 *
 * Figma 3809:12501 (Transfers), 3808:9268 (Next matches), 3808:9470 (Form),
 * 3808:9337 (This season). Grey-200 fill, 5% white border, 8px radius, 16px
 * padding and gap. The title is 14px semibold; the action on the right is
 * 12px muted, either a text link ("View all", "See more") or "Share" with the
 * Export icon.
 *
 * There is no per-panel signature. The gradient Gab puts behind the Form panel
 * is not drawn: the panel stays flat.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface EntityPanelAction {
  label: string;
  href?: string;
  onClick?: () => void;
  /** `share` adds the Export icon after the label. */
  icon?: 'share';
}

export interface EntityPanelProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  'title' | 'slot'
> {
  /** A string, or a node such as a season dropdown. */
  title: React.ReactNode;
  action?: EntityPanelAction;
  /** Sits between the title and the action, for a toggle or a dropdown. */
  slot?: React.ReactNode;
  children?: React.ReactNode;
}

const ACTION_CLASS = cn(
  HIT_44,
  'inline-flex touch-manipulation items-center gap-2 text-xs leading-[18px] tracking-[-0.03em] text-[var(--color-entity-muted)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
);

function EntityPanelActionLink({ action }: { action: EntityPanelAction }) {
  const content = (
    <>
      <span>{action.label}</span>
      {action.icon === 'share' ? <Export aria-hidden size={14} /> : null}
    </>
  );
  if (action.href) {
    return (
      <a data-slot="entity-panel-action" href={action.href} className={ACTION_CLASS}>
        {content}
      </a>
    );
  }
  return (
    <button
      type="button"
      data-slot="entity-panel-action"
      onClick={action.onClick}
      className={ACTION_CLASS}
    >
      {content}
    </button>
  );
}

function EntityPanel({ title, action, slot, className, children, ...props }: EntityPanelProps) {
  return (
    <section
      data-slot="entity-panel"
      className={cn(
        'flex min-w-0 flex-col gap-4 rounded-lg border border-white/5 bg-[var(--color-grey-200)] p-4 text-white',
        className
      )}
      {...props}
    >
      <header data-slot="entity-panel-header" className="flex items-center justify-between gap-3">
        <h2
          data-slot="entity-panel-title"
          className="m-0 text-sm font-semibold tracking-[-0.03em] text-white"
        >
          {title}
        </h2>
        {slot || action ? (
          <div className="flex items-center gap-3">
            {slot}
            {action ? <EntityPanelActionLink action={action} /> : null}
          </div>
        ) : null}
      </header>
      {children}
    </section>
  );
}

export { EntityPanel };

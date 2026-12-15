'use client';

import * as React from 'react';

import { cn } from '#/lib/utils';
import { useLinkComponent } from '#/components/ui/link-context';

/* ─────────────────────────────────────────────────
 * ShortcutBar (Figma 3395:25335, Arena)
 *
 * A "Shortcuts" label and a row of small link buttons: grey-100 fill, white/5
 * border, radius 8, padding 8, a 16px icon, 12px grey-500 text. The row
 * scrolls sideways when it does not fit (no wrap) while the label stays put.
 * On coarse pointers each link is at least 44px tall.
 * ───────────────────────────────────────────────── */

interface ShortcutBarProps extends Omit<React.ComponentProps<'nav'>, 'children'> {
  /** Label before the links. */
  label?: string;
  children: React.ReactNode;
}

function ShortcutBar({ className, label = 'Shortcuts', children, ...props }: ShortcutBarProps) {
  const labelId = React.useId();
  return (
    <nav
      data-slot="shortcut-bar"
      aria-labelledby={labelId}
      className={cn('flex min-w-0 items-center gap-4', className)}
      {...props}
    >
      <p
        id={labelId}
        className="shrink-0 text-xs leading-[18px] tracking-[-0.36px] text-[var(--color-entity-muted)]"
      >
        {label}
      </p>
      <div
        data-slot="shortcut-bar-links"
        className="-m-1 flex min-w-0 items-center gap-1 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </nav>
  );
}

interface ShortcutLinkProps extends Omit<React.ComponentProps<'a'>, 'href'> {
  href: string;
  /** 16px icon. */
  icon?: React.ReactNode;
  /** Plain anchor instead of the router link, for other origins. */
  external?: boolean;
}

function ShortcutLink({ className, href, icon, external, children, ...props }: ShortcutLinkProps) {
  const LinkComponent = useLinkComponent();
  const Tag = external ? 'a' : LinkComponent;
  return (
    <Tag
      data-slot="shortcut-link"
      href={href}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-white/5 bg-grey-100 p-2',
        'text-xs leading-[18px] tracking-[-0.36px] whitespace-nowrap text-[var(--color-entity-muted)] transition-colors',
        'hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40',
        '[touch-action:manipulation] [@media(pointer:coarse)]:min-h-11',
        className
      )}
      {...props}
    >
      {icon ? (
        <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
          {icon}
        </span>
      ) : null}
      {children}
    </Tag>
  );
}

export { ShortcutBar, ShortcutLink, type ShortcutBarProps, type ShortcutLinkProps };

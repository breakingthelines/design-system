'use client';

import * as React from 'react';
import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';

import { cn } from '#/lib/utils';

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn('flex flex-col gap-3', className)}
      {...props}
    />
  );
}

function TabsList({ className, children, ...props }: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        'relative inline-flex h-9 items-center gap-1 border-b border-white/10 px-0',
        className
      )}
      {...props}
    >
      {children}
      <TabsPrimitive.Indicator
        data-slot="tabs-indicator"
        className="bg-foreground pointer-events-none absolute bottom-0 h-px transition-[left,width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        style={{
          left: 'var(--active-tab-left)',
          width: 'var(--active-tab-width)',
        }}
      />
    </TabsPrimitive.List>
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        'text-muted-foreground relative inline-flex h-9 cursor-pointer items-center justify-center border-0 bg-transparent px-3 text-xs font-medium tracking-wide whitespace-nowrap transition-colors outline-none',
        'hover:text-foreground/80',
        'data-selected:text-foreground',
        'focus-visible:text-foreground',
        'disabled:pointer-events-none disabled:opacity-40',
        className
      )}
      {...props}
    />
  );
}

interface TabsContentProps extends TabsPrimitive.Panel.Props {
  /**
   * Crossfade and slide between panels, by the direction of the tab change.
   * Put the panels in a `TabsPanels` so the outgoing one overlaps the incoming
   * one instead of stacking under it. Reduced motion switches instantly.
   */
  animated?: boolean;
}

/**
 * The outgoing panel fades out and drifts 12px away from the picked tab in
 * 100ms, and leaves the layout at once, so the container takes the new
 * panel's height the moment the tab changes instead of growing and then
 * snapping back. The incoming panel follows 40ms later from 12px on the
 * picked tab's side, fading in over 200ms on a strong ease-out, so the two
 * lists barely overlap. base-ui keeps the outgoing panel mounted until its
 * transition ends and marks both with `data-activation-direction`.
 */
const ANIMATED_PANEL = cn(
  '[grid-area:1/1] min-w-0',
  'transition-[opacity,translate] delay-40 duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
  'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
  'data-[ending-style]:delay-0 data-[ending-style]:duration-100 data-[ending-style]:ease-out',
  'data-[ending-style]:pointer-events-none data-[ending-style]:absolute data-[ending-style]:inset-x-0 data-[ending-style]:top-0',
  'data-[activation-direction=right]:data-[starting-style]:translate-x-3',
  'data-[activation-direction=left]:data-[starting-style]:-translate-x-3',
  'data-[activation-direction=right]:data-[ending-style]:-translate-x-3',
  'data-[activation-direction=left]:data-[ending-style]:translate-x-3',
  'motion-reduce:transition-none'
);

function TabsContent({ className, animated = false, ...props }: TabsContentProps) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      data-animated={animated || undefined}
      className={cn('outline-none', animated && ANIMATED_PANEL, className)}
      {...props}
    />
  );
}

/**
 * Holds animated `TabsContent` panels in one grid cell, so a tab change
 * overlaps the two panels rather than stacking them, and the height never
 * jumps. Give it a fixed height (a dropdown) and make each panel scroll, or
 * let it follow the active panel (a page).
 */
function TabsPanels({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="tabs-panels" className={cn('relative grid min-h-0', className)} {...props} />
  );
}

export { Tabs, TabsContent, TabsList, TabsPanels, TabsTrigger, type TabsContentProps };

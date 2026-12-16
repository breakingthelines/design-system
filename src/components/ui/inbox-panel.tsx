'use client';

import * as React from 'react';
import { CaretLeft } from '@phosphor-icons/react';

import { Tabs, TabsContent, TabsList, TabsPanels, TabsTrigger } from '#/components/ui/tabs';
import { cn } from '#/lib/utils';

export type InboxPanelTab = 'activity' | 'tasks';

export interface InboxPanelProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The Activity list (usually `InboxGroups`). */
  activity: React.ReactNode;
  /** The Tasks list (usually `InboxList`). */
  tasks: React.ReactNode;
  /** A blue dot after "Tasks" while a task is unread. */
  tasksUnread?: boolean;
  /** Shows "Mark all read" in the header. */
  onMarkAllRead?: () => void;
  markAllReadPending?: boolean;
  /** A back caret before the heading: the phone sheet's way out. */
  onBack?: () => void;
  /** Under the lists ("View Inbox"). */
  footer?: React.ReactNode;
  tab?: InboxPanelTab;
  defaultTab?: InboxPanelTab;
  onTabChange?: (tab: InboxPanelTab) => void;
}

/**
 * The Inbox as a panel: "Inbox" and "Mark all read", the Activity and Tasks
 * tabs with a sliding underline, the two lists, and a footer. Fills its
 * parent's height and each list scrolls on its own, so switching tabs never
 * changes the panel's size. The header dropdown gives it a fixed height; the
 * phone sheet gives it the screen.
 */
function InboxPanel({
  activity,
  tasks,
  tasksUnread,
  onMarkAllRead,
  markAllReadPending,
  onBack,
  footer,
  tab,
  defaultTab = 'activity',
  onTabChange,
  className,
  ...props
}: InboxPanelProps) {
  return (
    <div
      data-slot="inbox-panel"
      className={cn('-mx-2 flex h-full min-h-0 flex-col px-2', className)}
      {...props}
    >
      <div className="flex items-center justify-between gap-3 pt-3 pb-1">
        <span className="flex min-w-0 items-center gap-1">
          {onBack ? (
            <button
              type="button"
              aria-label="Close Inbox"
              data-slot="inbox-back"
              onClick={onBack}
              className="-ml-2 flex size-9 cursor-pointer items-center justify-center rounded-[4px] text-white transition-colors hover:bg-white/5"
            >
              <CaretLeft aria-hidden="true" className="size-4" />
            </button>
          ) : null}
          <h2 className="text-sm font-medium tracking-[-0.42px] text-white">Inbox</h2>
        </span>
        {onMarkAllRead ? (
          <button
            type="button"
            data-slot="inbox-mark-all"
            onClick={(event) => {
              event.stopPropagation();
              onMarkAllRead();
            }}
            disabled={markAllReadPending}
            aria-busy={markAllReadPending || undefined}
            className="text-grey-500 cursor-pointer text-xs tracking-[-0.36px] transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            Mark all read
          </button>
        ) : null}
      </div>
      <Tabs
        value={tab}
        defaultValue={tab === undefined ? defaultTab : undefined}
        onValueChange={(value) => onTabChange?.(value as InboxPanelTab)}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <TabsList className="w-full shrink-0 justify-start gap-5">
          <TabsTrigger value="activity" className="px-0 text-sm font-normal tracking-[-0.42px]">
            Activity
          </TabsTrigger>
          <TabsTrigger value="tasks" className="px-0 text-sm font-normal tracking-[-0.42px]">
            Tasks
            {tasksUnread ? (
              <span
                aria-hidden="true"
                data-slot="inbox-tasks-dot"
                className="ml-1.5 block size-1 rounded-full bg-[#00a1eb]"
              />
            ) : null}
            {tasksUnread ? <span className="sr-only">, unread</span> : null}
          </TabsTrigger>
        </TabsList>
        <TabsPanels className="-mx-2 flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden">
          <TabsContent
            animated
            value="activity"
            className="h-full overflow-x-hidden overflow-y-auto overscroll-contain px-2"
          >
            {activity}
          </TabsContent>
          <TabsContent
            animated
            value="tasks"
            className="h-full overflow-x-hidden overflow-y-auto overscroll-contain px-2"
          >
            {tasks}
          </TabsContent>
        </TabsPanels>
      </Tabs>
      {footer ? (
        <div data-slot="inbox-footer" className="shrink-0 border-t border-white/5">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

export { InboxPanel };

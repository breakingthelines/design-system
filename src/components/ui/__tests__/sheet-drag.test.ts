import { describe, expect, it, vi } from 'vitest';

import {
  canArmDismissDrag,
  chainScrollTop,
  classifyTouchMove,
  createDragToDismissController,
  type DragPointerEvent,
} from '../sheet-drag';

function point(clientY: number, timeStamp: number, pointerId = 1): DragPointerEvent {
  return { clientY, timeStamp, pointerId };
}

describe('canArmDismissDrag', () => {
  it('is armable at the top of the scroll container', () => {
    expect(canArmDismissDrag(0)).toBe(true);
  });

  it('is armable when there is no scrollable body at all', () => {
    expect(canArmDismissDrag(undefined)).toBe(true);
    expect(canArmDismissDrag(null)).toBe(true);
  });

  it('is not armable when the body has scroll remaining', () => {
    expect(canArmDismissDrag(1)).toBe(false);
    expect(canArmDismissDrag(320)).toBe(false);
  });
});

describe('createDragToDismissController — the load-bearing gesture-arbitration rule', () => {
  it('does not fire while the body has scroll remaining, even for a large fast downward drag', () => {
    const onDrag = vi.fn();
    const onDragEnd = vi.fn();
    const controller = createDragToDismissController({
      getScrollTop: () => 40, // scrolled down — native scroll must win
      onDrag,
      onDragEnd,
    });

    controller.onPointerDown(point(100, 0));
    controller.onPointerMove(point(400, 20)); // 300px in 20ms — would easily clear both thresholds
    controller.onPointerUp(point(400, 20));

    // Never armed: no drag offsets reported, no end-of-gesture callback at all.
    expect(onDrag).not.toHaveBeenCalled();
    expect(onDragEnd).not.toHaveBeenCalled();
  });

  it('does fire from the top, once the release crosses the distance threshold', () => {
    const onDrag = vi.fn();
    const onDragEnd = vi.fn();
    const controller = createDragToDismissController({
      getScrollTop: () => 0, // scrolled to the top — dismiss-drag may arm
      onDrag,
      onDragEnd,
    });

    controller.onPointerDown(point(100, 0));
    controller.onPointerMove(point(260, 300)); // 160px, well past the 120px default threshold
    controller.onPointerUp(point(260, 300));

    expect(onDrag).toHaveBeenCalledWith(160);
    expect(onDragEnd).toHaveBeenCalledWith({ dismissed: true });
  });

  it('does fire from the top on a fast flick even when the distance is small (velocity gate)', () => {
    const onDrag = vi.fn();
    const onDragEnd = vi.fn();
    const controller = createDragToDismissController({
      getScrollTop: () => 0,
      onDrag,
      onDragEnd,
    });

    controller.onPointerDown(point(100, 0));
    controller.onPointerMove(point(140, 10)); // 40px in 10ms = 4px/ms, well past 0.5px/ms
    controller.onPointerUp(point(140, 10));

    expect(onDragEnd).toHaveBeenCalledWith({ dismissed: true });
  });

  it('snaps back (does not dismiss) from the top for a small, slow drag under both thresholds', () => {
    const onDrag = vi.fn();
    const onDragEnd = vi.fn();
    const controller = createDragToDismissController({
      getScrollTop: () => 0,
      onDrag,
      onDragEnd,
    });

    controller.onPointerDown(point(100, 0));
    controller.onPointerMove(point(130, 400)); // 30px over 400ms — small and slow
    controller.onPointerUp(point(130, 400));

    expect(onDragEnd).toHaveBeenCalledWith({ dismissed: false });
    // Offset resets to 0 so the caller can spring the panel back into place.
    expect(onDrag).toHaveBeenLastCalledWith(0);
  });

  it('ignores upward movement (clamps the reported offset at 0)', () => {
    const onDrag = vi.fn();
    const onDragEnd = vi.fn();
    const controller = createDragToDismissController({
      getScrollTop: () => 0,
      onDrag,
      onDragEnd,
    });

    controller.onPointerDown(point(200, 0));
    controller.onPointerMove(point(120, 50)); // moved up
    controller.onPointerUp(point(120, 50));

    expect(onDrag).toHaveBeenCalledWith(0);
    expect(onDragEnd).toHaveBeenCalledWith({ dismissed: false });
  });

  it('ignores events from a second pointer while a gesture is already active', () => {
    const onDrag = vi.fn();
    const onDragEnd = vi.fn();
    const controller = createDragToDismissController({
      getScrollTop: () => 0,
      onDrag,
      onDragEnd,
    });

    controller.onPointerDown(point(100, 0, 1));
    controller.onPointerMove(point(400, 10, 2)); // different pointerId
    controller.onPointerUp(point(400, 10, 2));

    expect(onDragEnd).not.toHaveBeenCalled();
  });

  it('always arms from a handle/affordance regardless of body scroll position', () => {
    const onDrag = vi.fn();
    const onDragEnd = vi.fn();
    const controller = createDragToDismissController({
      getScrollTop: () => 500, // body is scrolled deep into the thread
      onDrag,
      onDragEnd,
      alwaysArm: true, // e.g. the sheet's grab handle, not part of the body
    });

    controller.onPointerDown(point(100, 0));
    controller.onPointerMove(point(260, 300));
    controller.onPointerUp(point(260, 300));

    expect(onDragEnd).toHaveBeenCalledWith({ dismissed: true });
  });

  it('treats pointercancel as a non-dismissing end of the gesture', () => {
    const onDrag = vi.fn();
    const onDragEnd = vi.fn();
    const controller = createDragToDismissController({
      getScrollTop: () => 0,
      onDrag,
      onDragEnd,
    });

    controller.onPointerDown(point(100, 0));
    controller.onPointerMove(point(300, 300)); // would have dismissed on pointerup
    controller.onPointerCancel(point(300, 300));

    expect(onDragEnd).toHaveBeenCalledWith({ dismissed: false });
  });
});

describe('createDragToDismissController — isArmed', () => {
  it('is armed from a pointer down at the top until the gesture ends', () => {
    const controller = createDragToDismissController({
      getScrollTop: () => 0,
      onDrag: vi.fn(),
      onDragEnd: vi.fn(),
    });
    expect(controller.isArmed()).toBe(false);
    controller.onPointerDown(point(100, 0));
    expect(controller.isArmed()).toBe(true);
    controller.onPointerUp(point(110, 10));
    expect(controller.isArmed()).toBe(false);
  });

  it('is never armed while the body has scroll remaining', () => {
    const controller = createDragToDismissController({
      getScrollTop: () => 12,
      onDrag: vi.fn(),
      onDragEnd: vi.fn(),
    });
    controller.onPointerDown(point(100, 0));
    expect(controller.isArmed()).toBe(false);
  });
});

describe('chainScrollTop', () => {
  type Node = { scrollTop: number; parentElement: Node | null; scrolls: boolean };
  const node = (scrollTop: number, scrolls: boolean, parent: Node | null): Node => ({
    scrollTop,
    scrolls,
    parentElement: parent,
  });
  const scrolls = (n: { scrollTop: number; parentElement: unknown }) => (n as Node).scrolls;

  it('reads a scrolled list nested inside an unscrolled body', () => {
    const body = node(0, true, null);
    const list = node(240, true, body);
    const row = node(0, false, list);
    expect(chainScrollTop(row, body, scrolls)).toBe(240);
  });

  it('is zero when every scroller on the chain is at the top', () => {
    const body = node(0, true, null);
    const list = node(0, true, body);
    expect(chainScrollTop(list, body, scrolls)).toBe(0);
  });

  it('ignores elements that do not scroll, and stops at the boundary', () => {
    const outside = node(500, true, null);
    const body = node(0, true, outside);
    const wrapper = node(80, false, body);
    expect(chainScrollTop(wrapper, body, scrolls)).toBe(0);
  });

  it('falls back to the boundary when the gesture has no target', () => {
    const body = node(30, true, null);
    expect(chainScrollTop(null, body, scrolls)).toBe(30);
  });
});

describe('classifyTouchMove', () => {
  it('waits inside the slop', () => {
    expect(classifyTouchMove({ deltaY: 3, armed: true })).toBe('pending');
    expect(classifyTouchMove({ deltaY: -3, armed: true })).toBe('pending');
  });

  it('drags the sheet down only when armed', () => {
    expect(classifyTouchMove({ deltaY: 20, armed: true })).toBe('dismiss-drag');
    expect(classifyTouchMove({ deltaY: 20, armed: false })).toBe('scroll');
  });

  it('leaves an upward gesture to the content, armed or not', () => {
    expect(classifyTouchMove({ deltaY: -20, armed: true })).toBe('scroll');
  });
});

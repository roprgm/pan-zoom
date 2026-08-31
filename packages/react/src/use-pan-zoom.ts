import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  screenToWorld as projectScreenToWorld,
  worldToScreen as projectWorldToScreen,
  type Point,
  type Size,
} from "./camera";
import { createPanZoomEngine, type PointerEndReason } from "./engine";
import { normalizeOptions } from "./options";
import type { PanZoomOptions, UsePanZoomResult } from "./types";

const SURFACE_STYLE: CSSProperties = {
  overscrollBehavior: "contain",
  userSelect: "none",
  WebkitUserSelect: "none",
};

function surfaceStyle(enabled: boolean): CSSProperties {
  return { ...SURFACE_STYLE, touchAction: enabled ? "none" : "auto" };
}

function pointFromClient(element: Element, clientX: number, clientY: number): Point {
  const rect = element.getBoundingClientRect();
  return { x: clientX - rect.left, y: clientY - rect.top };
}

function wheelDelta(event: WheelEvent, viewport: Size): Point {
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
    return { x: event.deltaX * 16, y: event.deltaY * 16 };
  }

  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    return { x: event.deltaX * viewport.width, y: event.deltaY * viewport.height };
  }

  return { x: event.deltaX, y: event.deltaY };
}

export function usePanZoom<ElementType extends Element = HTMLDivElement>(
  options: PanZoomOptions,
): UsePanZoomResult<ElementType> {
  const config = useMemo(
    () => normalizeOptions(options),
    [
      options.bounds.height,
      options.bounds.width,
      options.bounds.x,
      options.bounds.y,
      options.enabled,
      options.fit,
      options.initialZoom,
      options.maxZoom,
      options.minZoom,
      options.mouseZoom,
      options.padding,
      options.wheelMode,
    ],
  );
  const surfaceRef = useRef<ElementType>(null);
  const [engine] = useState(() => createPanZoomEngine(config));
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);

  function handlePointerDown(event: ReactPointerEvent<ElementType>): void {
    const acceptsMouseButton = event.button === 0 || event.button === 1;

    if (event.pointerType === "mouse" && !acceptsMouseButton) {
      return;
    }

    const point = pointFromClient(event.currentTarget, event.clientX, event.clientY);

    if (!engine.pointerDown(event.pointerId, point)) {
      return;
    }

    event.preventDefault();

    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.focus({ preventScroll: true });
    }

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<ElementType>): void {
    const point = pointFromClient(event.currentTarget, event.clientX, event.clientY);

    if (engine.pointerMove(event.pointerId, point)) {
      event.preventDefault();
    }
  }

  function endPointer(event: ReactPointerEvent<ElementType>, reason: PointerEndReason): void {
    const point = pointFromClient(event.currentTarget, event.clientX, event.clientY);
    engine.pointerMove(event.pointerId, point);
    engine.pointerEnd(event.pointerId, event.pointerType, reason);
  }

  function handleDoubleClick(event: ReactMouseEvent<ElementType>): void {
    if (!config.enabled) {
      return;
    }

    const point = pointFromClient(event.currentTarget, event.clientX, event.clientY);

    if (engine.doubleClick(point, event.shiftKey ? "out" : "in")) {
      event.preventDefault();
    }
  }

  function handleKeyDown(event: ReactKeyboardEvent<ElementType>): void {
    if (!config.enabled || event.target !== event.currentTarget) {
      return;
    }

    const horizontalStep = Math.max(40, snapshot.viewport.width * 0.08);
    const verticalStep = Math.max(40, snapshot.viewport.height * 0.08);
    const directions: Readonly<Record<string, Point>> = {
      ArrowLeft: { x: horizontalStep, y: 0 },
      ArrowRight: { x: -horizontalStep, y: 0 },
      ArrowUp: { x: 0, y: verticalStep },
      ArrowDown: { x: 0, y: -verticalStep },
    };
    const direction = directions[event.key];

    if (direction !== undefined) {
      event.preventDefault();
      engine.panBy(direction);
      return;
    }

    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      engine.zoomBy(1.25);
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      engine.zoomBy(0.8);
    } else if (event.key === "0") {
      event.preventDefault();
      engine.reset();
    }
  }

  useEffect(() => {
    engine.setOptions(config);
  }, [config, engine]);

  useEffect(() => {
    const surface = surfaceRef.current;

    if (surface === null) {
      return;
    }

    const updateSize = (): void => {
      const rect = surface.getBoundingClientRect();
      engine.resize({ width: rect.width, height: rect.height });
    };
    const observer = new ResizeObserver(updateSize);
    updateSize();
    observer.observe(surface);
    return () => observer.disconnect();
  }, [engine]);

  useEffect(() => {
    const surface = surfaceRef.current;

    if (surface === null) {
      return;
    }

    const listener = (event: Event): void => {
      if (!(event instanceof WheelEvent)) {
        return;
      }

      const input = {
        delta: wheelDelta(event, engine.getSnapshot().viewport),
        focalPoint: pointFromClient(surface, event.clientX, event.clientY),
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
      };

      if (engine.wheel(input)) {
        event.preventDefault();
      }
    };
    surface.addEventListener("wheel", listener, { passive: false });
    return () => surface.removeEventListener("wheel", listener);
  }, [engine]);

  useEffect(() => () => engine.dispose(), [engine]);

  return {
    surfaceRef,
    surfaceProps: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: (event) => endPointer(event, "up"),
      onPointerCancel: (event) => endPointer(event, "cancel"),
      onLostPointerCapture: (event) => endPointer(event, "cancel"),
      onDoubleClick: handleDoubleClick,
      onKeyDown: handleKeyDown,
      tabIndex: config.enabled ? 0 : -1,
      style: surfaceStyle(config.enabled),
    },
    ...snapshot,
    moveTo: engine.moveTo,
    panBy: engine.panBy,
    zoomBy: engine.zoomBy,
    reset: engine.reset,
    screenToWorld: (point) => projectScreenToWorld(engine.getSnapshot().camera, point),
    worldToScreen: (point) => projectWorldToScreen(engine.getSnapshot().camera, point),
  };
}

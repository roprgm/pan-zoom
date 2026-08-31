import {
  constrainCamera,
  constrainTranslation,
  createCameraLimits,
  fitCamera,
  limitScale,
  screenToWorld,
  settleCamera,
  zoomCameraAt,
  type Camera,
  type CameraLimits,
  type Point,
  type Size,
} from "./camera";
import type { PanZoomConfig } from "./options";
import type { CameraTransition } from "./types";

export type PanZoomSnapshot = Readonly<{
  camera: Camera;
  viewport: Size;
  zoom: number;
  isReady: boolean;
  isInteracting: boolean;
}>;

export type WheelInput = Readonly<{
  delta: Point;
  focalPoint: Point;
  ctrlKey: boolean;
  shiftKey: boolean;
}>;

export type PointerEndReason = "cancel" | "up";

export type PanZoomEngine = Readonly<{
  getSnapshot: () => PanZoomSnapshot;
  subscribe: (listener: () => void) => () => void;
  setOptions: (config: PanZoomConfig) => void;
  resize: (viewport: Size) => void;
  pointerDown: (pointerId: number, point: Point) => boolean;
  pointerMove: (pointerId: number, point: Point) => boolean;
  pointerEnd: (pointerId: number, pointerType: string, reason: PointerEndReason) => void;
  wheel: (input: WheelInput) => boolean;
  doubleClick: (point: Point, direction: "in" | "out") => boolean;
  moveTo: (camera: Camera, transition?: CameraTransition) => void;
  panBy: (delta: Point, transition?: CameraTransition) => void;
  zoomBy: (factor: number, focalPoint?: Point, transition?: CameraTransition) => void;
  reset: (transition?: CameraTransition) => void;
  dispose: () => void;
}>;

type PanGesture = {
  kind: "pan";
  pointerId: number;
  origin: Point;
  last: Point;
  moved: boolean;
};

type PinchGesture = Readonly<{
  kind: "pinch";
  pointerIds: readonly [number, number];
  startDistance: number;
  startScale: number;
  anchor: Point;
}>;

type Gesture = Readonly<{ kind: "idle" }> | PanGesture | PinchGesture;

const INITIAL_CAMERA: Camera = { x: 0, y: 0, scale: 1 };
const ZERO_SIZE: Size = { width: 0, height: 0 };
const IDLE_GESTURE: Gesture = { kind: "idle" };

function sameCamera(left: Camera, right: Camera): boolean {
  return left.x === right.x && left.y === right.y && left.scale === right.scale;
}

function sameSnapshot(left: PanZoomSnapshot, right: PanZoomSnapshot): boolean {
  return (
    sameCamera(left.camera, right.camera) &&
    left.viewport.width === right.viewport.width &&
    left.viewport.height === right.viewport.height &&
    left.zoom === right.zoom &&
    left.isReady === right.isReady &&
    left.isInteracting === right.isInteracting
  );
}

function midpoint(first: Point, second: Point): Point {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

function distance(first: Point, second: Point): number {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

function firstPointer(pointers: ReadonlyMap<number, Point>): readonly [number, Point] | null {
  for (const entry of pointers) {
    return entry;
  }

  return null;
}

function interpolateCamera(from: Camera, to: Camera, progress: number): Camera {
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
    scale: from.scale + (to.scale - from.scale) * progress,
  };
}

function reframeCamera(camera: Camera, previous: CameraLimits, next: CameraLimits): Camera {
  const previousCenter = {
    x: previous.viewport.width / 2,
    y: previous.viewport.height / 2,
  };
  const nextCenter = { x: next.viewport.width / 2, y: next.viewport.height / 2 };
  const worldCenter = screenToWorld(camera, previousCenter);
  const scale = next.baseScale * (camera.scale / previous.baseScale);

  return constrainCamera(
    {
      x: nextCenter.x - worldCenter.x * scale,
      y: nextCenter.y - worldCenter.y * scale,
      scale,
    },
    next,
    "hard",
  );
}

function assertZoomFactor(factor: number): void {
  if (!Number.isFinite(factor) || factor <= 0) {
    throw new Error("PanZoom zoom factor must be a positive finite number.");
  }
}

function reducedMotion(): boolean {
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function createPanZoomEngine(initialConfig: PanZoomConfig): PanZoomEngine {
  let config = initialConfig;
  let limits: CameraLimits | null = null;
  let gesture: Gesture = IDLE_GESTURE;
  let animationFrame: number | null = null;
  let lastTap: Readonly<{ point: Point; timestamp: number }> | null = null;
  let lastMouseZoom = -Infinity;
  let lastTouchZoom = -Infinity;
  let snapshot: PanZoomSnapshot = {
    camera: INITIAL_CAMERA,
    viewport: ZERO_SIZE,
    zoom: initialConfig.initialZoom,
    isReady: false,
    isInteracting: false,
  };
  const pointers = new Map<number, Point>();
  const listeners = new Set<() => void>();

  function publish(next: PanZoomSnapshot): void {
    if (sameSnapshot(snapshot, next)) {
      return;
    }

    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  function publishCamera(camera: Camera): void {
    const zoom = limits === null ? config.initialZoom : camera.scale / limits.baseScale;
    publish({ ...snapshot, camera, zoom });
  }

  function publishInteraction(isInteracting: boolean): void {
    publish({ ...snapshot, isInteracting });
  }

  function cancelAnimation(): void {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
  }

  function animateTo(target: Camera, duration = 280): void {
    cancelAnimation();
    const from = snapshot.camera;

    if (sameCamera(from, target) || reducedMotion()) {
      publishCamera(target);
      return;
    }

    const startedAt = performance.now();
    const step = (timestamp: number): void => {
      const elapsed = Math.min(1, (timestamp - startedAt) / duration);
      const progress = 1 - (1 - elapsed) ** 3;
      publishCamera(interpolateCamera(from, target, progress));

      if (elapsed < 1) {
        animationFrame = requestAnimationFrame(step);
        return;
      }

      animationFrame = null;
    };
    animationFrame = requestAnimationFrame(step);
  }

  function commitCamera(camera: Camera, transition: CameraTransition): void {
    if (limits === null) {
      return;
    }

    const target = settleCamera(camera, limits);

    if (transition === "instant") {
      cancelAnimation();
      publishCamera(target);
      return;
    }

    animateTo(target);
  }

  function moveTo(camera: Camera, transition: CameraTransition = "smooth"): void {
    commitCamera(camera, transition);
  }

  function panBy(delta: Point, transition: CameraTransition = "smooth"): void {
    const camera = snapshot.camera;
    commitCamera({ ...camera, x: camera.x + delta.x, y: camera.y + delta.y }, transition);
  }

  function zoomBy(
    factor: number,
    focalPoint?: Point,
    transition: CameraTransition = "smooth",
  ): void {
    assertZoomFactor(factor);

    if (limits === null) {
      return;
    }

    const focal = focalPoint ?? {
      x: limits.viewport.width / 2,
      y: limits.viewport.height / 2,
    };
    const scale = limitScale(snapshot.camera.scale * factor, limits, "hard");
    commitCamera(zoomCameraAt(snapshot.camera, scale, focal), transition);
  }

  function reset(transition: CameraTransition = "smooth"): void {
    if (limits === null) {
      return;
    }

    const target = fitCamera(limits, config.initialZoom);

    if (transition === "instant") {
      cancelAnimation();
      publishCamera(target);
      return;
    }

    animateTo(target);
  }

  function resize(viewport: Size): void {
    if (viewport.width <= 0 || viewport.height <= 0) {
      return;
    }

    cancelAnimation();
    const nextLimits = createCameraLimits({
      bounds: config.bounds,
      viewport,
      fit: config.fit,
      padding: config.padding,
      minZoom: config.minZoom,
      maxZoom: config.maxZoom,
    });
    const camera = limits === null
      ? fitCamera(nextLimits, config.initialZoom)
      : reframeCamera(snapshot.camera, limits, nextLimits);
    limits = nextLimits;
    publish({
      ...snapshot,
      camera,
      viewport,
      zoom: camera.scale / nextLimits.baseScale,
      isReady: true,
      isInteracting: pointers.size > 0,
    });
  }

  function setOptions(nextConfig: PanZoomConfig): void {
    const becameDisabled = !nextConfig.enabled && config.enabled;
    config = nextConfig;

    if (becameDisabled) {
      cancelAnimation();
      pointers.clear();
      gesture = IDLE_GESTURE;
      publishInteraction(false);
    }

    if (snapshot.isReady) {
      resize(snapshot.viewport);
    }
  }

  function beginPan(pointerId: number, point: Point, moved = false): void {
    gesture = {
      kind: "pan",
      pointerId,
      origin: point,
      last: point,
      moved,
    };
  }

  function beginPinch(): void {
    const entries = Array.from(pointers.entries());
    const first = entries[0];
    const second = entries[1];

    if (first === undefined || second === undefined) {
      return;
    }

    const center = midpoint(first[1], second[1]);
    gesture = {
      kind: "pinch",
      pointerIds: [first[0], second[0]],
      startDistance: Math.max(1, distance(first[1], second[1])),
      startScale: snapshot.camera.scale,
      anchor: screenToWorld(snapshot.camera, center),
    };
  }

  function pointerDown(pointerId: number, point: Point): boolean {
    if (!config.enabled) {
      return false;
    }

    cancelAnimation();
    pointers.set(pointerId, point);
    publishInteraction(true);

    if (pointers.size === 1) {
      beginPan(pointerId, point);
    } else if (pointers.size === 2) {
      beginPinch();
    }

    return true;
  }

  function movePinch(): void {
    if (limits === null || gesture.kind !== "pinch") {
      return;
    }

    const first = pointers.get(gesture.pointerIds[0]);
    const second = pointers.get(gesture.pointerIds[1]);

    if (first === undefined || second === undefined) {
      return;
    }

    const center = midpoint(first, second);
    const rawScale = gesture.startScale * (distance(first, second) / gesture.startDistance);
    const scale = limitScale(rawScale, limits, "hard");
    publishCamera(
      constrainTranslation(
        {
          x: center.x - gesture.anchor.x * scale,
          y: center.y - gesture.anchor.y * scale,
          scale,
        },
        limits,
        "hard",
      ),
    );
  }

  function movePan(point: Point): void {
    if (limits === null || gesture.kind !== "pan") {
      return;
    }

    const delta = { x: point.x - gesture.last.x, y: point.y - gesture.last.y };

    if (delta.x === 0 && delta.y === 0) {
      return;
    }

    gesture = {
      ...gesture,
      last: point,
      moved: gesture.moved || distance(gesture.origin, point) > 4,
    };
    publishCamera(
      constrainTranslation(
        {
          x: snapshot.camera.x + delta.x,
          y: snapshot.camera.y + delta.y,
          scale: snapshot.camera.scale,
        },
        limits,
        "hard",
      ),
    );
  }

  function pointerMove(pointerId: number, point: Point): boolean {
    if (!pointers.has(pointerId)) {
      return false;
    }

    pointers.set(pointerId, point);

    if (gesture.kind === "pinch") {
      movePinch();
    } else if (gesture.kind === "pan" && gesture.pointerId === pointerId) {
      movePan(point);
    }

    return true;
  }

  function toggleZoom(point: Point, transition: CameraTransition): boolean {
    if (limits === null) {
      return false;
    }

    const fitted = snapshot.camera.scale <= limits.minScale * 1.15;
    const targetScale = fitted
      ? Math.min(limits.maxScale, limits.minScale * 2.5)
      : limits.minScale;
    const target = constrainCamera(zoomCameraAt(snapshot.camera, targetScale, point), limits, "hard");

    if (transition === "instant") {
      publishCamera(target);
    } else {
      animateTo(target);
    }

    return true;
  }

  function touchTap(point: Point): boolean {
    const now = performance.now();
    const previous = lastTap;
    lastTap = { point, timestamp: now };

    if (previous === null || now - previous.timestamp > 280 || distance(previous.point, point) > 28) {
      return false;
    }

    lastTap = null;
    lastTouchZoom = now;
    return toggleZoom(point, "smooth");
  }

  function mouseClick(point: Point): boolean {
    const now = performance.now();

    if (now - lastMouseZoom < 280) {
      return false;
    }

    lastMouseZoom = now;
    return toggleZoom(point, "instant");
  }

  function pointerEnd(pointerId: number, pointerType: string, reason: PointerEndReason): void {
    const point = pointers.get(pointerId);

    if (point === undefined) {
      return;
    }

    const completedGesture = gesture;
    const isClick =
      reason === "up" &&
      completedGesture.kind === "pan" &&
      completedGesture.pointerId === pointerId &&
      !completedGesture.moved;

    if (isClick && pointerType === "touch") {
      touchTap(point);
    } else if (isClick && pointerType === "mouse" && config.mouseZoom === "click") {
      mouseClick(point);
    }
    pointers.delete(pointerId);
    if (pointers.size >= 2) {
      beginPinch();
      return;
    }

    const remaining = firstPointer(pointers);

    if (remaining !== null) {
      beginPan(remaining[0], remaining[1], true);
      return;
    }

    gesture = IDLE_GESTURE;
    publishInteraction(false);
  }

  function wheel(input: WheelInput): boolean {
    if (!config.enabled || limits === null) {
      return false;
    }

    cancelAnimation();
    const shouldZoom = config.wheelMode === "zoom" || input.ctrlKey;

    if (shouldZoom) {
      const sensitivity = input.ctrlKey ? 0.01 : 0.002;
      const factor = Math.exp(-input.delta.y * sensitivity);
      const scale = limitScale(snapshot.camera.scale * factor, limits, "hard");
      const zoomed = zoomCameraAt(snapshot.camera, scale, input.focalPoint);
      publishCamera(constrainTranslation(zoomed, limits, "hard"));
    } else {
      const horizontal = input.shiftKey && input.delta.x === 0 ? input.delta.y : input.delta.x;
      const vertical = input.shiftKey && input.delta.x === 0 ? 0 : input.delta.y;
      publishCamera(
        constrainTranslation(
          {
            x: snapshot.camera.x - horizontal,
            y: snapshot.camera.y - vertical,
            scale: snapshot.camera.scale,
          },
          limits,
          "hard",
        ),
      );
    }

    return true;
  }

  function doubleClick(point: Point, direction: "in" | "out"): boolean {
    if (
      !config.enabled ||
      config.mouseZoom !== "double-click" ||
      performance.now() - lastTouchZoom < 400
    ) {
      return false;
    }

    zoomBy(direction === "in" ? 2 : 0.5, point);
    return true;
  }

  function dispose(): void {
    cancelAnimation();
    pointers.clear();
    gesture = IDLE_GESTURE;
  }

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setOptions,
    resize,
    pointerDown,
    pointerMove,
    pointerEnd,
    wheel,
    doubleClick,
    moveTo,
    panBy,
    zoomBy,
    reset,
    dispose,
  };
}

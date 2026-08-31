import { describe, expect, test } from "bun:test";
import { createPanZoomEngine } from "./engine";
import { normalizeOptions } from "./options";

const bounds = { x: 0, y: 0, width: 1_200, height: 800 } as const;
const viewport = { width: 600, height: 600 } as const;

function finishAnimations(): () => void {
  const requestAnimationFrame = globalThis.requestAnimationFrame;
  const cancelAnimationFrame = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => {
    callback(performance.now() + 1_000);
    return 1;
  };
  globalThis.cancelAnimationFrame = () => undefined;

  return () => {
    globalThis.requestAnimationFrame = requestAnimationFrame;
    globalThis.cancelAnimationFrame = cancelAnimationFrame;
  };
}

describe("pan-zoom engine", () => {
  test("turns pointer movement into a constrained camera pan", () => {
    const engine = createPanZoomEngine(
      normalizeOptions({ bounds, initialZoom: 2, maxZoom: 8 }),
    );
    engine.resize(viewport);

    engine.pointerDown(1, { x: 200, y: 200 });
    engine.pointerMove(1, { x: 250, y: 225 });

    expect(engine.getSnapshot().camera).toEqual({ x: -250, y: -75, scale: 1 });
    expect(engine.getSnapshot().isInteracting).toBe(true);
    engine.dispose();
  });

  test("stops at the release position without projected motion", () => {
    const engine = createPanZoomEngine(
      normalizeOptions({ bounds, initialZoom: 2, maxZoom: 8 }),
    );
    engine.resize(viewport);

    engine.pointerDown(1, { x: 200, y: 200 });
    engine.pointerMove(1, { x: 250, y: 225 });
    const releasedCamera = engine.getSnapshot().camera;
    engine.pointerEnd(1, "mouse", "up");

    expect(engine.getSnapshot().camera).toBe(releasedCamera);
    expect(engine.getSnapshot().isInteracting).toBe(false);
    engine.dispose();
  });

  test("can enable user input reactively", () => {
    const disabled = normalizeOptions({ bounds, enabled: false });
    const engine = createPanZoomEngine(disabled);
    engine.resize(viewport);
    const initialCamera = engine.getSnapshot().camera;

    expect(engine.pointerDown(1, { x: 200, y: 200 })).toBe(false);
    expect(engine.getSnapshot().camera).toBe(initialCamera);

    engine.setOptions(normalizeOptions({ bounds, enabled: true }));
    expect(engine.pointerDown(1, { x: 200, y: 200 })).toBe(true);
    expect(engine.getSnapshot().isInteracting).toBe(true);
    engine.dispose();
  });

  test("toggles zoom on a mouse click without treating a drag as a click", () => {
    const restoreAnimations = finishAnimations();
    const engine = createPanZoomEngine(normalizeOptions({ bounds, maxZoom: 8 }));
    engine.resize(viewport);

    engine.pointerDown(1, { x: 300, y: 300 });
    engine.pointerEnd(1, "mouse", "up");
    expect(engine.getSnapshot().camera.scale).toBeCloseTo(1.25);

    engine.pointerDown(2, { x: 300, y: 300 });
    engine.pointerMove(2, { x: 340, y: 300 });
    engine.pointerEnd(2, "mouse", "up");
    expect(engine.getSnapshot().camera.scale).toBeCloseTo(1.25);

    engine.dispose();
    restoreAnimations();
  });

  test("can reserve mouse zoom for a double click", () => {
    const restoreAnimations = finishAnimations();
    const engine = createPanZoomEngine(
      normalizeOptions({ bounds, maxZoom: 8, mouseZoom: "double-click" }),
    );
    engine.resize(viewport);

    engine.pointerDown(1, { x: 300, y: 300 });
    engine.pointerEnd(1, "mouse", "up");
    expect(engine.getSnapshot().camera.scale).toBe(0.5);
    expect(engine.doubleClick({ x: 300, y: 300 }, "in")).toBe(true);
    expect(engine.getSnapshot().camera.scale).toBe(1);

    engine.dispose();
    restoreAnimations();
  });

  test("pans with trackpad deltas and zooms with a trackpad pinch by default", () => {
    const engine = createPanZoomEngine(
      normalizeOptions({ bounds, initialZoom: 2, maxZoom: 8 }),
    );
    engine.resize(viewport);

    engine.wheel({
      delta: { x: 20, y: 30 },
      focalPoint: { x: 300, y: 300 },
      ctrlKey: false,
      shiftKey: false,
    });
    expect(engine.getSnapshot().camera).toEqual({ x: -320, y: -130, scale: 1 });

    engine.wheel({
      delta: { x: 0, y: -10 },
      focalPoint: { x: 300, y: 300 },
      ctrlKey: true,
      shiftKey: false,
    });
    expect(engine.getSnapshot().camera.scale).toBeGreaterThan(1);
    engine.dispose();
  });

  test("can use wheel deltas as zoom input", () => {
    const engine = createPanZoomEngine(
      normalizeOptions({ bounds, initialZoom: 2, maxZoom: 8, wheelMode: "zoom" }),
    );
    engine.resize(viewport);

    engine.wheel({
      delta: { x: 0, y: -20 },
      focalPoint: { x: 300, y: 300 },
      ctrlKey: false,
      shiftKey: false,
    });

    expect(engine.getSnapshot().camera.scale).toBeGreaterThan(1);
    engine.dispose();
  });

  test("combines pinch scale and midpoint translation around one world anchor", () => {
    const engine = createPanZoomEngine(normalizeOptions({ bounds, maxZoom: 8 }));
    engine.resize(viewport);

    engine.pointerDown(1, { x: 200, y: 300 });
    engine.pointerDown(2, { x: 400, y: 300 });
    engine.pointerMove(2, { x: 600, y: 300 });

    expect(engine.getSnapshot().camera).toEqual({ x: -200, y: -100, scale: 1 });
    engine.dispose();
  });

  test("preserves relative zoom and the centered world point on resize", () => {
    const engine = createPanZoomEngine(
      normalizeOptions({ bounds, initialZoom: 2, maxZoom: 8 }),
    );
    engine.resize(viewport);
    engine.resize({ width: 800, height: 600 });

    const snapshot = engine.getSnapshot();
    expect(snapshot.zoom).toBeCloseTo(2);
    expect(snapshot.camera.scale).toBeCloseTo(4 / 3);
    expect(snapshot.camera.x).toBeCloseTo(-400);
    expect(snapshot.camera.y).toBeCloseTo(-233.333_333);
    engine.dispose();
  });
});

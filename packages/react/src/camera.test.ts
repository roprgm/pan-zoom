import { describe, expect, test } from "bun:test";
import {
  constrainCamera,
  createCameraLimits,
  fitCamera,
  screenToWorld,
  zoomCameraAt,
  type CameraLimitOptions,
} from "./camera";

const options: CameraLimitOptions = {
  bounds: { x: 0, y: 0, width: 1_200, height: 800 },
  viewport: { width: 600, height: 600 },
  fit: "contain",
  padding: 0,
  minZoom: 1,
  maxZoom: 8,
};

describe("camera", () => {
  test("fits and centers content", () => {
    const limits = createCameraLimits(options);
    const camera = fitCamera(limits, 1);

    expect(camera).toEqual({ x: 0, y: 100, scale: 0.5 });
  });

  test("keeps the focal world point fixed while zooming", () => {
    const camera = { x: -100, y: 40, scale: 2 };
    const focalPoint = { x: 320, y: 180 };
    const worldPoint = screenToWorld(camera, focalPoint);
    const zoomed = zoomCameraAt(camera, 5, focalPoint);

    expect(screenToWorld(zoomed, focalPoint)).toEqual(worldPoint);
  });

  test("centers content that is smaller than the viewport", () => {
    const limits = createCameraLimits(options);
    const constrained = constrainCamera({ x: -500, y: 900, scale: 0.5 }, limits, "hard");

    expect(constrained).toEqual({ x: 0, y: 100, scale: 0.5 });
  });

  test("resists rather than abruptly clipping an active drag", () => {
    const limits = createCameraLimits(options);
    const elastic = constrainCamera({ x: 300, y: 300, scale: 0.5 }, limits, "elastic");

    expect(elastic.x).toBeGreaterThan(0);
    expect(elastic.x).toBeLessThan(300);
    expect(elastic.y).toBeGreaterThan(100);
    expect(elastic.y).toBeLessThan(300);
  });
});

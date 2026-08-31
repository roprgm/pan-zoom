import type { MouseZoom, PanZoomOptions, WheelMode } from "./types";
import type { FitMode, Rect } from "./camera";

export type PanZoomConfig = Readonly<{
  bounds: Rect;
  fit: FitMode;
  padding: number;
  minZoom: number;
  maxZoom: number;
  initialZoom: number;
  wheelMode: WheelMode;
  mouseZoom: MouseZoom;
  enabled: boolean;
}>;

function assertPositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`PanZoom ${name} must be a positive finite number.`);
  }
}

export function normalizeOptions(options: PanZoomOptions): PanZoomConfig {
  const minZoom = options.minZoom ?? 1;
  const maxZoom = options.maxZoom ?? 8;
  const initialZoom = options.initialZoom ?? minZoom;
  const padding = options.padding ?? 0;

  assertPositive(options.bounds.width, "bounds.width");
  assertPositive(options.bounds.height, "bounds.height");
  assertPositive(minZoom, "minZoom");
  assertPositive(maxZoom, "maxZoom");
  assertPositive(initialZoom, "initialZoom");

  if (!Number.isFinite(options.bounds.x) || !Number.isFinite(options.bounds.y)) {
    throw new Error("PanZoom bounds.x and bounds.y must be finite numbers.");
  }

  if (!Number.isFinite(padding) || padding < 0) {
    throw new Error("PanZoom padding must be a non-negative finite number.");
  }

  if (maxZoom < minZoom) {
    throw new Error("PanZoom maxZoom must be greater than or equal to minZoom.");
  }

  return {
    bounds: options.bounds,
    fit: options.fit ?? "contain",
    padding,
    minZoom,
    maxZoom,
    initialZoom: Math.min(maxZoom, Math.max(minZoom, initialZoom)),
    wheelMode: options.wheelMode ?? "pan",
    mouseZoom: options.mouseZoom ?? "click",
    enabled: options.enabled ?? true,
  };
}

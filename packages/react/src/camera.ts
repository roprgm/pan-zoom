export type Point = Readonly<{
  x: number;
  y: number;
}>;

export type Size = Readonly<{
  width: number;
  height: number;
}>;

export type Rect = Point & Size;

export type Camera = Readonly<{
  x: number;
  y: number;
  scale: number;
}>;

export type FitMode = "contain" | "cover" | "none";
export type ConstraintMode = "elastic" | "hard";

export type CameraLimits = Readonly<{
  bounds: Rect;
  viewport: Size;
  padding: number;
  baseScale: number;
  minScale: number;
  maxScale: number;
}>;

export type CameraLimitOptions = Readonly<{
  bounds: Rect;
  viewport: Size;
  fit: FitMode;
  padding: number;
  minZoom: number;
  maxZoom: number;
}>;

const ELASTICITY = 0.55;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function rubberBand(distance: number, dimension: number): number {
  const magnitude = Math.abs(distance);
  const resisted = (magnitude * dimension * ELASTICITY) / (dimension + magnitude * ELASTICITY);

  return Math.sign(distance) * resisted;
}

function constrainValue(
  value: number,
  min: number,
  max: number,
  dimension: number,
  mode: ConstraintMode,
): number {
  const constrained = clamp(value, min, max);

  if (mode === "hard" || constrained === value) {
    return constrained;
  }

  return constrained + rubberBand(value - constrained, dimension);
}

function axisLimits(
  viewportLength: number,
  boundsStart: number,
  boundsLength: number,
  scale: number,
  padding: number,
): Readonly<{ min: number; max: number }> {
  const contentStart = boundsStart * scale;
  const contentLength = boundsLength * scale;
  const availableLength = viewportLength - padding * 2;

  if (contentLength <= availableLength) {
    const centered = (viewportLength - contentLength) / 2 - contentStart;
    return { min: centered, max: centered };
  }

  return {
    min: viewportLength - padding - contentStart - contentLength,
    max: padding - contentStart,
  };
}

function fitScale(bounds: Rect, viewport: Size, padding: number, fit: FitMode): number {
  if (fit === "none") {
    return 1;
  }

  const widthScale = Math.max(1, viewport.width - padding * 2) / bounds.width;
  const heightScale = Math.max(1, viewport.height - padding * 2) / bounds.height;

  if (fit === "cover") {
    return Math.max(widthScale, heightScale);
  }

  return Math.min(widthScale, heightScale);
}

export function createCameraLimits(options: CameraLimitOptions): CameraLimits {
  const { bounds, viewport, fit, minZoom, maxZoom } = options;
  const padding = clamp(options.padding, 0, Math.min(viewport.width, viewport.height) / 2);
  const baseScale = fitScale(bounds, viewport, padding, fit);

  return {
    bounds,
    viewport,
    padding,
    baseScale,
    minScale: baseScale * minZoom,
    maxScale: baseScale * maxZoom,
  };
}

export function screenToWorld(camera: Camera, point: Point): Point {
  return {
    x: (point.x - camera.x) / camera.scale,
    y: (point.y - camera.y) / camera.scale,
  };
}

export function worldToScreen(camera: Camera, point: Point): Point {
  return {
    x: point.x * camera.scale + camera.x,
    y: point.y * camera.scale + camera.y,
  };
}

export function zoomCameraAt(camera: Camera, scale: number, focalPoint: Point): Camera {
  const worldPoint = screenToWorld(camera, focalPoint);

  return {
    x: focalPoint.x - worldPoint.x * scale,
    y: focalPoint.y - worldPoint.y * scale,
    scale,
  };
}

export function limitScale(scale: number, limits: CameraLimits, mode: ConstraintMode): number {
  const dimension = Math.max(limits.minScale, limits.maxScale - limits.minScale);
  return constrainValue(scale, limits.minScale, limits.maxScale, dimension, mode);
}

export function constrainTranslation(
  camera: Camera,
  limits: CameraLimits,
  mode: ConstraintMode,
): Camera {
  const horizontal = axisLimits(
    limits.viewport.width,
    limits.bounds.x,
    limits.bounds.width,
    camera.scale,
    limits.padding,
  );
  const vertical = axisLimits(
    limits.viewport.height,
    limits.bounds.y,
    limits.bounds.height,
    camera.scale,
    limits.padding,
  );

  return {
    x: constrainValue(camera.x, horizontal.min, horizontal.max, limits.viewport.width, mode),
    y: constrainValue(camera.y, vertical.min, vertical.max, limits.viewport.height, mode),
    scale: camera.scale,
  };
}

export function constrainCamera(camera: Camera, limits: CameraLimits, mode: ConstraintMode): Camera {
  const scale = limitScale(camera.scale, limits, mode);
  return constrainTranslation({ ...camera, scale }, limits, mode);
}

export function settleCamera(camera: Camera, limits: CameraLimits): Camera {
  const focalPoint = {
    x: limits.viewport.width / 2,
    y: limits.viewport.height / 2,
  };
  const scale = limitScale(camera.scale, limits, "hard");
  const scaledCamera = zoomCameraAt(camera, scale, focalPoint);

  return constrainTranslation(scaledCamera, limits, "hard");
}

export function fitCamera(limits: CameraLimits, zoom: number): Camera {
  const scale = limitScale(limits.baseScale * zoom, limits, "hard");
  const boundsCenter = {
    x: limits.bounds.x + limits.bounds.width / 2,
    y: limits.bounds.y + limits.bounds.height / 2,
  };

  return {
    x: limits.viewport.width / 2 - boundsCenter.x * scale,
    y: limits.viewport.height / 2 - boundsCenter.y * scale,
    scale,
  };
}

export function cameraToCssTransform(camera: Camera): string {
  return `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.scale})`;
}

export function cameraToSvgTransform(camera: Camera): string {
  return `translate(${camera.x} ${camera.y}) scale(${camera.scale})`;
}

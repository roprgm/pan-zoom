import type {
  CSSProperties,
  KeyboardEventHandler,
  MouseEventHandler,
  PointerEventHandler,
  RefObject,
} from "react";
import type { Camera, FitMode, Point, Rect, Size } from "./camera";

export type WheelMode = "pan" | "zoom";
export type MouseZoom = "click" | "double-click" | "none";
export type CameraTransition = "instant" | "smooth";

export type PanZoomOptions = Readonly<{
  bounds: Rect;
  fit?: FitMode;
  padding?: number;
  minZoom?: number;
  maxZoom?: number;
  initialZoom?: number;
  wheelMode?: WheelMode;
  mouseZoom?: MouseZoom;
  enabled?: boolean;
}>;

export type PanZoomController = Readonly<{
  camera: Camera;
  viewport: Size;
  zoom: number;
  isReady: boolean;
  isInteracting: boolean;
  moveTo: (camera: Camera, transition?: CameraTransition) => void;
  panBy: (delta: Point, transition?: CameraTransition) => void;
  zoomBy: (factor: number, focalPoint?: Point, transition?: CameraTransition) => void;
  reset: (transition?: CameraTransition) => void;
  screenToWorld: (point: Point) => Point;
  worldToScreen: (point: Point) => Point;
}>;

export type PanZoomBindings<ElementType extends Element> = Readonly<{
  onPointerDown: PointerEventHandler<ElementType>;
  onPointerMove: PointerEventHandler<ElementType>;
  onPointerUp: PointerEventHandler<ElementType>;
  onPointerCancel: PointerEventHandler<ElementType>;
  onLostPointerCapture: PointerEventHandler<ElementType>;
  onDoubleClick: MouseEventHandler<ElementType>;
  onKeyDown: KeyboardEventHandler<ElementType>;
  tabIndex: number;
  style: CSSProperties;
}>;

export type UsePanZoomResult<ElementType extends Element> = PanZoomController &
  Readonly<{
    surfaceRef: RefObject<ElementType | null>;
    surfaceProps: PanZoomBindings<ElementType>;
  }>;

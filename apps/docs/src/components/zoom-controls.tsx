import type { PointerEventHandler } from "react";
import type { PanZoomController } from "@roprgm/pan-zoom";

type ZoomControlsProps = Readonly<{
  controller: PanZoomController;
}>;

const stopPointerDown: PointerEventHandler<HTMLDivElement> = (event) => event.stopPropagation();

export function ZoomControls({ controller }: ZoomControlsProps) {
  const percentage = `${Math.round(controller.zoom * 100)}%`;

  return (
    <div
      aria-label="Zoom controls"
      className="zoom-controls"
      onDoubleClick={(event) => event.stopPropagation()}
      onPointerDown={stopPointerDown}
      role="toolbar"
    >
      <button aria-label="Zoom out" onClick={() => controller.zoomBy(0.8)} type="button">
        −
      </button>
      <button
        aria-label="Reset zoom"
        className="zoom-value"
        onClick={() => controller.reset()}
        type="button"
      >
        {percentage}
      </button>
      <button aria-label="Zoom in" onClick={() => controller.zoomBy(1.25)} type="button">
        +
      </button>
    </div>
  );
}

import type { CSSProperties, ReactNode } from "react";
import { usePanZoom } from "./use-pan-zoom";
import type { PanZoomController, PanZoomOptions } from "./types";

export type PanZoomSurfaceProps = PanZoomOptions &
  Readonly<{
    children: (controller: PanZoomController) => ReactNode;
    className?: string;
    style?: CSSProperties;
    ariaLabel?: string;
  }>;

function surfaceCursor(enabled: boolean | undefined, isInteracting: boolean): CSSProperties["cursor"] {
  if (enabled === false) {
    return "default";
  }

  if (isInteracting) {
    return "grabbing";
  }

  return "grab";
}

export function PanZoomSurface(props: PanZoomSurfaceProps): ReactNode {
  const {
    children,
    className,
    style,
    ariaLabel = "Pan and zoom content",
    ...options
  } = props;
  const panZoom = usePanZoom<HTMLDivElement>(options);
  const { surfaceRef, surfaceProps, ...controller } = panZoom;
  const mergedStyle = {
    cursor: surfaceCursor(options.enabled, controller.isInteracting),
    ...surfaceProps.style,
    ...style,
  };
  const content = controller.isReady ? children(controller) : null;

  return (
    <div
      ref={surfaceRef}
      {...surfaceProps}
      aria-label={ariaLabel}
      className={className}
      role="region"
      style={mergedStyle}
    >
      {content}
    </div>
  );
}

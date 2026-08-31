import {
  PanZoomSurface,
  cameraToSvgTransform,
  type PanZoomController,
} from "@roprgm/pan-zoom";
import { ZoomControls } from "../components/zoom-controls";

const MAP = { x: 0, y: 0, width: 1_200, height: 760 } as const;

export const mapViewCode = `
<PanZoomSurface
  bounds={mapBounds}
  wheelMode="zoom"
  mouseZoom="double-click"
  minZoom={0.8}
  maxZoom={6}
>
  {({ camera }) => (
    <svg><g transform={cameraToSvgTransform(camera)}>{map}</g></svg>
  )}
</PanZoomSurface>`;

function MapArt({ controller }: Readonly<{ controller: PanZoomController }>) {
  return (
    <>
      <svg aria-hidden="true" className="map-art">
        <g transform={cameraToSvgTransform(controller.camera)}>
          <rect width="1200" height="760" fill="#e8eee9" />
          <path className="water" d="M-40 590C140 520 210 680 390 615s260-50 410 20 285 44 470-42v210H-40Z" />
          <path className="park" d="M720 70c130-55 270 32 260 154-12 137-191 183-306 97-92-70-67-203 46-251Z" />
          <g className="minor-roads">
            <path d="M70 70 1120 690M250-40 460 800M-20 310 1210 230M-20 500 1210 450" />
            <path d="M600-20 580 780M870-20 810 780M-20 150 1210 120" />
          </g>
          <g className="major-roads">
            <path d="M-40 405C250 330 460 430 700 355s350-45 560 35" />
            <path d="M350-30c20 180 8 330 115 470 85 110 120 190 112 350" />
          </g>
          <g className="map-labels">
            <text x="125" y="205">North Quarter</text>
            <text x="620" y="520">Market District</text>
            <text x="770" y="220">Hillside Park</text>
          </g>
          <g className="map-pins">
            <circle cx="465" cy="393" r="14" />
            <circle cx="755" cy="373" r="14" />
            <circle cx="287" cy="526" r="14" />
          </g>
        </g>
      </svg>
      <div className="surface-label">Scroll to zoom · drag to move</div>
      <ZoomControls controller={controller} />
    </>
  );
}

export function MapView() {
  return (
    <PanZoomSurface
      ariaLabel="Interactive map. Scroll or pinch to zoom and drag to pan."
      bounds={MAP}
      className="demo-surface map-surface"
      maxZoom={6}
      minZoom={0.8}
      mouseZoom="double-click"
      padding={18}
      wheelMode="zoom"
    >
      {(controller) => <MapArt controller={controller} />}
    </PanZoomSurface>
  );
}

import {
  PanZoomSurface,
  cameraToCssTransform,
  type PanZoomController,
} from "@roprgm/pan-zoom";
import alpineLake from "../assets/alpine-lake.png";
import { ZoomControls } from "../components/zoom-controls";

const IMAGE = { x: 0, y: 0, width: 1_536, height: 1_024 } as const;

export const defaultViewerCode = `
<PanZoomSurface
  bounds={{ x: 0, y: 0, width: 1536, height: 1024 }}
  maxZoom={10}
  padding={24}
>
  {({ camera }) => (
    <img style={{ transform: cameraToCssTransform(camera) }} />
  )}
</PanZoomSurface>`;

function Image({ controller }: Readonly<{ controller: PanZoomController }>) {
  const style = { transform: cameraToCssTransform(controller.camera) };

  return (
    <>
      <div className="photo-stage" style={style}>
        <img alt="A cabin beside an alpine lake" draggable={false} src={alpineLake} />
      </div>
      <div className="surface-label">Click to inspect · drag to pan</div>
      <ZoomControls controller={controller} />
    </>
  );
}

export function DefaultViewer() {
  return (
    <PanZoomSurface
      ariaLabel="Photo viewer. Click to zoom, drag or use the trackpad to pan, and pinch to zoom."
      bounds={IMAGE}
      className="demo-surface photo-surface"
      maxZoom={10}
      padding={24}
    >
      {(controller) => <Image controller={controller} />}
    </PanZoomSurface>
  );
}

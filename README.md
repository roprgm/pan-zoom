# @roprgm/pan-zoom

Natural pan and zoom interactions for any bounded React content. The library owns input and camera
math; the consumer decides how `{ x, y, scale }` is applied to images, documents, maps, HTML, SVG,
Canvas, WebGPU, or anything else.

## Workspace

```text
apps/docs       Vite example gallery
packages/react  Publishable React package
```

```sh
bun install
bun run dev
bun run test
bun run build
```

The Vite app honors `PORT` and `HOST`, so it can be run directly through Portless.

## Default

```tsx
import { PanZoomSurface, cameraToCssTransform } from "@roprgm/pan-zoom";

<PanZoomSurface
  bounds={{ x: 0, y: 0, width: 4000, height: 3000 }}
  maxZoom={12}
  padding={24}
>
  {({ camera }) => (
    <div style={{ transform: cameraToCssTransform(camera), transformOrigin: "0 0" }} />
  )}
</PanZoomSurface>;
```

The default input model uses trackpad scrolling to pan, trackpad pinch to zoom, direct mouse drag
to pan, single-click zoom toggling, and double-tap zoom on touch screens. Movement stops when input
stops; there is no release inertia.

## Configuration

| Option | Default | Purpose |
| --- | --- | --- |
| `enabled` | `true` | Reactively give or release ownership of user input |
| `wheelMode` | `"pan"` | Use ordinary wheel events for panning or zooming |
| `mouseZoom` | `"click"` | Choose `"click"`, `"double-click"`, or `"none"` |
| `fit` | `"contain"` | Fit the finite bounds to the viewport |
| `minZoom` / `maxZoom` | `1` / `8` | Zoom limits relative to the fitted scale |
| `padding` | `0` | Keep space around fitted content |

Use `wheelMode="zoom"` and `mouseZoom="double-click"` for map-style navigation. Use
`enabled={activeTool === "hand"}` when an editor should only navigate while its hand tool is active.

`usePanZoom` exposes the same controller without rendering a wrapper. Apply the camera through
`cameraToCssTransform`, `cameraToSvgTransform`, `CanvasRenderingContext2D.setTransform`, or a custom
GPU view-projection matrix.

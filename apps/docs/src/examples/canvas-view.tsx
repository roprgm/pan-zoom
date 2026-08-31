import { useEffect } from "react";
import { usePanZoom, type Camera } from "@roprgm/pan-zoom";
import { ZoomControls } from "../components/zoom-controls";

const WORLD = { x: 0, y: 0, width: 2_000, height: 1_200 } as const;
const DATA_POINTS = [
  [180, 780], [390, 650], [610, 700], [820, 430], [1_030, 510],
  [1_250, 260], [1_470, 340], [1_690, 170], [1_850, 245],
] as const;

export const canvasViewCode = `
const panZoom = usePanZoom<HTMLCanvasElement>({ bounds, maxZoom: 12 });

useEffect(() => {
  context.setTransform(
    camera.scale, 0, 0, camera.scale, camera.x, camera.y
  );
  renderScene(context);
}, [camera]);

return <canvas ref={panZoom.surfaceRef} {...panZoom.surfaceProps} />;`;

function drawScene(context: CanvasRenderingContext2D, camera: Camera): void {
  context.fillStyle = "#f7f8fa";
  context.fillRect(0, 0, WORLD.width, WORLD.height);
  context.lineWidth = 1 / camera.scale;
  context.strokeStyle = "#dfe3e8";

  for (let x = 0; x <= WORLD.width; x += 80) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, WORLD.height);
    context.stroke();
  }

  for (let y = 0; y <= WORLD.height; y += 80) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(WORLD.width, y);
    context.stroke();
  }

  context.beginPath();
  DATA_POINTS.forEach(([x, y], index) => {
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.lineWidth = 8 / camera.scale;
  context.lineJoin = "round";
  context.lineCap = "round";
  context.strokeStyle = "#14181f";
  context.stroke();

  context.fillStyle = "#ffffff";
  context.strokeStyle = "#14181f";
  context.lineWidth = 5 / camera.scale;
  DATA_POINTS.forEach(([x, y]) => {
    context.beginPath();
    context.arc(x, y, 17 / camera.scale, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  });
}

export function CanvasView() {
  const panZoom = usePanZoom<HTMLCanvasElement>({ bounds: WORLD, maxZoom: 12, padding: 20 });
  const { camera, surfaceProps, surfaceRef, viewport } = panZoom;

  useEffect(() => {
    const canvas = surfaceRef.current;

    if (canvas === null || viewport.width === 0 || viewport.height === 0) {
      return;
    }

    const ratio = window.devicePixelRatio;
    const width = Math.round(viewport.width * ratio);
    const height = Math.round(viewport.height * ratio);

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const context = canvas.getContext("2d");

    if (context === null) {
      return;
    }

    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(
      camera.scale * ratio,
      0,
      0,
      camera.scale * ratio,
      camera.x * ratio,
      camera.y * ratio,
    );
    drawScene(context, camera);
  }, [camera, surfaceRef, viewport.height, viewport.width]);

  return (
    <div className="canvas-example">
      <canvas
        ref={surfaceRef}
        {...surfaceProps}
        aria-label="Interactive Canvas 2D data view"
        className="canvas-surface"
        style={surfaceProps.style}
      />
      <div className="surface-label">Native Canvas 2D renderer</div>
      <ZoomControls controller={panZoom} />
    </div>
  );
}

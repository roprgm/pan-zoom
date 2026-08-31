import { useState, type PointerEventHandler } from "react";
import {
  PanZoomSurface,
  cameraToCssTransform,
  type PanZoomController,
} from "@roprgm/pan-zoom";
import { ZoomControls } from "../components/zoom-controls";

const BOARD = { x: 0, y: 0, width: 1_600, height: 1_000 } as const;
const stopPointerDown: PointerEventHandler<HTMLElement> = (event) => event.stopPropagation();

export const toolCanvasCode = `
const [tool, setTool] = useState<"select" | "hand">("select");

<PanZoomSurface
  bounds={boardBounds}
  enabled={tool === "hand"}
>
  {({ camera }) => <Board transform={cameraToCssTransform(camera)} />}
</PanZoomSurface>`;

type BoardProps = Readonly<{
  controller: PanZoomController;
  selected: string;
  onSelect: (id: string) => void;
}>;

function BoardView({ controller, selected, onSelect }: BoardProps) {
  const style = { transform: cameraToCssTransform(controller.camera) };
  const nodeClass = (id: string): string => id === selected ? "board-node is-selected" : "board-node";

  return (
    <>
      <div className="board-stage" style={style}>
        <svg aria-hidden="true" className="board-links" viewBox="0 0 1600 1000">
          <path d="M370 290C520 290 470 490 640 490M910 490c160 0 110-220 290-220" />
          <path d="M910 490c155 0 130 220 285 220" />
        </svg>
        <button
          className={nodeClass("source")}
          onClick={() => onSelect("source")}
          onPointerDown={stopPointerDown}
          style={{ left: 150, top: 220 }}
          type="button"
        >
          <small>Input</small><strong>Customer event</strong><span>Webhook received</span>
        </button>
        <button
          className={nodeClass("route")}
          onClick={() => onSelect("route")}
          onPointerDown={stopPointerDown}
          style={{ left: 640, top: 420 }}
          type="button"
        >
          <small>Condition</small><strong>Route request</strong><span>3 branches</span>
        </button>
        <button
          className={nodeClass("notify")}
          onClick={() => onSelect("notify")}
          onPointerDown={stopPointerDown}
          style={{ left: 1_195, top: 190 }}
          type="button"
        >
          <small>Action</small><strong>Notify team</strong><span>Channel selected</span>
        </button>
        <button
          className={nodeClass("store")}
          onClick={() => onSelect("store")}
          onPointerDown={stopPointerDown}
          style={{ left: 1_195, top: 640 }}
          type="button"
        >
          <small>Action</small><strong>Store record</strong><span>Database connected</span>
        </button>
      </div>
      <ZoomControls controller={controller} />
    </>
  );
}

export function ToolCanvas() {
  const [tool, setTool] = useState<"select" | "hand">("select");
  const [selected, setSelected] = useState("route");

  return (
    <div className="tool-example">
      <div aria-label="Interaction tool" className="tool-switch" role="group">
        <button aria-pressed={tool === "select"} onClick={() => setTool("select")} type="button">
          Select
        </button>
        <button aria-pressed={tool === "hand"} onClick={() => setTool("hand")} type="button">
          Hand
        </button>
      </div>
      <PanZoomSurface
        ariaLabel="Workflow editor. Choose the hand tool to pan and zoom."
        bounds={BOARD}
        className="demo-surface board-surface"
        enabled={tool === "hand"}
        maxZoom={5}
        padding={30}
      >
        {(controller) => (
          <BoardView controller={controller} onSelect={setSelected} selected={selected} />
        )}
      </PanZoomSurface>
    </div>
  );
}

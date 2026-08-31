import { ExampleCard } from "./components/example-card";
import { CanvasView, canvasViewCode } from "./examples/canvas-view";
import { DefaultViewer, defaultViewerCode } from "./examples/default-viewer";
import { MapView, mapViewCode } from "./examples/map-view";
import { ToolCanvas, toolCanvasCode } from "./examples/tool-canvas";

const navigation = [
  ["default", "Default"],
  ["map", "Map"],
  ["tools", "App modes"],
  ["renderer", "Custom renderer"],
] as const;

export function App() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Pan Zoom home">
          <span className="brand-mark" aria-hidden="true" />
          <span>pan-zoom</span>
        </a>
        <nav aria-label="Primary navigation">
          <a href="#examples">Examples</a>
          <span>v0.1.0</span>
        </nav>
      </header>

      <aside className="side-nav">
        <p>Examples</p>
        {navigation.map(([id, label]) => (
          <a href={`#${id}`} key={id}>{label}</a>
        ))}
        <div className="side-note">
          <span>Content agnostic</span>
          Images, maps, documents, HTML, SVG, Canvas, and GPU output share one camera.
        </div>
      </aside>

      <main id="top">
        <section className="hero">
          <div className="hero-kicker">React primitive</div>
          <h1>Pan and zoom,<br />for anything.</h1>
          <p>
            Natural input for any bounded content. Use it with images, documents, maps, HTML, SVG,
            Canvas 2D, or your own renderer; the library owns only gestures and camera math.
          </p>
          <div className="install-command">
            <span>$</span>
            <code>bun add @roprgm/pan-zoom</code>
          </div>
        </section>

        <div className="examples" id="examples">
          <ExampleCard
            code={defaultViewerCode}
            description="Trackpad pan, focal pinch zoom, direct mouse drag, and click-to-inspect."
            id="default"
            title="Default viewer"
          >
            <DefaultViewer />
          </ExampleCard>

          <ExampleCard
            code={mapViewCode}
            description="Every wheel gesture zooms around the cursor; dragging moves the map."
            id="map"
            title="Map navigation"
          >
            <MapView />
          </ExampleCard>

          <ExampleCard
            code={toolCanvasCode}
            description="Application state decides when the primitive owns input."
            id="tools"
            title="App-controlled input"
          >
            <ToolCanvas />
          </ExampleCard>

          <ExampleCard
            code={canvasViewCode}
            description="The hook drives high-DPI Canvas 2D; use the same camera with any renderer."
            id="renderer"
            title="Custom renderer"
          >
            <CanvasView />
          </ExampleCard>
        </div>

        <footer>
          <span>Built on Pointer Events and plain camera math.</span>
          <a href="#top">Back to top ↑</a>
        </footer>
      </main>
    </div>
  );
}

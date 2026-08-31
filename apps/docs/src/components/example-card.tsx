import { useState, type ReactNode } from "react";

type View = "preview" | "code";

type ExampleCardProps = Readonly<{
  id: string;
  title: string;
  description: string;
  code: string;
  children: ReactNode;
}>;

function ExampleContent({ view, code, children }: Readonly<{
  view: View;
  code: string;
  children: ReactNode;
}>) {
  if (view === "preview") {
    return <div className="example-preview">{children}</div>;
  }

  return <pre className="code-panel"><code>{code}</code></pre>;
}

export function ExampleCard({ id, title, description, code, children }: ExampleCardProps) {
  const [view, setView] = useState<View>("preview");

  return (
    <section className="example-section" id={id}>
      <div className="example-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div aria-label={`${title} view`} className="view-switch" role="group">
          <button
            aria-pressed={view === "preview"}
            onClick={() => setView("preview")}
            type="button"
          >
            Preview
          </button>
          <button
            aria-pressed={view === "code"}
            onClick={() => setView("code")}
            type="button"
          >
            Code
          </button>
        </div>
      </div>

      <div className="example-card">
        <ExampleContent code={code} view={view}>{children}</ExampleContent>
      </div>
    </section>
  );
}

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GhostCursor } from "../../src/features/practice/components/GhostCursor";

describe("ghost cursor", () => {
  it("renders without affecting text", () => {
    const markup = renderToStaticMarkup(
      <GhostCursor
        replay={[]}
        startTime={performance.now()}
        enabled
        textContainer={null}
      />,
    );

    expect(markup).toContain("aria-hidden");
  });
});

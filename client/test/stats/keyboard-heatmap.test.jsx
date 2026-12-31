import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KeyboardHeatmap } from "../../src/features/stats/components/KeyboardHeatmap";

describe("keyboard heatmap", () => {
  it("shows not enough data for keys below 20 attempts", () => {
    const markup = renderToStaticMarkup(
      <KeyboardHeatmap
        keys={[
          {
            token: "a",
            attempts: 19,
            score: 0.9,
          },
        ]}
      />,
    );

    expect(markup).toContain("No data");
  });
});

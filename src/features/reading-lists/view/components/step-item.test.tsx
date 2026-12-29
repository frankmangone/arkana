import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StepItem } from "./step-item";

const props = {
  order: "07",
  title: "Graphical Models",
  upcomingLabel: "Coming soon",
  showConnector: false,
};

describe("StepItem", () => {
  it("links to a published article", () => {
    render(<StepItem {...props} url="/en/reading-lists/ai/graphs" />);
    expect(screen.getByRole("link").getAttribute("href")).toContain(
      "/en/reading-lists/ai/graphs"
    );
    expect(screen.queryByText("Coming soon")).toBeNull();
  });

  it("shows an upcoming article's title without a link", () => {
    render(<StepItem {...props} />);
    expect(screen.getByText("Graphical Models")).toBeTruthy();
    expect(screen.getByText("Coming soon")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

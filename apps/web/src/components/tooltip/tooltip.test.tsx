import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Tooltip } from "./tooltip";

describe("Tooltip", () => {
  it("renders its text next to the element it explains", () => {
    render(
      <Tooltip text="Unassign from team">
        <button type="button" data-testid="trigger" />
      </Tooltip>,
    );

    expect(screen.getByTestId("trigger")).toBeInTheDocument();
    expect(screen.getByTestId("tooltip-text")).toHaveTextContent("Unassign from team");
  });
});

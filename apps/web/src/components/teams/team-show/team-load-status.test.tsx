import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { TeamLoadStatus } from "./team-load-status";

vi.mock("../../alert/error-alert", () => ({
  ErrorAlert: ({ children }: { children: ReactNode }) => (
    <div data-testid="error-alert">{children}</div>
  ),
}));

describe("TeamLoadStatus", () => {
  it("shows the loading state", () => {
    render(<TeamLoadStatus state={{ status: "loading" }} />);

    expect(screen.getByTestId("team-load-status-loading")).toHaveTextContent("Loading team…");
    expect(screen.queryByTestId("error-alert")).not.toBeInTheDocument();
  });

  it("shows the error as an alert", () => {
    render(<TeamLoadStatus state={{ status: "error", error: "Team not found" }} />);

    expect(screen.getByTestId("error-alert")).toHaveTextContent("Team not found");
    expect(screen.queryByTestId("team-load-status-loading")).not.toBeInTheDocument();
  });

  it("renders nothing once the team has loaded", () => {
    const { container } = render(
      <TeamLoadStatus
        state={{
          status: "success",
          team: { id: 7, name: "Platform", manager: null, url: "/teams/7", availableActions: {} },
        }}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});

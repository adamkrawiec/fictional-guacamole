import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UserLoadStatus } from "./user-load-status";

describe("UserLoadStatus", () => {
  it("shows the loading state", () => {
    render(<UserLoadStatus state={{ status: "loading" }} />);

    expect(screen.getByTestId("user-load-status-loading")).toHaveTextContent("Loading user…");
    expect(screen.queryByTestId("user-load-status-error")).not.toBeInTheDocument();
  });

  it("shows the error as an alert", () => {
    render(<UserLoadStatus state={{ status: "error", error: "User not found" }} />);

    expect(screen.getByTestId("user-load-status-error")).toHaveTextContent("User not found");
    expect(screen.getByTestId("user-load-status-error")).toHaveAttribute("role", "alert");
    expect(screen.queryByTestId("user-load-status-loading")).not.toBeInTheDocument();
  });

  it("renders nothing once the user has loaded", () => {
    const { container } = render(
      <UserLoadStatus
        state={{ status: "success", user: { id: "u1", name: "Ada", email: "ada@example.com" } }}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});

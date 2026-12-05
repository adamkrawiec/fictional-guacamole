import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ErrorAlert } from "./error-alert";

describe("ErrorAlert", () => {
  it("renders its message as an alert, with any extra classes", () => {
    render(<ErrorAlert className="mb-4">Something broke</ErrorAlert>);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Something broke");
    expect(alert).toHaveClass("mb-4");
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "./pagination";

describe("Pagination", () => {
  it("shows the current page and the page count", () => {
    render(<Pagination page={2} pageCount={5} onPageChange={() => {}} />);

    expect(screen.getByRole("navigation", { name: "Pagination" })).toHaveTextContent(
      "Page 2 of 5",
    );
  });

  it("asks for the previous and the next page", async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    render(<Pagination page={2} pageCount={5} onPageChange={onPageChange} />);

    await user.click(screen.getByRole("button", { name: "Previous" }));
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(onPageChange.mock.calls).toEqual([[1], [3]]);
  });

  it("disables Previous on the first page and Next on the last", () => {
    const { rerender } = render(<Pagination page={1} pageCount={3} onPageChange={() => {}} />);

    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();

    rerender(<Pagination page={3} pageCount={3} onPageChange={() => {}} />);

    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it.each([0, 1])("renders nothing when there are %i pages", (pageCount) => {
    const { container } = render(
      <Pagination page={1} pageCount={pageCount} onPageChange={() => {}} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
